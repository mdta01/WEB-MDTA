#!/usr/bin/env python3
"""Set GitHub Actions keystore secrets on repo mdta01/simadin.

Reads keystore + credentials from /home/z/my-project/simadin-secrets/,
encrypts with the repo public key (libsodium sealed box), and sets:
  ANDROID_KEYSTORE_BASE64, ANDROID_KEYSTORE_PASSWORD,
  ANDROID_KEY_ALIAS, ANDROID_KEY_PASSWORD
"""
import base64
import json
import re
import urllib.request

REPO = "mdta01/simadin"
TOKEN = open("/tmp/gh_token.txt").read().strip()
SECRET_DIR = "/home/z/my-project/simadin-secrets"

keystore_b64 = base64.b64encode(
    open(f"{SECRET_DIR}/simadin-release.keystore", "rb").read()
).decode()
creds = open(f"{SECRET_DIR}/KREDENSIAL-KEYSTORE.txt", encoding="utf-8").read()
password = re.search(r"password: (\S+)", creds).group(1)
alias = re.search(r"alias:\s+(\S+)", creds).group(1)

SECRETS = {
    "ANDROID_KEYSTORE_BASE64": keystore_b64,
    "ANDROID_KEYSTORE_PASSWORD": password,
    "ANDROID_KEY_ALIAS": alias,
    "ANDROID_KEY_PASSWORD": password,  # PKCS12: sandi kunci = sandi store
}

from nacl import encoding, public


def api(method: str, path: str, payload: dict | None = None) -> tuple[int, dict]:
    req = urllib.request.Request(
        f"https://api.github.com{path}",
        method=method,
        data=json.dumps(payload).encode() if payload is not None else None,
        headers={
            "Authorization": f"Bearer {TOKEN}",
            "Accept": "application/vnd.github+json",
            "Content-Type": "application/json",
            "User-Agent": "simadin-setup",
        },
    )
    with urllib.request.urlopen(req) as r:
        body = r.read().decode() or "{}"
        return r.status, json.loads(body)


status, pk = api("GET", f"/repos/{REPO}/actions/secrets/public-key")
print("public-key:", status, "key_id:", pk.get("key_id"))
pk_obj = public.PublicKey(pk["key"].encode(), encoding.Base64Encoder())
sealed = public.SealedBox(pk_obj)

for name, value in SECRETS.items():
    enc = base64.b64encode(sealed.encrypt(value.encode())).decode()
    st, _ = api(
        "PUT",
        f"/repos/{REPO}/actions/secrets/{name}",
        {"encrypted_value": enc, "key_id": pk["key_id"]},
    )
    print(f"set {name} ({len(value)} chars): HTTP {st}")

st, lst = api("GET", f"/repos/{REPO}/actions/secrets")
names = [s["name"] for s in lst.get("secrets", [])]
print("repo secrets now:", names)
missing = [s for s in SECRETS if s not in names]
print("MISSING:", missing if missing else "tidak ada — lengkap")
