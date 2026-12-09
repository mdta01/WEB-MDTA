import Script from 'next/script'

/**
 * GoogleAdSense — memuat script loader AdSense (adsbygoogle.js).
 *
 * Script loader ini wajib ada di setiap halaman yang ingin menampilkan unit
 * iklan AdSense. Cukup dimuat SEKALI di root layout; unit iklan individual
 * (ins class="adsbygoogle") tinggal ditempatkan di komponen terkait.
 *
 * - Publisher ID: ca-pub-2996349099999755
 * - strategy="afterInteractive": dimuat setelah halaman interaktif — sesuai
 *   rekomendasi AdSense (atribut `async` asli). Tidak memblokir render awal.
 * - crossorigin="anonymous": diperlukan oleh AdSense untuk cookie & pelaporan.
 *
 * Server Component — script diinjeksi ke SSR HTML <head> supaya bot AdSense
 * dan crawler dapat memverifikasinya. Loader saja (tanpa unit <ins>) tidak
 * menampilkan iklan, jadi aman dimuat di semua route termasuk /admin.
 */
const ADSENSE_CLIENT = 'ca-pub-2996349099999755'
const ADSENSE_SRC = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${ADSENSE_CLIENT}`

export default function GoogleAdSense() {
  return (
    <Script
      src={ADSENSE_SRC}
      strategy="afterInteractive"
      crossOrigin="anonymous"
    />
  )
}
