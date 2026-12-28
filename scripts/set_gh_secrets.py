#!/usr/bin/env python3
"""Set GitHub Actions secrets (CLOUDFLARE_API_TOKEN, CLOUDFLARE_ACCOUNT_ID)
on repo mdta01/simadin using the repo public key + libsodium sealed box."""
import base64
import json
import sys
import urllib.request

REPO = "mdta01/simadin"
TOKEN = open("/tmp/gh_token.txt").read().strip()

SECRETS = {
    "CLOUDFLARE_API_TOKEN": "cfat_d3N6kXI2iiAB2Y4DzxqHmRWqOvdZMu5m0ufj5r1C26efdf82",
    "CLOUDFLARE_ACCOUNT_ID": "e052cf73989bcedf9113c2627fd5ff97",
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
    print(f"set {name}: HTTP {st}")

st, lst = api("GET", f"/repos/{REPO}/actions/secrets")
print("repo secrets now:", [s["name"] for s in lst.get("secrets", [])])
sys.exit(0 if all(s in [x["name"] for x in lst.get("secrets", [])] for s in SECRETS) else 1)
