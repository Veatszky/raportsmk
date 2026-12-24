# E-Raport SMK v1.17.2 di Vercel (Next.js)

Isi folder `public/` sama persis dengan folder `frontend/` versi GitHub Pages.
Next.js hanya menyajikannya: saat alamat `/` dibuka, yang tampil adalah `public/index.html`.
Backend tetap Google Apps Script yang sama. URL `/exec` tidak berubah.

## Isi paket
- `public/`: aplikasi E-Raport (HTML, CSS, JS, font, ikon, service worker)
- `app/layout.js`, `app/page.js`: kerangka minimal Next.js (wajib ada, tidak tampil)
- `next.config.mjs`: arahkan `/` ke `index.html` dan atur cache supaya versi baru langsung terpakai
- `scripts/tulis-config.js`: mengisi URL backend otomatis dari Environment Variable (opsional)
- `package.json` dan `package-lock.json`: Next.js 16.5.3, React 19.3.1, Node 20.9 atau lebih baru

## Langkah 1. Isi URL backend (pilih salah satu)
**A. Lewat Vercel (disarankan).** Di langkah 3 nanti, tambahkan Environment Variable:
- Key: `GAS_API_URL`
- Value: URL Web App Apps Script Anda, yang berakhiran `/exec`

**B. Manual.** Buka `public/js/config.js`, ganti `TEMPEL_URL_EXEC_DI_SINI` dengan URL `/exec` Anda
(sama dengan isi `config.js` di repo GitHub Pages yang sudah jalan).

Bila keduanya diisi, nilai dari Vercel yang dipakai.

## Langkah 2. Unggah ke GitHub
Buat repo baru, misalnya `eraport-vercel`, lalu unggah **isi** folder ini
(file `package.json` harus ada di halaman utama repo, bukan di dalam subfolder):
```
git init
git add .
git commit -m "E-Raport SMK v1.17.2 (Next.js)"
git branch -M main
git remote add origin https://github.com/USERNAME/eraport-vercel.git
git push -u origin main
```
Jangan ikut mengunggah folder `node_modules` dan `.next` (sudah dikecualikan oleh `.gitignore`).

## Langkah 3. Deploy di Vercel
1. Masuk ke vercel.com, klik **Add New... > Project**, lalu pilih repo `eraport-vercel` dan klik **Import**.
2. Framework Preset: **Next.js** (biasanya terdeteksi otomatis). Root Directory: `./`.
   Build Command dan Output Directory biarkan bawaan.
3. Buka **Environment Variables**, lalu isi `GAS_API_URL` bila memakai cara 1A.
4. Klik **Deploy**. Setelah selesai, buka alamat `https://nama-proyek.vercel.app`.
5. Uji tanpa backend: `https://nama-proyek.vercel.app/?demo=1`.

## Langkah 4. Bila memakai login Google
Buka Google Cloud Console > APIs & Services > Credentials, lalu pilih OAuth Client ID yang dipakai.
Di **Authorized JavaScript origins**, tambahkan `https://nama-proyek.vercel.app`
(dan domain sendiri bila ada), lalu simpan. Perubahan ini butuh beberapa menit untuk berlaku.
Login dengan username dan password tidak butuh langkah ini.

## Memperbarui ke versi berikutnya
1. Ganti isi folder `public/` dengan isi folder `frontend/` dari zip versi baru.
   Bila memakai cara 1B, salin kembali URL Anda ke `public/js/config.js`.
2. Commit dan push. Vercel otomatis membangun ulang.
3. Backend tetap diperbarui di Apps Script seperti biasa (Deploy > Kelola deployment > ikon pensil > Versi baru).

## Bila ada kendala
- **Build gagal dengan pesan "GAS_API_URL tidak valid"**: URL harus berbentuk
  `https://script.google.com/macros/s/XXXX/exec` (atau `.../a/macros/domain/s/XXXX/exec` untuk akun Google Workspace).
  Jangan pakai URL yang berakhiran `/dev`.
- **Build gagal karena versi Node**: di Vercel buka Settings > Build and Deployment > Node.js Version, lalu pilih 20.x atau lebih baru.
- **Vercel menolak deploy karena versi Next.js rentan**: jalankan `npm install next@latest`, lalu commit `package.json` dan `package-lock.json`.
- **Halaman 404**: pastikan `package.json` berada di halaman utama repo, atau atur Root Directory ke folder yang berisi `package.json`.
- **Muncul mode demo padahal URL sudah diisi**: buka `https://nama-proyek.vercel.app/js/config.js`, lalu cek apakah URL-nya sudah benar.
  Bila memakai cara 1A dan baru mengisi variabelnya, klik **Redeploy** di Vercel karena variabel hanya terbaca saat build.
- **Tampilan masih versi lama**: tutup tab, lalu buka kembali. Service worker akan mengganti cache lama.

## Coba di komputer sendiri (opsional)
```
npm install
npm run dev        # buka http://localhost:3000/?demo=1
npm run build      # harus selesai tanpa error sebelum push
```
