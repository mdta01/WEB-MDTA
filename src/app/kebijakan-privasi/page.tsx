import type { Metadata } from 'next'
import { LegalShell } from '@/components/legal/LegalShell'

const BASE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://mdta-tawangsari.vercel.app'

export const metadata: Metadata = {
  title: 'Kebijakan Privasi',
  description:
    'Kebijakan Privasi MDTA Miftahul Ulum 01 — bagaimana kami mengumpulkan, menggunakan, dan melindungi data Anda, termasuk disclosure iklan Google AdSense dan cookie pihak ketiga.',
  alternates: { canonical: `${BASE_URL}/kebijakan-privasi` },
}

export default function KebijakanPrivasiPage() {
  return (
    <LegalShell
      title="Kebijakan Privasi"
      subtitle="Kami menghargai privasi pengunjung situs, wali santri, dan calon santri. Dokumen ini menjelaskan data apa yang kami kumpulkan, bagaimana kami menggunakannya, serta bagaimana iklan pihak ketiga (Google AdSense) bekerja di situs ini."
      updatedAt="17 Desember 2026"
      icon="shield"
    >
      <h2>1. Pendahuluan</h2>
      <p>
        Kebijakan Privasi ini berlaku untuk situs web resmi MDTA Miftahul Ulum 01 (selanjutnya disebut
        &quot;situs&quot;, &quot;kami&quot;, atau &quot;madrasah&quot;) yang dapat diakses melalui domain kami. Dengan
        mengakses dan menggunakan situs ini, Anda dianggap telah membaca dan memahami isi kebijakan ini.
      </p>
      <p>
        Situs ini adalah situs informasi madrasah yang menyajikan berita, pengumuman, agenda kegiatan, informasi
        PPDB (Penerimaan Peserta Didik Baru), galeri, dan layanan informasi lainnya bagi masyarakat serta wali santri.
      </p>

      <h2>2. Informasi yang Kami Kumpulkan</h2>
      <p>Tergantung layanan yang Anda gunakan, kami dapat mengumpulkan:</p>
      <ul>
        <li>
          <strong>Data Pendaftaran PPDB</strong> — data calon santri (nama lengkap, NIK, nomor KK, tempat/tanggal
          lahir, jenis kelamin, asal sekolah) dan data orang tua/wali (nama, status, NIK, tempat/tanggal lahir,
          pendidikan, pekerjaan, alamat, nomor HP). Data ini dikirim oleh Anda sendiri melalui formulir pendaftaran
          online dan digunakan khusus untuk proses seleksi PPDB.
        </li>
        <li>
          <strong>Pesan Kontak &amp; Saran</strong> — nama, email/telepon, dan isi pesan yang Anda kirimkan melalui
          formulir kontak atau formulir saran.
        </li>
        <li>
          <strong>Newsletter</strong> — nama (opsional) dan alamat email, jika Anda berlangganan newsletter madrasah.
        </li>
        <li>
          <strong>Data Teknis &amp; Analitik</strong> — informasi perangkat, jenis peramban, halaman yang dikunjungi,
          dan data statistik kunjungan yang dikumpulkan secara agregat untuk keperluan pemeliharaan dan peningkatan
          kualitas situs.
        </li>
        <li>
          <strong>Token Notifikasi</strong> — apabila Anda mengaktifkan notifikasi web push, token langganan notifikasi
          perangkat Anda disimpan untuk mengirimkan pemberitahuan berita dan pengumuman madrasah. Anda dapat
          menonaktifkan notifikasi kapan saja melalui pengaturan peramban.
        </li>
      </ul>

      <h2>3. Penggunaan Informasi</h2>
      <p>Informasi yang kami kumpulkan digunakan untuk:</p>
      <ul>
        <li>Memproses pendaftaran PPDB dan komunikasi dengan wali calon santri;</li>
        <li>Menjawab pesan, pertanyaan, dan saran yang Anda kirimkan;</li>
        <li>Mengirimkan newsletter dan pengumuman madrasah kepada yang berlangganan;</li>
        <li>Mengirimkan notifikasi berita/pengumuman kepada yang mengaktifkan notifikasi;</li>
        <li>Memelihara, mengamankan, dan meningkatkan kualitas situs;</li>
        <li>Memenuhi kewajiban administrasi madrasah yang berlaku.</li>
      </ul>
      <p>
        Kami <strong>tidak</strong> menjual atau menyewakan data pribadi Anda kepada pihak lain untuk tujuan
        komersial.
      </p>

      <h2>4. Cookie &amp; Teknologi Serupa</h2>
      <p>
        Situs ini menggunakan cookie dan teknologi penyimpanan serupa (seperti localStorage) untuk keperluan
        fungsional, misalnya menyimpan preferensi tema (mode terang/gelap), status sesi admin, dan preferensi bahasa
        perangkat. Cookie ini umumnya tidak berisi data pribadi dan dapat Anda hapus melalui pengaturan peramban.
      </p>

      <h2>5. Iklan Google AdSense &amp; Cookie Pihak Ketiga</h2>
      <p>
        Situs ini menayangkan iklan melalui <strong>Google AdSense</strong>. Terkait hal tersebut, kami menyampaikan
        hal-hal berikut sesuai kebijakan program AdSense:
      </p>
      <ul>
        <li>
          Pihak ketiga, termasuk <strong>Google</strong>, menggunakan cookie untuk menayangkan iklan berdasarkan
          kunjungan pengguna sebelumnya ke situs ini atau situs web lainnya.
        </li>
        <li>
          Penggunaan cookie iklan oleh Google memungkinkan Google dan mitranya untuk menayangkan iklan kepada
          pengguna berdasarkan kunjungan mereka ke situs ini dan/atau situs lain di Internet.
        </li>
        <li>
          Pengguna dapat menonaktifkan iklan yang dipersonalisasi dengan mengunjungi{' '}
          <a href="https://www.google.com/settings/ads" target="_blank" rel="noopener noreferrer">
            Pengaturan Iklan Google
          </a>
          .
        </li>
        <li>
          Pengguna juga dapat mengelola preferensi iklan dari banyak perusahaan pihak ketiga melalui{' '}
          <a href="https://www.aboutads.info/choices/" target="_blank" rel="noopener noreferrer">
            www.aboutads.info/choices
          </a>
          .
        </li>
        <li>
          Untuk informasi lengkap mengenai bagaimana Google menggunakan data, silakan baca{' '}
          <a href="https://policies.google.com/technologies/partner-sites" target="_blank" rel="noopener noreferrer">
            kebijakan privasi Google untuk situs mitra
          </a>
          .
        </li>
      </ul>

      <h2>6. Layanan Pihak Ketiga Lainnya</h2>
      <p>Situs ini memanfaatkan beberapa layanan pihak ketiga yang mungkin memproses data teknis:</p>
      <ul>
        <li>
          <strong>Cloudinary</strong> — penyimpanan dan penyajian gambar serta dokumen (lampiran pengumuman, file
          download).
        </li>
        <li>
          <strong>Vercel</strong> — hosting dan analitik performa situs (Speed Insights).
        </li>
        <li>
          <strong>Firebase Cloud Messaging (Google)</strong> — pengiriman notifikasi push kepada pengguna yang
          mengaktifkannya.
        </li>
      </ul>
      <p>
        Setiap layanan memiliki kebijakan privasinya masing-masing. Kami menyarankan Anda membaca kebijakan privasi
        penyedia layanan tersebut untuk informasi lebih rinci.
      </p>

      <h2>7. Data Anak &amp; Persetujuan Orang Tua</h2>
      <p>
        Sebagian data yang kami proses melalui formulir PPDB merupakan data anak di bawah umur. Data tersebut
        diinput langsung oleh orang tua/wali calon santri. Dengan mengirimkan formulir pendaftaran, orang tua/wali
        menyatakan menyetujui pengumpulan dan penggunaan data untuk keperluan proses penerimaan peserta didik baru
        di madrasah. Kami tidak dengan sengaja mengumpulkan data anak melalui jalur lain.
      </p>

      <h2>8. Penyimpanan &amp; Keamanan Data</h2>
      <p>
        Data yang Anda kirimkan disimpan pada basis data madrasah yang dilindungi dengan pengaturan akses terbatas
        (hanya pengelola/admin madrasah yang berwenang). Kami menerapkan langkah-langkah teknis yang wajar untuk
        melindungi data dari akses, perubahan, pengungkapan, atau pemusnahan yang tidak sah. Meskipun demikian, tidak
        ada metode transmisi melalui Internet yang 100% aman, sehingga kami tidak dapat menjamin keamanan absolut.
      </p>

      <h2>9. Hak Anda</h2>
      <p>Anda berhak untuk:</p>
      <ul>
        <li>Meminta akses, koreksi, atau penghapusan data pribadi Anda yang kami simpan;</li>
        <li>Berhenti berlangganan newsletter kapan saja melalui tautan berhenti berlangganan pada setiap email atau dengan menghubungi kami;</li>
        <li>Menonaktifkan notifikasi push melalui pengaturan peramban Anda;</li>
        <li>Mengelola atau menonaktifkan cookie dan iklan personalisasi (lihat bagian 5 di atas).</li>
      </ul>
      <p>
        Permintaan terkait data dapat disampaikan melalui kontak yang tercantum pada bagian akhir dokumen ini.
      </p>

      <h2>10. Perubahan Kebijakan Privasi</h2>
      <p>
        Kami dapat memperbarui Kebijakan Privasi ini dari waktu ke waktu, misalnya mengikuti perkembangan layanan
        situs atau perubahan peraturan. Setiap perubahan akan dipublikasikan pada halaman ini dengan tanggal
        pembaruan yang tercantum di bagian atas. Penggunaan situs setelah perubahan dianggap sebagai persetujuan
        atas kebijakan yang diperbarui.
      </p>

      <h2>11. Kontak</h2>
      <p>
        Apabila Anda memiliki pertanyaan, permintaan, atau keberatan terkait Kebijakan Privasi ini maupun pemrosesan
        data pribadi Anda, silakan hubungi <strong>MDTA Miftahul Ulum 01</strong> melalui alamat, telepon, atau
        email resmi madrasah yang tercantum pada bagian Kontak di situs ini. Anda juga dapat menggunakan tombol
        WhatsApp atau formulir kontak yang tersedia di situs ini.
      </p>
    </LegalShell>
  )
}
