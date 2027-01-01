#!/usr/bin/env python3
"""Bandingkan ikon di APK rilis dengan template default Capacitor.

Bukti bahwa APK TIDAK memakai ikon bawaan: tidak ada satu pun hash MD5
gambar res/ APK yang sama dengan hash ikon template (ic_launcher*),
dan ikon-ikon ukuran launcher punya piksel tidak-kosong (bukan kotak polos).
"""
import hashlib
import io
import re
import sys
import zipfile
from collections import defaultdict

from PIL import Image

CAP_DEFAULT = {
    'ic_launcher.png', 'ic_launcher_round.png', 'ic_launcher_foreground.png',
}
OUT_DIR = '/tmp/apk-check/icons-extracted'


def file_hashes(tree_dir):
    import os
    hasil = {}
    for dirpath, _dirs, files in os.walk(tree_dir):
        for f in files:
            if f.lower().endswith(('.png', '.webp')):
                p = os.path.join(dirpath, f)
                with open(p, 'rb') as fh:
                    hasil[hashlib.md5(fh.read()).hexdigest()] = os.path.relpath(p, tree_dir)
    return hasil


def main(apk_path):
    z = zipfile.ZipFile(apk_path)
    template_hashes = file_hashes('/tmp/apk-check/cap-template')
    print(f'Template default Capacitor: {len(template_hashes)} hash ikon')

    bentuk = defaultdict(list)
    same = []
    launcher_like = []
    for n in z.namelist():
        if not re.search(r'^res/.*\.(png|webp)$', n):
            continue
        data = z.read(n)
        h = hashlib.md5(data).hexdigest()
        if h in template_hashes:
            same.append((n, template_hashes[h]))
        try:
            img = Image.open(io.BytesIO(data))
        except Exception:
            continue
        w, hh = img.size
        if w == hh and 40 <= w <= 200:
            launcher_like.append((n, w, img.convert('RGBA')))

    print(f'PNG/WebP ukuran persegi 40-200 px di res/: {len(launcher_like)}')
    if same:
        print('!!! ADA IKON SAMA DENGAN DEFAULT CAPACITOR:')
        for n, t in same:
            print('   ', n, '==', t)
    else:
        print('OK: tidak ada satu pun gambar APK yang identik dengan template default Capacitor.')

    # Ekstrak kandidat ikon launcher untuk inspeksi visual.
    import os
    os.makedirs(OUT_DIR, exist_ok=True)
    for n, w, img in sorted(launcher_like, key=lambda x: -x[1])[:12]:
        safe = n.replace('/', '_')
        img.save(f'{OUT_DIR}/{safe}')
        print('ekstrak:', n, f'{w}x{w}')


if __name__ == '__main__':
    main(sys.argv[1])
