# Usulan kedai oleh komunitas

## Route dan akses

- `/suggest`: form, daftar usulan sendiri, status, dan perbaikan.
- `/login`: masuk/daftar lewat tautan email dan mengatur password setelah verifikasi.
- `/admin/login`: login email/password administrator.
- `/admin/submissions`: antrean review administrator.
- `/admin/cafes`: pengelolaan katalog yang telah dipublikasikan.

Tidak ada password default. Akun Supabase Auth permanen yang sudah terkonfirmasi perlu keanggotaan `admin_users` dari operator tepercaya. Metadata profil pengguna tidak memberikan hak admin. Jangan menyimpan password atau service-role key dalam kode frontend.

## Setup

1. Jalankan `npx supabase db push --remote` untuk migrasi `202612080001_submissions.sql`.
2. Deploy `npx supabase functions deploy cafe-submissions --use-api` dan `npx supabase functions deploy community-photo --use-api`.
3. Aktifkan Email provider, signup, dan konfirmasi email di Supabase Auth. Tambahkan URL frontend `/login` pada redirect allowlist. Local: `http://localhost:5173/login`; produksi: domain Netlify sebenarnya. Tautan masuk menggunakan template Magic Link standar.
4. Buat widget Cloudflare Turnstile untuk hostname frontend. Isi `VITE_TURNSTILE_SITE_KEY` di `.env.local` dan Netlify. Site key bersifat publik. Atur secret widget yang sama sebagai **Supabase Edge Function secret** `TURNSTILE_SECRET_KEY` melalui Dashboard → Edge Functions → Secrets. Jangan kirim secret lewat chat atau memasukkannya ke variabel VITE.
5. Jika Supabase Auth CAPTCHA diaktifkan, gunakan pasangan Turnstile yang sama di pengaturan Auth. Token login dan pengajuan terpisah dan sekali pakai. Restart Vite/redeploy frontend setelah mengubah site key.
6. Gunakan SMTP milik proyek untuk pengiriman email publik yang andal. Batas/provider email Supabase tetap berlaku. Pengiriman pengajuan sengaja gagal tertutup (503) bila secret CAPTCHA belum tersedia.

`verify_jwt=false` pada dua fungsi bukan penghapusan otorisasi: `cafe-submissions` memverifikasi bearer token melalui `auth.getUser`, menolak anonim/email belum terverifikasi, dan memeriksa `is_admin` untuk review. Endpoint `community-photo` memang public-read tetapi memeriksa status approved, kedai aktif, dan referensi foto yang masih dipakai sebelum mengirim bytes.

## Form dan verifikasi

Form wajib mencakup identitas/cabang, tautan tempat Maps, alamat/desa, salah satu dari 78 kecamatan dalam lima kabupaten/kota DIY, koordinat, deskripsi, status operasional, hubungan pengusul, dua foto, dan tiga persetujuan. Daftar kecamatan disimpan di `_shared/regions.json` dan migrasi, bukan input bebas. Situs/Instagram resmi serta catatan kunjungan opsional.

Tautan Maps dinormalisasi menjadi identitas CID atau Place ID. Tautan pencarian tanpa identitas tempat ditolak. Tautan pendek hanya dapat mengikuti maksimal lima redirect HTTPS menuju hostname Maps yang diizinkan; tidak ada arbitrary fetch URL dari pengguna. Kecocokan koordinat dengan tempat dan batas DIY sebenarnya harus diperiksa admin: bounding box awal bukan polygon batas administratif atau bukti lokasi.

Cek katalog menampilkan kandidat dari nama/kecamatan, identitas tempat, atau jarak koordinat sederhana (~100 m). Database menolak identitas tempat yang sudah ada/sedang ditinjau serta nama lengkap/cabang yang sama dalam kecamatan. Catatan pending milik pengguna lain tidak dikembalikan. Data lama belum semuanya mempunyai CID/Place ID atau koordinat; pemeriksaan admin tetap wajib.

## Status dan kuota

`uploading → pending → approved / changes_requested / rejected`.

Pemilik dapat memperbaiki hanya status `changes_requested`, dengan dua foto baru dan CAPTCHA. Approval membuat tepat satu kedai aktif dengan 1.400 Points dan nol pertandingan dalam satu transaksi; mengulang approval mengembalikan kedai yang sama. Status belum buka/tidak yakin harus dikembalikan untuk perbaikan sebelum disetujui.

Advisory lock per akun menjaga maksimum dua reservasi pengajuan/perbaikan per UTC day dan lima usulan pending/changes_requested/uploading aktif. Reservasi upload lebih dari satu jam tidak mengisi kuota pending, tetapi tetap mengisi kuota hari asal. Upload gagal setelah reservasi tetap menghabiskan kuota; retry request/data identik menggunakan reservasi lama. File yang sudah tersimpan tidak dapat ditimpa oleh retry. File/data yang diubah harus memakai request UUID baru. CAPTCHA yang kedaluwarsa memerlukan challenge baru.

## Foto dan privasi

Server memeriksa signature dan MIME JPEG/PNG/WebP, ukuran maksimal 2 MB, minimum 400×300 dan maksimum 8 juta piksel sebelum decoding. ImageScript 4.2.2 mendecode, memperkecil maksimal 1600px, menyalin hanya pixel ke gambar baru, dan mengencode JPEG. Metadata input termasuk GPS/EXIF tidak dipertahankan. Dua foto dengan output hash sama ditolak; ini tidak mendeteksi semua foto yang dimodifikasi atau dicuri.

Bucket `cafe-submissions` privat. Pengguna tidak memperoleh hak upload/update/delete langsung; hanya Edge Function memegang kredensial server. Pemilik dan admin memperoleh signed URL 10 menit untuk foto tersimpan yang direferensikan usulan. Email pemilik tidak diekspos lewat API katalog atau daftar usulan. Foto depan baru dibaca publik melalui `/functions/v1/community-photo?id=<proposal-id>` setelah approval; foto area tetap privat. Mengganti foto lewat admin biasa tetap menggunakan `cafe-images`.

Storage dan PostgreSQL tidak mempunyai transaksi bersama. Reservasi dan foto yang gagal dapat menjadi orphan. Operator dapat membersihkan objek yang berumur >24 jam **hanya jika tidak direferensikan `front_path`/`interior_path` dan tidak terkait reservasi uploading aktif**. Jangan hapus foto depan usulan approved selama dipakai katalog. Data usulan dan feedback saat ini disimpan sampai operator melakukan peninjauan retensi; tidak ada job penghapusan otomatis. Signed URL yang sudah terbit dapat tetap berlaku sampai 10 menit meski status berubah.

## Pengujian

```sh
npm run test
TEST_DATABASE_URL=postgresql://localhost/ngopi_mana_test npm run test:db
npm run test:e2e:submissions
npx deno check --config supabase/functions/cafe-submissions/deno.json supabase/functions/cafe-submissions/index.ts supabase/functions/community-photo/index.ts
npm run lint
npm run build
```

Tes DB hanya boleh menggunakan database lokal sekali pakai `ngopi_mana_test`; suite mereset skema di sana. Tes UI memakai transport Auth/Storage/Edge/CAPTCHA tiruan, sedangkan validator gambar dan SQL produksi diuji langsung. Pengiriman CAPTCHA/email nyata memerlukan konfigurasi operator dan tidak dipalsukan sebagai tes produksi berhasil.

## Login bersama

Tombol Masuk pada header dan Akun pada dock membuka `/login`. Halaman ini menyediakan login email/password dan registrasi (12–128 karakter serta konfirmasi password). Supabase mengirim konfirmasi email; akun baru tidak memperoleh peran admin. Setelah login sukses, `is_admin()` diperiksa dari database: admin diarahkan ke `/admin`, pengguna biasa ke `/suggest` jika datang dari ajakan usulan (`/login?next=suggest`), atau ke halaman akun. Redirect dibatasi tujuan tersebut, tanpa URL bebas dari klien. Akun yang sudah masuk mendapatkan tombol dashboard hanya jika RPC peran admin mengizinkan.

Route `/admin/login` tetap tersedia untuk kompatibilitas, tetapi tautannya tidak ditampilkan sebagai menu terpisah kepada publik. Semua route admin dan RPC masih memeriksa izin server. Form `/suggest` tetap membutuhkan akun permanen dengan email terkonfirmasi; login saja tanpa konfirmasi email tidak cukup. Pengaturan Turnstile pengajuan tetap wajib.

Autentikasi memakai `AuthLayout.vue` tanpa navbar/footer publik, dengan `AuthVisual.vue` sebagai komponen gambar. `/account` dan `/admin/login` kini redirect ke `/login` sambil mempertahankan query/hash. Tautan email lama ke `/account` tetap kompatibel. Tombol kembali memanfaatkan riwayat route internal dengan fallback ke beranda. Foto visual memakai referensi katalog Hayati dan mencantumkan atribusi sumber; mobile hanya menampilkan form.
