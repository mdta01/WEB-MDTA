'use client'

import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { BookOpen, Download, Info, RefreshCw, ShieldCheck, Users, Wallet } from 'lucide-react'
import { QRCodeSVG } from 'qrcode.react'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { KratonSectionHeader } from '@/components/kraton'

/**
 * UnduhApkSection — Pusat Unduhan Aplikasi SIMADIN.
 *
 * Empat kartu peran (Kepala, Guru, Bendahara, Wali), masing-masing dengan:
 *  - Ikon peran dalam kontainer emerald lembut
 *  - Badge versi (v{SIMADIN_APK_VERSION}) + estimasi ukuran berkas
 *  - Kode QR (menunjuk URL absolut domain resmi) agar bisa dipindai dari HP
 *  - Tombol "Unduh APK" (anchor + attribute download)
 *
 * Diikuti strip panduan pemasangan 3 langkah + catatan distribusi internal.
 *
 * Catatan dark mode: palet mengikuti pola section lain (kelas warna hardcoded
 * emerald/parchment yang otomatis dipetakan ke varian gelap oleh layer
 * auto-dark di globals.css). KOTAK QR sengaja memakai inline style putih
 * (bukan kelas bg-*) agar TIDAK ikut tergelapkan — QR butuh latar terang
 * agar tetap terbaca kamera di kedua tema.
 */

// Versi berkas APK di public/apk/ — satu sumber untuk QR, tombol unduh, dan
// badge. Naikkan bersamaan dengan: mobile/android/app/build.gradle
// (versionName/versionCode) dan apps/mobile/package.json di repo SIMADIN.
// Kebijakan versi yang ditampilkan aplikasi diambil dari endpoint APP_VERSION
// API SIMADIN (lihat /api/simadin/app-version) — halaman ini hanya menyimpan
// versi berkasnya sendiri; kalau keduanya tidak sama, strip peringatan muncul.
export const SIMADIN_APK_VERSION = '1.1.2'

// Path dasar berkas APK di folder public/ (public/apk/simadin-*.apk)
const APK_BASE = '/apk/simadin-'

// URL situs kanonik — isi QR memakai URL absolut agar ponsel selalu mengunduh
// dari domain resmi (konsisten dengan BASE_URL di Breadcrumbs).
const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://mdta-tawangsari.vercel.app'

const APK_SIZE_LABEL = '~2,8 MB'

type SimadinRole = {
  key: string
  name: string
  desc: string
  icon: React.ElementType
}

const ROLES: SimadinRole[] = [
  {
    key: 'kepala',
    name: 'SIMADIN Kepala',
    desc: 'Pantau ringkasan madrasah, audit data, dan pengumuman.',
    icon: ShieldCheck,
  },
  {
    key: 'guru',
    name: 'SIMADIN Guru',
    desc: 'Presensi, jadwal mengajar, dan input nilai.',
    icon: BookOpen,
  },
  {
    key: 'bendahara',
    name: 'SIMADIN Bendahara',
    desc: 'Tagihan SPP, pembayaran, dan laporan keuangan.',
    icon: Wallet,
  },
  {
    key: 'wali',
    name: 'SIMADIN Wali',
    desc: 'Agenda santri, pengumuman, dan komunikasi madrasah.',
    icon: Users,
  },
]

const INSTALL_STEPS = [
  'Unduh APK melalui tombol unduh atau pindai kode QR pada kartu peran.',
  'Izinkan "Instal aplikasi tidak dikenal" saat diminta oleh perangkat.',
  'Buka aplikasi, lalu masuk dengan akun SIMADIN masing-masing.',
]

function apkPath(roleKey: string): string {
  return `${APK_BASE}${roleKey}-${SIMADIN_APK_VERSION}-release.apk`
}

/** Jawaban proxy kebijakan versi (/api/simadin/app-version). */
interface VersionPolicy {
  latest: string
  minVersion: string
  source: 'server' | 'fallback'
}

/**
 * useLatestVersionPolicy — versi terbaru menurut kebijakan API SIMADIN.
 *
 * Ini menutup keluhan "versi tidak sinkron dengan tampilan" di sisi web:
 * angka versi yang dulu diketik manual di halaman ini kini dibandingkan
 * langsung dengan kebijakan APP_VERSION yang sama dengan yang dibaca APK.
 * Gagal fetch → null (badge tetap memakai konstanta berkas, tidak ada
 * strip peringatan palsu).
 */
function useLatestVersionPolicy(): VersionPolicy | null {
  const [policy, setPolicy] = useState<VersionPolicy | null>(null)
  useEffect(() => {
    let alive = true
    fetch('/api/simadin/app-version')
      .then((res) => (res.ok ? res.json() : null))
      .then((body: { data?: VersionPolicy } | null) => {
        if (alive && body?.data?.latest) setPolicy(body.data)
      })
      .catch(() => {
        /* offline — badge konstanta tetap benar untuk berkas di halaman ini */
      })
    return () => {
      alive = false
    }
  }, [])
  return policy
}

export default function UnduhApkSection() {
  const policy = useLatestVersionPolicy()
  /** Kebijakan menyebut versi yang BELUM ada berkasnya di halaman ini. */
  const behindPolicy = policy?.source === 'server' && policy.latest !== SIMADIN_APK_VERSION

  return (
    <section
      id="unduh-apk"
      aria-labelledby="unduh-apk-heading"
      className="container mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-8 scroll-mt-20"
    >
      {/* Header section — KratonSectionHeader (pattern konsisten antar section).
          id="unduh-apk-heading" diletakkan pada span di dalam judul agar
          aria-labelledby pada <section> menunjuk teks heading tanpa duplikat. */}
      <KratonSectionHeader
        badge="Aplikasi Resmi Madrasah"
        title={<span id="unduh-apk-heading">Pusat Unduhan Aplikasi SIMADIN</span>}
        subtitle="Aplikasi administrasi SIMADIN tersedia untuk empat peran: kepala madrasah, guru, bendahara, dan wali santri. Demi keamanan data, unduh aplikasi hanya melalui situs resmi madrasah."
        align="center"
      />

      {/* Strip status kebijakan versi — tampil hanya bila kebijakan API
          SIMADIN menyebut versi yang belum tersedia di halaman ini (berkas
          APK sedang menyebar), atau sekadar membenarkan versi sinkron. */}
      {policy?.source === 'server' && (
        <p
          role="status"
          className={`mx-auto flex max-w-2xl items-center justify-center gap-2 rounded-xl border px-4 py-2.5 text-xs leading-relaxed ${
            behindPolicy
              ? 'border-amber-300 bg-amber-50 text-amber-900'
              : 'border-emerald-200 bg-emerald-50 text-emerald-900'
          }`}
        >
          <RefreshCw className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          {behindPolicy ? (
            <span>
              Kebijakan versi terbaru: <strong>v{policy.latest}</strong>. Berkas v{SIMADIN_APK_VERSION} di
              halaman ini sedang disesuaikan — aplikasi terpasang juga memeriksa pembaruan
              otomatis (Pengaturan → Informasi Aplikasi).
            </span>
          ) : (
            <span>
              Versi terbaru <strong>v{policy.latest}</strong> tersinkron dengan kebijakan APP_VERSION
              API SIMADIN — aplikasi terpasang memeriksa pembaruan otomatis.
            </span>
          )}
        </p>
      )}

      {/* Grid kartu peran */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {ROLES.map((role, idx) => {
          const path = apkPath(role.key)
          const apkUrl = `${SITE_URL}${path}`
          const Icon = role.icon
          return (
            <motion.div
              key={role.key}
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-50px' }}
              transition={{ delay: idx * 0.05, duration: 0.5 }}
            >
              {/* Wrapper menahan lebar kartu pada kolom grid (anti overflow) */}
              <div className="min-w-0 max-w-full h-full">
                <Card className="border border-[#e4e2de] shadow-premium card-hover rounded-2xl bg-[#ffffff] w-full h-full overflow-hidden">
                  <CardContent className="px-5 h-full flex flex-col items-center text-center gap-3">
                    {/* Ikon peran — kontainer emerald lembut */}
                    <div className="w-12 h-12 rounded-2xl bg-[#064e3b]/10 flex items-center justify-center shrink-0 shadow-md">
                      <Icon className="h-6 w-6 text-[#003527]" aria-hidden="true" />
                    </div>
                    <h3 className="font-semibold text-[#003527] text-base leading-snug">
                      {role.name}
                    </h3>
                    <p className="text-xs text-[#404944]/80 leading-relaxed">{role.desc}</p>

                    {/* Meta: versi + ukuran */}
                    <div className="flex flex-wrap items-center justify-center gap-1.5">
                      <Badge variant="outline" className="text-xs">
                        v{SIMADIN_APK_VERSION}
                      </Badge>
                      <Badge variant="outline" className="text-xs">
                        {APK_SIZE_LABEL}
                      </Badge>
                    </div>

                    {/* QR — kotak putih dipertahankan di kedua tema (inline style,
                        bukan kelas bg-*) supaya QR tetap terbaca kamera saat
                        mode gelap aktif. */}
                    <div
                      className="rounded-xl p-2.5 shadow-sm"
                      style={{ backgroundColor: '#ffffff' }}
                    >
                      <QRCodeSVG
                        value={apkUrl}
                        size={100}
                        bgColor="#ffffff"
                        fgColor="#000000"
                        level="M"
                        role="img"
                        aria-label={`Kode QR unduh ${role.name} versi ${SIMADIN_APK_VERSION}`}
                      />
                    </div>

                    {/* Tombol unduh — h-11 (44px) sesuai standar touch target */}
                    <Button
                      className="w-full bg-[#003527] hover:bg-[#064e3b] text-white rounded-xl h-11 font-semibold mt-auto"
                      asChild
                    >
                      <a
                        href={path}
                        download
                        aria-label={`Unduh APK ${role.name} versi ${SIMADIN_APK_VERSION}, ukuran ${APK_SIZE_LABEL}`}
                      >
                        <Download className="h-4 w-4" aria-hidden="true" />
                        Unduh APK
                      </a>
                    </Button>
                  </CardContent>
                </Card>
              </div>
            </motion.div>
          )
        })}
      </div>

      {/* Strip panduan pemasangan */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: '-50px' }}
        transition={{ duration: 0.5 }}
      >
        <div className="rounded-2xl border border-[#e4e2de] bg-[#fbf9f5] p-5 sm:p-6 shadow-premium">
          {/* Judul strip — pattern bar emas samping, konsisten dengan header
              grup di DownloadSection */}
          <h3 className="text-lg font-bold text-[#003527] mb-4 flex items-center gap-2">
            <span
              className="w-1.5 h-5 bg-gradient-to-b from-[#cca72f] to-[#895033] rounded-full"
              aria-hidden="true"
            />
            Cara Pemasangan
          </h3>
          <ol className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
            {INSTALL_STEPS.map((step, i) => (
              <li key={step} className="flex items-start gap-3">
                <span
                  className="w-7 h-7 rounded-full bg-[#003527] text-white text-xs font-bold flex items-center justify-center shrink-0 mt-0.5"
                  aria-hidden="true"
                >
                  {i + 1}
                </span>
                <p className="text-xs text-[#404944] leading-relaxed">{step}</p>
              </li>
            ))}
          </ol>
          <p className="mt-4 pt-4 border-t border-[#e4e2de] text-xs text-[#404944]/70 flex items-start gap-2 leading-relaxed">
            <Info className="h-3.5 w-3.5 shrink-0 mt-0.5 text-[#cca72f]" aria-hidden="true" />
            <span>
              Berkas .apk versi rilis (signed release), disediakan untuk distribusi
              internal madrasah — unduh hanya dari situs resmi. Pengguna 1.0.8 (debug lama)
              perlu menghapus aplikasi lama dulu sebelum memasang v{SIMADIN_APK_VERSION}; sejak v1.0.9
              signature sudah tetap, jadi versi berikutnya ter-update langsung tanpa
              hapus-install. Aplikasi juga memeriksa pembaruan otomatis lewat kebijakan
              APP_VERSION: versi di bawah minimum ditandai wajib update, versi lama lainnya
              diberi tawaran yang bisa ditunda.
            </span>
          </p>
        </div>
      </motion.div>
    </section>
  )
}
