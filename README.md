# Sistem Pengacara Majlis HKM 2026

Skrip pengacara untuk **Majlis Anugerah Kecemerlangan & Graduasi Tahun 2026**, KAFA Integrasi As-Syariff.

Fail yang dibawa ke majlis: **`Skrip-Pengacara.html`** — satu fail, boleh dibuka terus tanpa internet (font sistem digunakan jika Google Fonts tiada).

## Guna cepat

1. Buka `Skrip-Pengacara.html` dengan Chrome, Edge atau Firefox.
2. Pilih item di sebelah kiri, atau guna anak panah kiri/kanan.
3. Tekan `/` untuk cari item atau nama.
4. Suntingan, tanda selesai dan saiz teks disimpan dalam pelayar (localStorage).

## Mod paparan

Dua mod tambahan ada dalam kotak alat:

- **Full Skrip** — memaparkan semua item berturut-turut tanpa butang **Sebelumnya/Seterusnya**. Klik item di senarai sisi untuk terus melompat ke bahagian itu. Alat suntingan dimatikan sementara supaya skrip tidak berubah tanpa sengaja.
- **Clean Mode** — paparan fokus untuk pengacara majlis: tajuk atas, senarai sisi, dan pengaki disembunyikan, manakala skrip menggunakan lebar penuh halaman. Sesuai untuk iPad Pro landskap. Tekan `Esc` untuk keluar.

Butang hamburger (tiga garisan) di kanan bawah membuka atau menyembunyikan kotak alat ini pada bila-bila masa. Butang bulat di atasnya pula menyembunyikan senarai item. Kedua-dua pilihan disimpan dalam pelayar.

Butang terapung di kiri bawah memulakan atau menghentikan **Auto-skrol** tanpa perlu membuka kotak alat, termasuk dalam Clean Mode.

Laju auto-skrol ditetapkan dalam **piksel sesaat (px/s)**, bukan slider tanpa unit. Nilai lalai ialah **36 px/s**; nota di sebelahnya menunjukkan anggaran masa untuk satu skrin, contohnya `≈ 28 s / skrin`. Laju ini disimpan dalam pelayar. Jika butang ditekan ketika sudah di penghujung halaman, skrol bermula semula dari atas. Skrol berhenti sendiri apabila sampai ke penghujung.

## Pratonton pautan WhatsApp / Telegram

Apabila pautan GitHub Pages dikongsi, kad pratonton menggunakan **`aset/og-qr-2026.png`** — kad 1200×630 dengan kepala surat sekolah, tajuk majlis dan kod QR rasmi yang membuka laman yang sama. Meta `og:` dan `twitter:` dalam `index.html` menyediakan tajuk, keterangan dan imej tersebut.

WhatsApp dan Telegram menyimpan cache pratonton lama. Jika kad lama masih muncul selepas pautan dikemas kini, kongsi pautan dengan parameter baharu seperti `?v=2`, atau gunakan **@WebpageBot** dalam Telegram untuk menyegarkan cache. Jika nama repo atau domain bertukar, kemas kini tiga URL mutlak dalam meta `og:url`, `og:image` dan `twitter:image`.

## Muat turun / eksport

Pilih format pada menu lungsur **Muat turun**:

| Format | Keterangan |
|---|---|
| **Word (.docx)** | Semua item lengkap, A4, nombor halaman `Halaman X daripada Y`, sedia untuk disunting dalam Microsoft Word. |
| **PDF (.pdf)** | Memuat turun fail PDF A4 43 halaman dengan nombor halaman secara terus. Tiada dialog cetak atau carian printer dibuka. |
| **Teks (.txt)** | Teks penuh semua item, mudah dibaca atau dihantar melalui WhatsApp. |
| **Markdown (.md)** | Sesuai untuk Notion, Obsidian, GitHub atau penyunting Markdown lain. |

Tiada butang **Cetak** lagi. Semua eksport ialah muat turun fail.

PDF dijana semasa proses bina daripada `data/skrip.json`; ia tidak termasuk suntingan yang dibuat kemudian melalui butang **Sunting**. Untuk versi yang mengambil kira suntingan, pilih **Word (.docx)**. Eksport DOCX, TXT dan Markdown sentiasa menggunakan kandungan semasa.

## Masa dan senarai item

Di bawah jam, tiga kiraan dipaparkan secara langsung:

- **Majlis bermula dalam** — baki masa sebelum majlis bermula.
- **Majlis tamat dalam** — baki masa sebelum majlis tamat.
- **Telah berlangsung** — tempoh majlis telah berjalan (berhenti pada waktu tamat).

Waktu mula dan tamat diambil daripada `meta.masaMula` dan `meta.masaTamat` dalam `data/skrip.json`. Jika tiada, sistem menggunakan masa item pertama dan terakhir.

Butang bulat di kanan bawah menyembunyikan atau membuka senarai item. Pilihan ini disimpan dalam pelayar. Tekan `/` untuk membuka semula senarai dan terus mencari.

## Struktur projek

```
index.html              halaman modular untuk pembangunan
Skrip-Pengacara.html    fail tunggal untuk majlis
QR_Skrip_Pengacara_Majlis_HKM_2026.png  poster QR rasmi (sumber kad pratonton)
QR_Skrip_Pengacara_Majlis_HKM_2026.pdf  versi cetak poster QR
css/
  tokens.css            warna, saiz dan jarak
  base.css              asas dokumen dan susun atur
  komponen.css          kad, alat, senarai dan blok skrip
  cetak.css             gaya cetak A4 untuk Ctrl+P dan PDF
js/
  app.js                pintu masuk: navigasi, carian, keadaan
  store.js              localStorage dan keadaan aplikasi
  render.js             penjana HTML senarai dan bacaan
  alat.js               zum, auto-skrol, jam, suis
  edit.js               sunting, simpan dan set semula
  eksport.js            DOCX, PDF, TXT dan Markdown
data/
  skrip.json            sumber skrip yang boleh disunting
  skrip.js              dijana daripada skrip.json
  skrip-pengacara-2026.pdf  PDF A4 siap sedia
  pdf.js                PDF yang dibenamkan untuk fail tunggal
aset/                   logo, favicon dan kad pratonton og-qr-2026.png
bina-data.mjs           jana data/skrip.js
bina-pdf.mjs            jana PDF A4 dan data/pdf.js
bina-satu-fail.mjs      gabungkan semuanya menjadi Skrip-Pengacara.html
serve.mjs               pelayan ujian tempatan sahaja
start.bat               buka pelayan + pelayar
bina.bat                bina data + PDF + fail tunggal
```

## Sunting skrip

Sunting **`data/skrip.json`**, kemudian jalankan:

```bat
bina.bat
```

atau:

```bat
node bina-data.mjs
node bina-pdf.mjs
node bina-satu-fail.mjs
```

`bina-pdf.mjs` memerlukan Chrome atau Edge. Jika laluan pelayar bukan di lokasi biasa, tetapkan `CHROME_PATH`.

Jangan sunting `data/skrip.js`, `data/pdf.js` atau `Skrip-Pengacara.html` secara terus — semuanya dijana semula.

Untuk ujian modular:

```bat
start.bat
```

Kemudian buka `http://localhost:5173`. Pelayan ini tidak diperlukan untuk fail majlis.

## Soal “Masa”

Ciri **Masa** (jam langsung, status “Sekarang”, “Selesai” dan bar kemajuan) ialah JavaScript sebelah pelayar. Ia sudah berfungsi dalam `Skrip-Pengacara.html` dan **tidak memerlukan versi modular**. Bina semula fail tunggal hanya selepas mengubah `data/skrip.json` atau fail dalam `css/`/`js/`.

## GitHub

Alat push sehenti ada dalam folder `git push one touch`:

1. Salin `.env.example` kepada `.env`.
2. Isi `GITHUB_TOKEN`, `GITHUB_USER`, `GITHUB_REPO` (URL penuh repo juga diterima).
3. Jalankan `push.bat` atau `node push.js "mesej commit"`.

`.env` diabaikan oleh Git dan tidak dimasukkan ke dalam zip. Jangan kongsi token; tukar token selepas digunakan jika ia pernah terdedah.
