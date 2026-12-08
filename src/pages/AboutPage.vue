<script setup lang="ts">
import { Heart } from 'lucide-vue-next'
</script>
<template>
  <article class="page prose">
    <div class="eyebrow"><Heart :size="16" /> KETEMU KARENA KOPI. COCOK KARENA SELERA.</div>
    <h1>Cari yang bikin<br /><em>ingin kembali.</em></h1>
    <p class="hero-copy">
      Ngopi Mana mempertemukanmu dengan kedai di Yogyakarta lewat dua pilihan sederhana. Konsepnya
      seperti cari jodoh: kenalan, rasakan chemistry-nya, lalu pilih tempat yang paling cocok.
    </p>
    <h2>Dua kedai. Satu pilihan hati.</h2>
    <p>
      Pilih kedai berdasarkan pengalaman dan seleramu. Buka profil atau Google Maps untuk
      mengenalnya. Belum pernah ke keduanya? Lewati saja. Yang dibandingkan adalah kedai, bukan
      pengunjung, foto pribadi, atau penampilan seseorang.
    </p>
    <h2>Favorit yang tumbuh bersama komunitas.</h2>
    <p>
      Semua kedai mulai dari 1.400 Points. Menang melawan lawan berperingkat lebih tinggi memberi
      kenaikan lebih besar. Kami memakai K = 32 dan pembagi 400; dua kedai dengan rating sama
      bertukar 16 poin. Rating hanya berubah setelah server mengonfirmasi pilihanmu.
    </p>
    <p>
      Kedai masuk peringkat resmi setelah 10 pertandingan selesai. Kedai baru ada di bagian Belum
      berperingkat. Persentase menang dihitung dari kemenangan dibagi pertandingan selesai. Tren
      menunjukkan perubahan dari pertandingan terakhir. Points bukan rating Google Maps.
    </p>
    <h2>Selera itu personal.</h2>
    <p>
      Peringkat mencerminkan pilihan orang yang berpartisipasi, bukan jaminan kualitas atau ukuran
      seluruh warga Jogja. Jumlah peserta, paparan, dan pengalaman pribadi dapat memengaruhi hasil.
      Tidak ada persentase kecocokan atau statistik pengunjung yang dibuat-buat.
    </p>
    <h2>Nama nyata, sumber jelas.</h2>
    <p>
      Katalog awal berisi 50 kedai dan cabang nyata. Nama serta alamat ditinjau dari situs kedai,
      tautan Maps yang diterbitkan pemilik, dan direktori publik. Halaman profil mencantumkan sumber
      dan tanggal peninjauan. Beberapa tombol Maps membuka pencarian nama dan alamat, bukan pin
      terverifikasi. Periksa kembali lokasi sebelum berangkat.
    </p>
    <p>
      Foto kedai ditampilkan dari situs kedai atau sumber editorial, dengan kredit pada profil. Foto
      dapat berasal dari dokumentasi lama. Jika belum tersedia atau gagal dimuat, kami menampilkan
      penanda, bukan foto kedai lain. Kami tidak menyalin ulasan, rating, atau identitas pengunjung
      Google Maps. Jam buka tidak ditampilkan sebelum diverifikasi. Tidak ada hubungan afiliasi yang
      diklaim dengan kedai.
    </p>
    <h2>Privasi tetap punya tempat.</h2>
    <p>
      Voting membuat akun anonim dengan ID acak. Kami menyimpan ID itu bersama pertandingan,
      pilihan, dan waktu untuk mencegah duplikasi serta membatasi penyalahgunaan. Tidak ada foto
      pribadi, nama, email, atau sidik jari browser yang diminta dari pemilih. Penyedia autentikasi
      dan CAPTCHA dapat memproses informasi jaringan untuk keamanan.
    </p>
    <p>
      Setiap akun dibatasi 10 pilihan per menit dan 100 per hari UTC. Pertandingan kedaluwarsa
      setelah 10 menit. Menghapus data browser dapat membuat akun baru, sehingga batas akun perlu
      didukung CAPTCHA dan pembatasan pendaftaran. Identitas pemilih tidak tersedia di API publik.
    </p>
    <h2>Usulkan kedai, bantu teman ngopi.</h2>
    <p>
      Pengajuan kedai membutuhkan email terverifikasi, dua foto berizin, alamat, dan pin lokasi.
      Email disimpan oleh Supabase Auth. Form, foto privat, dan catatan review dapat diakses
      pengusul serta administrator. Setelah disetujui, informasi kedai dan foto tampak depan
      dipublikasikan; email pengusul tidak ditampilkan. Metadata foto dibuang saat pemrosesan
      server.
    </p>
    <p>
      Peta pengajuan memuat tile OpenStreetMap; kami tidak meminta lokasi perangkat. CAPTCHA
      memproses permintaan untuk keamanan. Maksimal dua percobaan pengajuan/perbaikan per hari UTC
      dan lima usulan menunggu. Pemeriksaan otomatis tidak menggantikan verifikasi admin.
    </p>
    <RouterLink to="/suggest">Usulkan kedai favoritmu</RouterLink>
    <h2 id="mode-coba">Kenapa ada mode coba?</h2>
    <p>
      Mode coba memungkinkanmu menjelajahi kedai dan mencoba tombol hati tanpa mengirim voting
      komunitas. Pilihan percobaan hanya berlaku selama halaman dibuka; tidak mengubah Points,
      jumlah pertandingan, atau peringkat. Voting sungguhan membutuhkan layanan akun anonim dan
      database yang sudah siap.
    </p>
    <RouterLink to="/" class="button"><Heart :size="17" /> Temukan jodoh ngopimu</RouterLink>
  </article>
</template>
