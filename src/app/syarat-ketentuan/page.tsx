import type { Metadata } from 'next'
import { LegalShell } from '@/components/legal/LegalShell'

const BASE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://mdta-tawangsari.vercel.app'

export const metadata: Metadata = {
  title: 'Syarat & Ketentuan',
  description:
    'Syarat dan ketentuan penggunaan situs web resmi MDTA Miftahul Ulum 01 — aturan penggunaan layanan, hak cipta konten, penafian, dan batasan tanggung jawab.',
  alternates: { canonical: `${BASE_URL}/syarat-ketentuan` },
}

export default function SyaratKetentuanPage() {
  return (
    <LegalShell
      title="Syarat & Ketentuan"
      subtitle="Ketentuan penggunaan situs web resmi MDTA Miftahul Ulum 01. Dengan menggunakan situs ini, Anda menyetujui syarat dan ketentuan yang berlaku."
      updatedAt="17 Desember 2026"
      icon="file"
    >
      <h2>1. Penerimaan Ketentuan</h2>
      <p>
        Dengan mengakses dan menggunakan situs web MDTA Miftahul Ulum 01 (selanjutnya disebut &quot;situs&quot;),
        Anda menyatakan telah membaca, memahami, dan menyetujui untuk terikat pada Syarat &amp; Ketentuan ini beserta
        Kebijakan Privasi kami. Apabila Anda tidak menyetujui salah satu ketentuan, mohon untuk tidak menggunakan
        situs ini.
      </p>

      <h2>2. Layanan Situs</h2>
      <p>Situs ini menyediakan layanan informasi gratis bagi masyarakat, antara lain:</p>
      <ul>
        <li>Informasi profil, program, dan kegiatan madrasah;</li>
        <li>Berita, pengumuman, dan agenda kegiatan;</li>
        <li>Informasi PPDB (Penerimaan Peserta Didik Baru) dan formulir pendaftaran online;</li>
        <li>Pengumuman khusus wali santri;</li>
        <li>Materi dakwah dan kajian;</li>
        <li>Newsletter dan notifikasi (untuk yang berlangganan/mengaktifkan);</li>
        <li>Formulir kontak, saran, dan kanal komunikasi WhatsApp.</li>
      </ul>
      <p>
        Kami berhak mengubah, menambah, atau menghentikan sebagian atau seluruh layanan di atas sewaktu-waktu tanpa
        pemberitahuan sebelumnya.
      </p>

      <h2>3. Penggunaan yang Diperbolehkan</h2>
      <p>Dalam menggunakan situs ini, Anda setuju untuk tidak:</p>
      <ul>
        <li>Melakukan tindakan yang melanggar hukum yang berlaku di Republik Indonesia;</li>
        <li>Mengirimkan data palsu, menyesatkan, atau menyalahgunakan formulir PPDB, kontak, maupun saran;</li>
        <li>Mencoba mengakses area admin, API, atau sistem tanpa otorisasi;</li>
        <li>Melakukan scraping otomatis berlebihan, serangan, atau tindakan yang mengganggu ketersediaan layanan;</li>
        <li>Menggunakan situs untuk menyebarkan konten yang melanggar hukum, SARA, atau merugikan pihak lain.</li>
      </ul>

      <h2>4. Hak Cipta &amp; Konten</h2>
      <p>
        Seluruh konten pada situs ini — termasuk teks, foto, video, logo, dan desain — merupakan milik MDTA Miftahul
        Ulum 01 atau digunakan dengan izin pemilik haknya. Anda diperbolehkan membagikan (share) konten dengan
        tetap mencantumkan sumber. Penggunaan komersial, reproduksi massal, atau modifikasi konten tanpa izin tertulis
        dari madrasah tidak diperkenankan.
      </p>

      <h2>5. Informasi &amp; Penafian (Disclaimer)</h2>
      <p>
        Kami berupaya menyajikan informasi yang akurat dan terkini. Namun, informasi pada situs ini — termasuk jadwal,
        pengumuman PPDB, dan materi kajian — disediakan &quot;sebagaimana adanya&quot; tanpa jaminan keakuratan atau
        kelengkapan yang mutlak. Untuk keputusan penting (misalnya pendaftaran PPDB dan pembayaran), mohon konfirmasi
        kembali melalui kontak resmi madrasah.
      </p>

      <h2>6. Iklan Pihak Ketiga</h2>
      <p>
        Situs ini menampilkan iklan dari pihak ketiga (Google AdSense). Konten iklan sepenuhnya ditentukan dan
        disajikan oleh penyedia iklan, bukan oleh madrasah. Kami tidak bertanggung jawab atas isi, produk, atau
        layanan yang ditawarkan dalam iklan tersebut. Untuk detail terkait cookie iklan, silakan baca{' '}
        <a href="/kebijakan-privasi">Kebijakan Privasi</a> kami.
      </p>

      <h2>7. Tautan ke Situs Lain</h2>
      <p>
        Situs ini dapat memuat tautan ke situs eksternal (misalnya media sosial madrasah). Kami tidak bertanggung
        jawab atas isi dan kebijakan situs-situs tersebut. Penggunaan situs eksternal mengikuti ketentuan masing-masing.
      </p>

      <h2>8. Batasan Tanggung Jawab</h2>
      <p>
        Sepanjang diizinkan oleh hukum yang berlaku, MDTA Miftahul Ulum 01 tidak bertanggung jawab atas kerugian
        langsung maupun tidak langsung yang timbul dari penggunaan atau ketidakmampuan menggunakan situs ini,
        termasuk namun tidak terbatas pada gangguan layanan, kegagalan pengiriman notifikasi, atau kesalahan
        penulisan informasi.
      </p>

      <h2>9. Perubahan Syarat &amp; Ketentuan</h2>
      <p>
        Kami dapat memperbarui Syarat &amp; Ketentuan ini sewaktu-waktu. Versi terbaru selalu tersedia pada halaman
        ini beserta tanggal pembaruan di bagian atas. Penggunaan situs setelah perubahan dianggap sebagai
        persetujuan atas ketentuan yang diperbarui.
      </p>

      <h2>10. Hukum yang Berlaku</h2>
      <p>
        Syarat &amp; Ketentuan ini diatur berdasarkan hukum Republik Indonesia. Segala sengketa yang timbul akan
        diupayakan penyelesaiannya terlebih dahulu secara musyawarah, dan apabila tidak tercapai, akan diselesaikan
        melalui pengadilan yang berwenang.
      </p>

      <h2>11. Kontak</h2>
      <p>
        Pertanyaan mengenai Syarat &amp; Ketentuan ini dapat disampaikan melalui kontak resmi MDTA Miftahul Ulum 01
        yang tercantum pada bagian Kontak di situs ini, atau melalui formulir kontak dan tombol WhatsApp yang
        tersedia.
      </p>
    </LegalShell>
  )
}
