#!/usr/bin/env python3
"""Tambah blok glyph primeicons yang hilang ke subset packages/ui/src/icons.css.

Subset icons.css dibangkitkan otomatis; ikon-ikon yang dipakai fitur baru
(panduan, ppdb, pengumuman, dll.) belum ikut diregenerasi sehingga glyph
tampil kosong. Skrip ini HANYA MENAMBAH blok `.pi-<nama>:before { content }
` yang hilang — tidak mengubah blok lain (konservatif, murni tampilan).
"""
import re
import pathlib

ROOT = pathlib.Path('/home/z/simadin')
FULL = ROOT / 'node_modules/primeicons/primeicons.css'
SUBSET = ROOT / 'packages/ui/src/icons.css'

MISSING = [
    'pi-angle-left',
    'pi-arrow-circle-up',
    'pi-bookmark-fill',
    'pi-camera',
    'pi-filter',
    'pi-forward',
    'pi-hourglass',
    'pi-image',
    'pi-link',
    'pi-lock-open',
    'pi-question-circle',
    'pi-sparkles',
    'pi-whatsapp',
]

full_css = FULL.read_text()
subset = SUBSET.read_text()

# Pola blok satu-ikon pada primeicons: `.pi-nama:before { ... }` (bisa satu baris).
blocks = {}
for m in re.finditer(r'(\.pi-[a-z0-9-]+:before\s*\{[^}]*\})', full_css):
    name = m.group(1).split(':')[0]
    blocks.setdefault(name, m.group(1))

appended = []
for icon in MISSING:
    key = f'.{icon}'
    block = blocks.get(key)
    if not block:
        print(f'!! {icon} tidak ditemukan di primeicons penuh — lewati')
        continue
    if re.search(re.escape(key) + r':before', subset):
        print(f'-- {icon} sudah ada di subset')
        continue
    subset = subset.rstrip('\n') + '\n\n' + block + '\n'
    appended.append(icon)

SUBSET.write_text(subset)
print('Ditambahkan:', ', '.join(appended))
print(f'Total blok: {len(appended)}/{len(MISSING)}')
