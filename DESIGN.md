# DESIGN.md — Ruang Otomasi

Spesifikasi desain untuk portal katalog dan distribusi aplikasi desktop **Ruang Otomasi** (*Otomasi BRS*, *Otomasi KCDA*, dan *Otomasi Podes*).

## 1. Mode, Register & Arah Visual
- **Surface Mode / Register:** **Persuade / R2 Composed** pada Beranda & Katalog, beralih ke **Read / Editorial** pada halaman Detail Aplikasi dan Tentang.
- **Dunia Visual:** Portal distribusi software studio modern yang menyatu 1:1 dengan ekosistem Tactile Studio ketiga aplikasi desktopnya — kanvas kertas hangat di mode terang, obsidian terkalibrasi di mode gelap, satu aksen terakota *matte*, dan ketiga ikon vektor resmi (*Bintang Empat Sudut*, *Buku Terbuka*, *Tajuk Desa*) sebagai jangkar identitas.
- **Momen Fokus (Aturan Chanel):** Hero asimetris (`54% : 46%`) yang memasangkan judul ringkas + satu CTA utama dengan **Panggung Keluarga Aplikasi** berisi tiga ubin ikon resmi berstatus versi langsung dari GitHub Releases. Tidak ada dekorasi partikel, gradient latar ramai, atau kartu berbingkai ganda.
- **Batas Identitas:** Bebas 100% dari nama, logo, atau branding instansi maupun wilayah tertentu.

## 2. Voice Card (Aturan Salinan Bahasa Indonesia)
- **Karakter:** Jelas, *bukan kaku* · Tenang, *bukan kosong* · Resmi, *bukan birokratis*.
- **Bukan kita:** Bukan situs pemerintah/instansi, bukan halaman marketing penuh jargon AI, bukan daftar tautan GitHub mentah.
- **Kaidah Mikro-Teks:**
  - *Sentence case* di seluruh antarmuka (nol label `ALL-CAPS` berjarak lebar, nol *eyebrow/kicker* di atas judul, nol tanda seru `!`, nol titik di akhir tombol/label pendek).
  - Tombol menggunakan pola **kata kerja + objek** (`Lihat aplikasi`, `Unduh installer`, `Buka GitHub Releases`, `Coba muat ulang`).
  - Lulus uji *Potong 30%*: tanpa kata hiperbola (*revolusioner*, *seamless*, *powerful*), tanpa rantai titik-tengah `A · B · C` berlebihan, dan memakai elipsis tipografis asli `…` (`U+2026`).
  - Semua pesan galat menjelaskan apa yang terjadi + aksi pemulihan langsung (tautan fallback GitHub Releases + tombol muat ulang).

## 3. Tipografi
- **Keluarga Utama:** `DM Sans` (variable `.woff2` self-hosted, bobot `400`, `500`, `600`; `font-synthesis: none`; `font-variant-numeric: tabular-nums` pada versi, tanggal, ukuran berkas, dan indeks).
- **Keluarga Pendamping:** `IBM Plex Mono` hanya untuk tag versi (`v2026.12.11`), nama berkas installer (`Setup-Otomasi-BRS-2026.12.11.exe`), dan nilai teknis sejenis.
- **Kompensasi Optik Gelap:** Pada mode gelap, bobot isi variabel diturunkan ke `370` untuk mencegah *blooming*. Dilarang mengubah `font-weight` saat hover/aktif.
- **Keterbacaan:** `text-wrap: balance` pada judul, `text-wrap: pretty` pada paragraf (`45–68ch`).

## 4. Sistem Token 3 Lapisan & Polaritas (WCAG 2.2 AA + APCA)
- **Mode Terang (bawaan, mengikuti preferensi sistem lewat skrip sinkron 4 baris anti-FOUC):**
  - `--kanvas: #EFEFED` · `--permukaan: #FFFFFF` · `--permukaan-halus: #F5F5F1` · `--kontrol: #E9E9E4`
  - `--tinta: #181816` (`16.7:1`) · `--sekunder: #52504B` (`7.6:1`) · `--redup: #696760` (`5.3:1`)
  - `--aksen: #C24610` (`5.03:1` di atas teks `#FFFFFF`) · `--aksen-cerah: #D9551A` · `--aksen-tinta: #B03E0D` · `--aksen-lembut: rgba(217, 85, 26, 0.10)`
- **Mode Gelap (dikalibrasi terpisah, tanpa bayangan jatuh pada kartu):**
  - `--kanvas: #121210` · `--permukaan: #1C1C19` · `--permukaan-halus: #242420` · `--kontrol: #2E2E2A`
  - `--tinta: #F2F1EC` (`14.4:1`) · `--sekunder: #B4B2AA` (`8.0:1`) · `--redup: #96948C` (`5.8:1`)
  - `--aksen: #EC6B2F` (`5.79:1` di atas `--tinta-di-aksen: #161614`) · `--aksen-tinta: #F68D58` · `--aksen-lembut: rgba(236, 107, 47, 0.15)`
- **Kedalaman & Radius Konsentris:** Maksimal 2 tingkat permukaan (`kanvas → permukaan`), nol kartu berbingkai di dalam kartu. `innerRadius = max(2px, outerRadius - padding)` (`20px → 12px`, `16px → 10px`).

## 5. Ikon, Gerak & Status Non-Default
- **Ikon UI:** Set ikon vektor solid monokrom (`currentColor`, grid `24×24`, potongan ruang negatif `>=1.8px`), nol emoji atau entitas HTML mentah, `aria-hidden="true"` bila berdampingan dengan teks.
- **Rekayasa Gerak:** `--ease-out: cubic-bezier(0.23, 1, 0.32, 1)`, durasi `120–220ms`, hanya `transform`/`opacity`/warna (nol `transition: all`, nol `scale` pada hover kartu, nol `translateX` pada navigasi). Hover dikurung di `@media (hover: hover) and (pointer: fine)` dan penuh dukungan `prefers-reduced-motion: reduce`.
- **Anti Layout Shift & Status:** `overflow-x: clip`, `scrollbar-gutter: stable`, slot versi & tombol unduhan memiliki tinggi/lebar stabil saat berpindah antar status `loading`, `ready`, `multi-asset`, `empty-release`, dan `error` (dengan fallback langsung ke halaman GitHub Releases, tanpa data palsu).
