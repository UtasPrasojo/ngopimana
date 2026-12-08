# Foto kedai

50 referensi foto eksternal dicocokkan dengan nama/cabang pada 3 Desember 2026. Foto tetap dilayani oleh situs sumber, bukan disalin ke Storage. Kredit tidak berarti izin reproduksi telah diberikan; hak tetap pada pemilik. Untuk penggunaan produksi jangka panjang, minta izin pemilik atau ganti lewat unggahan admin dengan foto berizin. Tidak mengambil foto Instagram privat atau melewati pembatasan akses.

Foto historis tidak menjamin kondisi kedai sekarang. Cabang yang belum dapat dicocokkan memakai placeholder bertuliskan foto belum tersedia. Kegagalan jaringan/hotlink juga menampilkan placeholder. Tidak ada biaya Places API, tetapi permintaan foto menghubungi penyedia eksternal.

Registry: src/data/cafe-photos.json. Path external/<slug> menunjuk registry yang dikurasi, bukan URL bebas dari pengguna. Unggahan admin cafes/<uuid> tetap menggunakan Supabase Storage dan menggantikan referensi ini. CSP membatasi host foto. Menghapus referensi tidak menghapus berkas milik sumber.

Pembaruan proyek yang sudah ada: jalankan supabase/data/20261203_catalog_photos.sql lalu supabase/data/20261203_complete_catalog_photos.sql melalui CLI db query atau SQL Editor. Pembaruan dibatasi ID, slug, dan path ilustrasi lama; tidak menimpa foto admin atau mengubah Elo. Seed tetap tidak menimpa record lama.


Cakupan: 50/50 record katalog memiliki referensi foto berbeda. Foto historis tidak menjamin kondisi atau status operasional terkini. Tanggal pemeriksaan adalah tanggal kurasi, bukan tanggal pengambilan foto. Google Maps adalah platform sumber; atribusi fotografer belum terverifikasi untuk referensi tersebut.

Jalankan `npm run photos:check` untuk memeriksa pemuatan gambar melalui browser. Pemeriksaan memerlukan internet dan Chromium Playwright. Kegagalan jaringan dilaporkan, bukan diganti dengan foto kedai lain. Untuk ketahanan jangka panjang, unggah foto milik pemilik kedai/berizin melalui admin; hindari menyalin aset eksternal tanpa izin.

| Kedai | Sumber foto |
| --- | --- |
| Hayati Specialty Coffee | [Otten Coffee · Hayati (2017)](https://ottencoffee.co.id/majalah/menghidupkan-kebahagiaan-di-hayati-specialty-coffee) |
| Klinik Kopi | [Otten Coffee · Klinik Kopi (2017)](https://ottencoffee.co.id/majalah/berobat-ke-klinik-kopi-yogyakarta) |
| Blanco Coffee and Books | [Tribun News · via Dealls](https://dealls.com/pengembangan-karir/coffee-shop-yogyakarta) |
| Simetri Coffee Roaster | [Gudegnet · via Dealls](https://dealls.com/pengembangan-karir/coffee-shop-yogyakarta) |
| Epic Coffee & Epilog Furniture | [Otten Coffee · via Dealls](https://dealls.com/pengembangan-karir/coffee-shop-yogyakarta) |
| Silol Kopi & Eatery | [Portal Yogya · via Dealls](https://dealls.com/pengembangan-karir/coffee-shop-yogyakarta) |
| Lantai Bumi Coffee & Space | [Otten Coffee · via Dealls](https://dealls.com/pengembangan-karir/coffee-shop-yogyakarta) |
| Ekologi Desk & Coffee | [Otten Coffee · via Dealls](https://dealls.com/pengembangan-karir/coffee-shop-yogyakarta) |
| Couvee Seturan | [Couvee · halaman cabang](https://www.couvee.co.id/locations/) |
| Couvee Kaliurang | [Couvee · halaman cabang](https://www.couvee.co.id/locations/) |
| Couvee Ahmad Dahlan | [Couvee · halaman cabang](https://www.couvee.co.id/locations/) |
| BRI x COUVEE | [Couvee · BRI x Couvee](https://www.couvee.co.id/locations/) |
| Space Roastery — Space Coffee Bar | [Google Maps · Space Roastery /  Space Coffee Bar](https://www.google.com/maps/place/Space+Roastery+%7C+Space+Coffee+Bar/@-7.7564422,110.3505793,16z/data=!4m10!1m2!2m1!1sSpace+Roastery+%E2%80%94+Space+Coffee+Bar+Kutu+Patran,+Sinduadi,+Mlati,+Sleman!3m6!1s0x2e7a5959cc25b293:0xc8648dbd9913b92!8m2!3d-7.7564422!4d110.3595915!15sCkhTcGFjZSBSb2FzdGVyeSDigJQgU3BhY2UgQ29mZmVlIEJhciBLdXR1IFBhdHJhbiwgU2luZHVhZGksIE1sYXRpLCBTbGVtYW5aQyJBc3BhY2Ugcm9hc3Rlcnkgc3BhY2UgY29mZmVlIGJhciBrdXR1IHBhdHJhbiBzaW5kdWFkaSBtbGF0aSBzbGVtYW6SAQtjb2ZmZWVfc2hvcJoBJENoZERTVWhOTUc5blMwVkpRMEZuU1VSZmNVczJSWEpSUlJBQuABAPoBBAgAEEE!16s%2Fg%2F11v5s1v8g6?entry=ttu&g_ep=EgoyMDI2MTEzMC4wIKXMDSoASAFQAw%3D%3D) |
| Tadasih | [Google Maps · Tadasih](https://www.google.com/maps/search/?api=1&query=Tadasih%20Jl.%20Langenarjan%20Kidul%20No.%2029%2C%20Panembahan%2C%20Kraton%2C%20Yogyakarta) |
| Toko Kopi TUKU — Kotabaru | [Muhammad Raffi Athallah · via IDN Times](https://jogja.idntimes.com/food/dining-guide/kopi-tuku-buka-di-jogja-ini-lokasi-dan-menu-favoritnya-00-5fz5v-cnrk8f) |
| Tanamera Coffee — Yogyakarta | [Nasirullah Sitam · via Dealls](https://dealls.com/pengembangan-karir/coffee-shop-yogyakarta) |
| Punika Deli | [Royal Ambarrukmo · Punika Deli](https://www.royalambarrukmo.com/a-royal-culinary-experience-awaits/punika-deli/) |
| Tugu Lor | [Akurat Jogja · via Dealls](https://dealls.com/pengembangan-karir/coffee-shop-yogyakarta) |
| Warung Kopi Merapi | [Radar Jogja · via Dealls](https://dealls.com/pengembangan-karir/coffee-shop-yogyakarta) |
| Warung Kopi Klotok | [Magneto Holidays · via Dealls](https://dealls.com/pengembangan-karir/coffee-shop-yogyakarta) |
| Roaster and Bear | [Visiting Jogja · via Dealls](https://dealls.com/pengembangan-karir/coffee-shop-yogyakarta) |
| Legend Coffee | [Journal Telegraf · via Dealls](https://dealls.com/pengembangan-karir/coffee-shop-yogyakarta) |
| Loko Cafe — Malioboro | [Reska · via Dealls](https://dealls.com/pengembangan-karir/coffee-shop-yogyakarta) |
| Kalluna | [Star Jogja FM · via Dealls](https://dealls.com/pengembangan-karir/coffee-shop-yogyakarta) |
| Kebon Ndalem Coffee & Eatery | [GuideKu · via Dealls](https://dealls.com/pengembangan-karir/coffee-shop-yogyakarta) |
| Carney Co | [Katadata · via Dealls](https://dealls.com/pengembangan-karir/coffee-shop-yogyakarta) |
| Tusen Coffee & Bar | [@at.tusen · via IDN Times](https://jogja.idntimes.com/food/dining-guide/tusen-coffee-and-bar-tempat-nongkrong-vintage-di-kotabaru-01-fvjrv-lwlhwm) |
| Chéri Patisserie & Brasserie | [Dyar Ayu · IDN Times](https://jogja.idntimes.com/food/dining-guide/cheri-patisserie-kafe-dekat-tugu-jogja-c1c2-01-5fz5v-lvfzhc) |
| Mosu Coffee — Pogung | [Google Maps · Mosu Coffee /  Pogung](https://www.google.com/maps/search/?api=1&query=Mosu%20Coffee%20%E2%80%94%20Pogung%20Jl.%20Pogung%20Baru%2C%20Sinduadi%2C%20Mlati%2C%20Sleman) |
| Copenhagen | [Jogja Terkini · Copenhagen Jakal](https://www.jogjaterkini.id/2025/12/daftar-menu-dan-harga-copenhagen-jogja-kafe-tropical-modern-di-jalan-kaliurang.html) |
| Nabe Coffee — Demangan | [Google Maps · Nabe Coffee Demangan](https://www.google.com/maps/search/?api=1&query=Nabe%20Coffee%20%E2%80%94%20Demangan%20Ruko%20Sorento%20Demangan%20No.%201%2C%20Jl.%20Demangan%20Baru%2C%20Mrican%2C%20Caturtunggal%2C%20Depok%2C%20Sleman) |
| COSAN Reserve — Harper Malioboro | [Google Maps · COSAN - Reserve](https://www.google.com/maps/search/?api=1&query=COSAN%20Reserve%20%E2%80%94%20Harper%20Malioboro%20Jl.%20P.%20Mangkubumi%20No.%2052%2C%20Gowongan%2C%20Jetis%2C%20Yogyakarta) |
| UD. Djaya Coffee — Jakal | [Jajan Dolan · UD Djaya Jakal](https://www.jajandolan.com/2024/11/ud-djaya-coffee-jakal-lokasi-harga-menu.html) |
| Svarga Flora Coffee & Plants — Hutan Satu | [@temanjalanmamang · via IDN Times](https://jogja.idntimes.com/food/dining-guide/svarga-flora-coffee-kafe-dengan-hutan-mini-di-kota-jogja-c1c2-01-qt91m-05l6zg) |
| Svarga Flora Coffee & Plants — Hutan Dua | [@svargaflora.coffee · via Luru Wisata](https://www.luruwisata.com/2022/11/svarga-flora-coffee-plants-tiyasan.html) |
| Dasawarsa Coffee Roasters | [@sowanteng · via IDN Times](https://jogja.idntimes.com/food/dining-guide/dasawarsa-coffee-roasters-c1c2-01-qt91m-lh104t) |
| Khwa Coffee — Yogyakarta | [@khwa.coffeejogja · via Ambarrukmo](https://ambarrukmo.com/cafe-dekat-ugm/) |
| Maige Coffee Roastery | [Ngopi-Ngopi · Maige Coffee Roastery](https://ngopi-ngopi.com/coffee-shop/maige-coffee-roastery-OjVJso) |
| Noren Coffee & Roastery | [TripZilla · Noren Coffee & Roastery](https://www.tripzilla.id/kafe-malioboro-jogja/26537) |
| Pier Coffee | [Google Maps · Pier Coffee](https://www.google.com/maps/search/?api=1&query=Pier%20Coffee%20Jl.%20Bumijo%20Tengah%20No.%2011%2C%20Yogyakarta) |
| Saka Coffee | [@cafepediajogja · via Jajan Dolan](https://www.jajandolan.com/2023/02/saka-coffee-yogyakarta-menu-dan-lokasi.html) |
| Bura Bura Coffee — Kotabaru | [What's New Indonesia · Bura Bura Kotabaru](https://old.whatsnewindonesia.com/yogyakarta/ultimate-guide/yogyakarta-new-tables-november-2025) |
| Dopio Donuts & Coffee — Taman Siswa | [@dopiodonat · via Liputan6](https://www.liputan6.com/hot/read/6029960/7-rekomendasi-cafe-di-jogja-kota-buat-nugas-rating-tertinggi-di-2025) |
| Omah Kalang Coffee & Space | [@omahkalang_coffee · via Jajan Dolan](https://www.jajandolan.com/2021/11/fasilitas-daya-tarik-harga-menu-lokasi.html) |
| Cafe Brick | [@cafebrickjogja · via IDN Times](https://www.idntimes.com/food/dining-guide/cafe-brick-c1c2-01-1hkcy-jktfvv) |
| Kafe 80’s Bocor Alus | [@kafe80bocoralus · via Yoursay/Suara](https://yoursay.suara.com/ulasan/2021/07/20/170233/kafe-80s-bocor-alus-penuh-ornamen-antik-bikin-nostalgia) |
| Filosofi Kopi — Jogja | [@filosofikopi · via IDN Times](https://jogja.idntimes.com/food/dining-guide/filosofi-kopi-jogja-sajian-kopi-modern-dengan-nuansa-tradisional-c1c2-01-5fz5v-j0zq9r) |
| Filosofi Kopi — Jogja National Museum | [Dyar Ayu · IDN Times (2022)](https://jogja.idntimes.com/food/dining-guide/11-kuliner-enak-di-jnm-bloc-dari-kopi-sampai-western-food-01-5fz5v-hvxyl8) |
| NOX Coffee Boutique | [MAEPlace · Nox Coffee Boutique](https://maeplace.com/2024/05/01/nox-coffee-boutique-jogja/) |
| Dongeng Kopi | [Google Maps · Dongeng Kopi & Roastery](https://www.google.com/maps/place/Dongeng+Kopi+%26+Roastery/@-7.7430064,110.4595787,17z/data=!4m10!1m2!2m1!1sDongeng+Kopi+Jl.+Dalangan,+Kalimati,+Tirtomartani,+Kalasan,+Sleman!3m6!1s0x51aab4b084abcdd:0x7b51e704ab8cc334!8m2!3d-7.7430064!4d110.4640848!15sCkJEb25nZW5nIEtvcGkgSmwuIERhbGFuZ2FuLCBLYWxpbWF0aSwgVGlydG9tYXJ0YW5pLCBLYWxhc2FuLCBTbGVtYW5aPyI9ZG9uZ2VuZyBrb3BpIGpsIGRhbGFuZ2FuIGthbGltYXRpIHRpcnRvbWFydGFuaSBrYWxhc2FuIHNsZW1hbpIBC2NvZmZlZV9zaG9wmgFEQ2k5RFFVbFJRVU52WkVOb2RIbGpSamx2VDJzNWRHRnJSbmRNVlVac1dEQnNXRmd5U2s1VVdHUkhZVmRXV1ZGV1JSQULgAQD6AQQIGRBE!16s%2Fg%2F11b7gnw144?entry=ttu&g_ep=EgoyMDI2MTEzMC4wIKXMDSoASAFQAw%3D%3D) |
