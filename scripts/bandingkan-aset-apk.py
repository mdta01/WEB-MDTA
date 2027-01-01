#!/usr/bin/env python3
"""Pembanding piksel: resource PNG di APK vs berkas referensi hasil @capacitor/assets.

Parse `aapt2 dump resources` untuk memetakan (tipe-config, nama, path res/NN.png),
lalu bandingkan piksel APK PNG dengan berkas referensi:
  drawable<config>/splash.png ↔ drawable<config>/splash.png
  mipmap<config>/ic_launcher*.png ↔ mipmap<config>/ic_launcher*.png
AGP memulis ulang PNG (lossless) → hash byte berbeda, piksel tetap sama.
"""
import io
import re
import sys
import zipfile
from pathlib import Path

from PIL import Image, ImageChops

RES_TXT = Path(sys.argv[1])
APK = Path(sys.argv[2])
RES_DIR = Path(sys.argv[3])  # apps/mobile/capacitor/wali/android/app/src/main/res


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
    diff = ImageChops.difference(a.convert('RGBA'), b.convert('RGBA'))
    return diff.getbbox() is None


def main() -> int:
    ref_map = {}
    for p in RES_DIR.rglob('*.png'):
        rel = p.relative_to(RES_DIR)
        folder = rel.parts[0]
        ref_map[(folder, rel.name)] = p

    total, matched, listed = 0, 0, []
    seen = set()
    with zipfile.ZipFile(APK) as z:
        for (kind, cfg, name), config, apath in parse_resources(RES_TXT.read_text()):
            if name not in ('splash', 'splash_dark', 'ic_launcher', 'ic_launcher_round', 'ic_launcher_foreground', 'ic_launcher_background'):
                continue
            if config == 'anydpi-v26':
                continue  # XML adaptive — bukan PNG
            key = (kind + cfg, name, config, apath)
            if key in seen:
                continue
            seen.add(key)
            ref_key = (f'{kind}-{config}' if config else kind, name + '.png')
            ref_path = ref_map.get(ref_key)
            total += 1
            if ref_path is None:
                listed.append(('tanpa referensi', f'{kind}{cfg}/{name} ({config}) → {apath}'))
                continue
            img_apk = Image.open(io.BytesIO(z.read(apath)))
            img_ref = Image.open(ref_path)
            if same_pixels(img_apk, img_ref):
                matched += 1
            else:
                listed.append(('beda piksel/ukuran', f'{kind}{cfg}/{name} ({config}) → {apath} vs {ref_path.name} APK {img_apk.size} REF {img_ref.size}'))

    print(f'aset merek piksel-identik dengan resources madrasah: {matched}/{total}')
    for kind, info in listed[:10]:
        print(f'  ✗ [{kind}] {info}')
    return 0 if matched == total and total > 0 else 1


if __name__ == '__main__':
    sys.exit(main())
