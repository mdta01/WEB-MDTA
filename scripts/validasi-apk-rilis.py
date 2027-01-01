#!/usr/bin/env python3
"""
Validasi lengkap 4 APK rilis SIMADIN (E2E CI/CD 1 Jan 2027).

Per peran (kepala, bendahara, guru, wali):
  1. apksigner verify — sertifikat harus persis keystore rilis madrasah.
  2. aapt2 dump badging — package id, versionName/versionCode, label.
  3. aapt2 dump resources + perbandingan piksel — semua splash & launcher PNG
     harus piksel-identik dengan generasi @capacitor/assets dari resources
     madrasah (bukan template Capacitor).
"""
import io
import re
import subprocess
import sys
import zipfile
from pathlib import Path

from PIL import Image, ImageChops

APK_DIR = Path('/tmp/apk')
BT = Path('/tmp/android-bt/bt35')
REF_RES = Path('/home/z/simadin/apps/mobile/capacitor/wali/android/app/src/main/res')
KS_SHA256 = '1370af847cc8a5909ed705108aa83de1b5ec31d63bbf3d582c2e9fb0630599e9'

ROLES = {
    'kepala': ('id.sch.simadin.kepala', 'KEPALA'),
    'bendahara': ('id.sch.simadin.bendahara', 'BENDAHARA'),
    'guru': ('id.sch.simadin.guru', 'GURU'),
    # appName wali memang 'SIMADIN' (aplikasi utama portal wali) — sesuai
    # apps/mobile/capacitor/wali/capacitor.config.ts yang di-commit.
    'wali': ('id.sch.simadin.wali', 'SIMADIN'),
}


def run(cmd) -> str:
    return subprocess.run([str(c) for c in cmd], capture_output=True, text=True).stdout


def parse_resources(txt: str):
    current = None
    for line in txt.splitlines():
        m = re.match(r'resource 0x[0-9a-f]+ (drawable|mipmap)(-[a-z0-9-]+)?/(\S+)$', line.strip())
        if m:
            current = (m.group(1), m.group(2) or '', m.group(3))
            continue
        m = re.match(r'\((\S+)\) \(file\) (res/\S+\.png) type=PNG', line.strip())
        if m and current:
            yield current, m.group(1), m.group(2)


def same_pixels(a: Image.Image, b: Image.Image) -> bool:
    if a.size != b.size:
        return False
    return ImageChops.difference(a.convert('RGBA'), b.convert('RGBA')).getbbox() is None


def validate(role: str, pkg: str, label: str) -> bool:
    apk = next((APK_DIR / f'apk-{role}').rglob('*.apk'), None)
    if not apk:
        print(f'[{role}] APK tidak ditemukan')
        return False
    ok = True
    print(f'\n=== {role}: {apk.name} ({apk.stat().st_size / 1e6:.1f} MB) ===')

    certs = run([BT / 'apksigner', 'verify', '--print-certs', apk])
    signed = KS_SHA256 in certs
    print(f'  tanda tangan : {"OK — keystore madrasah (SHA-256 1370af84…)" if signed else "GAGAL — bukan keystore madrasah!"}')
    ok &= signed

    badging = run([BT / 'aapt2', 'dump', 'badging', apk])
    package_line = next((l for l in badging.splitlines() if l.startswith('package')), '')
    version = re.search(r"versionCode='(\d+)' versionName='([^']+)'", package_line)
    apk_pkg = re.search(r"name='([^']+)'", package_line)
    m_label = re.search(r"application-label:[ ]*'([^']+)'", badging)
    apk_label = m_label.group(1) if m_label else '?'
    version_ok = version and version.group(2) == '1.1.5' and version.group(1) == '115'
    pkg_ok = apk_pkg and apk_pkg.group(1) == pkg
    label_ok = apk_label == label
    print(f'  identitas    : package {"OK" if pkg_ok else "GAGAL"} ({apk_pkg.group(1) if apk_pkg else "?"}) | '
          f'versi {"OK" if version_ok else "GAGAL"} ({version.group(2)}/{version.group(1) if version else "?"}) | '
          f'label {"OK" if label_ok else "GAGAL"} ({apk_label})')
    ok &= bool(version_ok and pkg_ok and label_ok)

    res_txt = run([BT / 'aapt2', 'dump', 'resources', apk])
    ref_map = {p.relative_to(REF_RES).as_posix(): p for p in REF_RES.rglob('*.png')}
    matched = total = 0
    mismatch = []
    seen = set()
    with zipfile.ZipFile(apk) as z:
        for (kind, _cfg, name), config, apath in parse_resources(res_txt):
            if name not in ('splash', 'splash_dark', 'ic_launcher', 'ic_launcher_round', 'ic_launcher_foreground', 'ic_launcher_background'):
                continue
            if config in ('anydpi-v26',):
                continue
            key = (kind, name, config, apath)
            if key in seen:
                continue
            seen.add(key)
            ref = ref_map.get(f'{kind}-{config}/{name}.png' if config else f'{kind}/{name}.png')
            if ref is None:
                continue
            total += 1
            img_apk = Image.open(io.BytesIO(z.read(apath)))
            img_ref = Image.open(ref)
            if same_pixels(img_apk, img_ref):
                matched += 1
            else:
                mismatch.append(f'{kind}-{config}/{name}: APK {img_apk.size} vs REF {img_ref.size}')
    assets_ok = total > 0 and matched == total
    print(f'  aset merek   : {matched}/{total} PNG piksel-identik dengan resources madrasah')
    for m in mismatch[:3]:
        print(f'    ✗ {m}')
    ok &= assets_ok
    return ok


def main() -> int:
    all_ok = True
    for role, (pkg, label) in ROLES.items():
        all_ok &= validate(role, pkg, label)
    print('\n=== KESIMPULAN:', 'SEMUA 4 APK VALID' if all_ok else 'ADA YANG GAGAL', '===')
    return 0 if all_ok else 1


if __name__ == '__main__':
    sys.exit(main())
