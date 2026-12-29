# Ruang Otomasi

Portal katalog dan distribusi aplikasi desktop automasi (**Otomasi BRS**, **Otomasi KCDA**, dan **Otomasi Podes**) yang dibangun dengan Astro dan siap di-deploy gratis di **Netlify**.

## Menjalankan Secara Lokal

```bash
npm install
npm run dev
```

Bangun versi produksi dan jalankan pengujian otomatis:

```bash
npm run build
npm test
npm run preview
```

## Memperbarui Sumber Repositori GitHub

Seluruh tautan repositori terpusat di [`src/data/repositories.json`](src/data/repositories.json). Cukup ubah nilai `repoUrl` untuk mengganti sumber rilis aplikasi — konfigurasi halaman statis dan Netlify Function `/api/releases` akan ikut diperbarui secara otomatis.

## Menambah Screenshot Aplikasi

1. Simpan gambar screenshot di folder `public/screenshots/<slug-aplikasi>/`.
2. Tambahkan entri `{ src, alt, caption }` ke properti `screenshots` pada aplikasi terkait di [`src/data/apps.ts`](src/data/apps.ts).
3. Bagian galeri **Tampilan aplikasi** akan muncul otomatis di halaman detail aplikasi tersebut (tersembunyi bila daftar kosong agar tidak ada placeholder kosong).

## Menambah Aplikasi Baru

1. Tambahkan entri repositori baru di [`src/data/repositories.json`](src/data/repositories.json).
2. Letakkan ikon vektor mode terang dan gelap di `public/icons/`.
3. Tambahkan satu objek aplikasi baru di array `APPS` pada [`src/data/apps.ts`](src/data/apps.ts). Halaman detail `/aplikasi/<slug>/`, kartu katalog, etalase beranda, tautan footer, dan proxy rilis akan terbentuk otomatis.

## Deploy ke Netlify Free

Proyek sudah dilengkapi [`netlify.toml`](netlify.toml) (`command = "npm run build"`, `publish = "dist"`, `functions = "netlify/functions"`). Hubungkan repositori ini ke Netlify, lalu jalankan deploy tanpa pengaturan tambahan.

> **Opsional (tidak wajib):** Apabila trafik sangat tinggi dan ingin menaikkan batas permintaan GitHub API dari sisi server Netlify Function, Anda dapat menambahkan environment variable `GITHUB_TOKEN` (fine-grained read-only public token) di dashboard Netlify — token tidak pernah terekspos ke browser.
