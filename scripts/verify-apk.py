#!/usr/bin/env python3
"""Verifikasi APK rilis: tanda tangan v2 + konfigurasi FCM + bukan ikon default.

Pemeriksaan tanpa Android SDK:
1. APK Signing Block v2: blok sebelum Central Directory bermagic
   "APK Sig Block 42" dan memuat id 0x7109871a (signature scheme v2),
   plus sertifikat X.509 (deretan berawalan 0x30) yang bisa dibaca.
2. assets/: google-services.json (FCM) — bila fitur FCM ditanam.
3. Ikon: hash res/*.png tidak sama dengan template default Capacitor.
"""
import hashlib
import io
import re
import struct
import sys
import zipfile

from PIL import Image

V2_SCHEME_ID = 0x7109871A
APK_SIG_BLOCK_MAGIC = b'APK Sig Block 42'


def cek_tanda_tangan(path):
    data = open(path, 'rb').read()
    # EOCD → offset central directory → blok penandatanganan berada tepat sebelum itu.
    eocd_pos = data.rfind(b'PK\x05\x06')
    if eocd_pos == -1:
        return 'tidak ada EOCD'
    cd_offset = struct.unpack_from('<I', data, eocd_pos + 16)[0]
    if data[cd_offset - 16:cd_offset] == APK_SIG_BLOCK_MAGIC:
        magic_ok = True
    else:
        # magic berada 16 byte setelah awal blok; cek jendela lebih luas.
        window = data[max(0, cd_offset - 64):cd_offset]
        magic_ok = APK_SIG_BLOCK_MAGIC in window
    v2_ok = False
    sertifikat_byte = 0
    if magic_ok:
        # Cari id-value pasangan 0x7109871a di dalam blok (maks 8 MB terakhir sebelum CD).
        cari = struct.pack('<I', V2_SCHEME_ID)
        segmen = data[max(0, cd_offset - 8_000_000):cd_offset]
        if cari in segmen:
            v2_ok = True
            # Sertifikat: dalam blok v2, setelah signer, ada length-prefixed X.509 (berawalan 0x30 0x82).
            m = re.search(b'\x30\x82', segmen)
            if m:
                # ukuran sertifikat dinyatakan dua byte setelah 30 82
                sertifikat_byte = struct.unpack_from('>H', segmen, m.start() + 2)[0] + 4
    return {
        'magic_blok_v2': magic_ok,
        'scheme_v2': v2_ok,
        'sertifikat_x509_byte': sertifikat_byte,
    }


def cek_fcm(z):
    nama = [n for n in z.namelist() if 'google-services' in n]
    return nama


def cek_ikon(z, template_hashes):
    sama = []
    for n in z.namelist():
        if not re.search(r'^res/.*\.(png|webp)$', n):
            continue
        h = hashlib.md5(z.read(n)).hexdigest()
        if h in template_hashes:
            sama.append(n)
    return sama


def main(paths):
    import os
    t_hash = {}
    root = '/tmp/apk-check/cap-template'
    for dirpath, _d, files in os.walk(root):
        for f in files:
            if f.lower().endswith('.png'):
                p = os.path.join(dirpath, f)
                t_hash[hashlib.md5(open(p, 'rb').read()).hexdigest()] = f
    for path in paths:
        z = zipfile.ZipFile(path)
        ttd = cek_tanda_tangan(path)
        fcm = cek_fcm(z)
        ikon = cek_ikon(z, t_hash)
        status = 'SIGNED' if (ttd.get('magic_blok_v2') and ttd.get('scheme_v2')) else 'CEK-ULANG'
        print(f'== {path}')
        print(f'   tanda tangan : {status} | blok v2={ttd["magic_blok_v2"]} scheme v2={ttd["scheme_v2"]} sertifikat≈{ttd["sertifikat_x509_byte"]}B')
        print(f'   konfig FCM   : {fcm if fcm else "tidak ada (fitur push APK belum ditanam / role ini tanpa FCM)"}')
        print(f'   ikon default : {ikon if ikon else "tidak ada yang identik dengan default Capacitor"}')


if __name__ == '__main__':
    main(sys.argv[1:])
