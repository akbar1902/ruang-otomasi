import repositories from './repositories.json';
import { parseRepoSlug } from '../lib/github-releases.mjs';

export interface AppFeature {
  title: string;
  description: string;
}

export interface AppStep {
  title: string;
  description: string;
}

export interface AppScreenshot {
  src: string;
  alt: string;
  caption: string;
}

export interface AppSystemRequirement {
  label: string;
  value: string;
}

export interface AppCatalogItem {
  index: string;
  slug: keyof typeof repositories;
  name: string;
  shortName: string;
  category: string;
  tagline: string;
  summary: string;
  overview: string;
  highlights: string[];
  outputs: string[];
  benefits: string[];
  features: AppFeature[];
  steps: AppStep[];
  requirements: AppSystemRequirement[];
  screenshots: AppScreenshot[];
  icons: {
    light: string;
    dark: string;
    alt: string;
  };
  motif: 'brs' | 'kcda' | 'podes';
  repoUrl: string;
  repoFullName: string;
  releasesPageUrl: string;
  latestReleasePageUrl: string;
  apiReleasesUrl: string;
}

function withRepoMeta<T extends Omit<AppCatalogItem, 'repoUrl' | 'repoFullName' | 'releasesPageUrl' | 'latestReleasePageUrl' | 'apiReleasesUrl'>>(
  app: T
): AppCatalogItem {
  const repoConfig = repositories[app.slug];
  const parsed = parseRepoSlug(repoConfig.repoUrl);
  return {
    ...app,
    repoUrl: parsed.repoUrl,
    repoFullName: parsed.fullName,
    releasesPageUrl: parsed.releasesPageUrl,
    latestReleasePageUrl: parsed.latestReleasePageUrl,
    apiReleasesUrl: parsed.apiReleasesUrl
  };
}

export const APPS: AppCatalogItem[] = [
  withRepoMeta({
    index: '01',
    slug: 'otomasi-brs',
    name: 'Otomasi BRS',
    shortName: 'BRS',
    category: 'Rilis berkala',
    tagline: 'Penyusunan paket rilis bulanan dari satu berkas Excel',
    summary:
      'Mengolah berkas Excel bahan rilis menjadi publikasi PDF siap edar, infografis, bahan tayang presentasi, dan paket InDesign dalam satu alur kerja.',
    overview:
      'Otomasi BRS menyederhanakan proses penyusunan publikasi rilis berkala tanpa perlu menyunting dokumen satu per satu secara manual. Cukup unggah berkas Excel bahan rilis, periksa pratinjau langsung di layar, lalu hasilkan publikasi PDF, paket InDesign, infografis, teks narasi, dan bahan tayang presentasi sekaligus.',
    highlights: [
      'Menyusun publikasi PDF 12 halaman dan narasi secara otomatis dari berkas Excel',
      'Menghasilkan infografis (JPG dan PDF vektor) serta bahan tayang PPTX',
      'Menyesuaikan teks, warna tema, dan desain sampul dengan pratinjau langsung'
    ],
    outputs: ['PDF 12 hal.', 'Infografis', 'PPTX', 'IDML'],
    benefits: [
      'Memangkas waktu penyusunan naskah, tabel, grafik, dan tata letak setiap periode rilis.',
      'Menjaga konsistensi format publikasi tanpa harus menggunakan Adobe InDesign.',
      'Menyimpan draf isian secara otomatis sehingga pekerjaan dapat dilanjutkan kapan saja.'
    ],
    features: [
      {
        title: 'Publikasi PDF dan paket InDesign',
        description:
          'Menghasilkan berkas PDF 12 halaman yang langsung siap dibagikan beserta paket .idml dan folder tautan gambar bila perlu sentuhan lanjutan di InDesign.'
      },
      {
        title: 'Infografis dan bahan tayang PPTX',
        description:
          'Membuat infografis resolusi cetak dalam format JPG dan PDF vektor, serta memperbarui slide presentasi PowerPoint lengkap dengan data grafik di dalamnya.'
      },
      {
        title: 'Pratinjau dan penyuntingan langsung',
        description:
          'Seluruh paragraf narasi dapat diubah langsung di aplikasi dengan pratinjau halaman yang ikut diperbarui otomatis, termasuk dukungan kode QR tautan rilis.'
      },
      {
        title: 'Pengaturan sampul dan warna tema',
        description:
          'Mendukung penggantian desain sampul depan maupun belakang, penyesuaian warna aksen template, serta pembaruan template awal tahun.'
      },
      {
        title: 'Pembaruan otomatis di aplikasi',
        description:
          'Aplikasi memeriksa versi terbaru saat dibuka dan menawarkan pemasangan pembaruan langsung tanpa menghapus berkas hasil sebelumnya.'
      }
    ],
    steps: [
      {
        title: 'Unggah berkas bahan rilis',
        description: 'Pilih atau seret berkas Excel (.xls atau .xlsx) bahan rilis ke dalam jendela aplikasi.'
      },
      {
        title: 'Periksa isian dan pratinjau',
        description: 'Sesuaikan nomor rilis, tanggal, narasi, atau desain sampul sambil memantau pratinjau publikasi dan infografis di sisi kanan.'
      },
      {
        title: 'Buat dan simpan hasil',
        description: 'Klik Buat rilis untuk menghasilkan publikasi PDF, paket IDML, infografis, teks narasi, dan arsip ZIP di folder Documents.'
      }
    ],
    requirements: [
      { label: 'Sistem operasi', value: 'Windows 10 atau Windows 11 (64-bit)' },
      { label: 'Pemasangan', value: 'Tanpa hak Administrator, tanpa perlu memasang Python atau Adobe InDesign' },
      { label: 'Koneksi internet', value: 'Bekerja luring di komputer lokal; internet hanya untuk mengecek pembaruan' },
      { label: 'Perangkat lunak opsional', value: 'Microsoft PowerPoint untuk pratinjau slide PPT; Adobe InDesign jika ingin ekspor ulang lewat InDesign' }
    ],
    screenshots: [],
    icons: {
      light: '/icons/brs-light.svg',
      dark: '/icons/brs-dark.svg',
      alt: 'Ikon aplikasi Otomasi BRS berbentuk bintang empat sudut membulat'
    },
    motif: 'brs'
  }),
  withRepoMeta({
    index: '02',
    slug: 'otomasi-kcda',
    name: 'Otomasi KCDA',
    shortName: 'KCDA',
    category: 'Publikasi wilayah',
    tagline: 'Penyusunan seri buku Kecamatan Dalam Angka tanpa InDesign',
    summary:
      'Menyusun seri buku publikasi Kecamatan Dalam Angka dari buku edisi tahun sebelumnya dan data terbaru secara langsung ke PDF tanpa InDesign.',
    overview:
      'Otomasi KCDA membantu menyusun publikasi tahunan Kecamatan Dalam Angka dengan memanfaatkan tata letak buku edisi sebelumnya sebagai acuan. Anda cukup mengisi data terbaru per sumber, mengganti bagian desain yang berubah tiap tahun, lalu menyusun buku PDF siap terbit untuk satu maupun seluruh kecamatan sekaligus.',
    highlights: [
      'Mengisi angka per sumber data lewat template Excel atau langsung di tabel aplikasi',
      'Memperbarui otomatis angka tabel, tahun edisi, 14 grafik per buku, dan narasi ulasan',
      'Menyusun banyak buku sekaligus dengan tata letak seragam mengikuti edisi sebelumnya'
    ],
    outputs: ['Buku PDF A5', '14 Grafik', 'Seri Multi-Buku'],
    benefits: [
      'Mengurangi risiko salah salin angka berkat perhitungan jumlah, persentase, dan kepadatan secara otomatis.',
      'Mempercepat pembaruan banyak buku wilayah secara bersamaan dari satu jendela kerja.',
      'Menandai perubahan data mencolok dan paragraf ulasan yang perlu diperiksa sebelum dicetak.'
    ],
    features: [
      {
        title: 'Pengisian data fleksibel per sumber',
        description:
          'Isi angka memakai template Excel yang diunduh per sumber data atau ketik langsung di tabel aplikasi, termasuk tempel blok Ctrl+V dari Excel dan simpan otomatis.'
      },
      {
        title: 'Pembaruan grafik dan ulasan otomatis',
        description:
          'Menggambar ulang 14 grafik per buku mengikuti warna tema aktif serta mengganti angka di teks ulasan secara otomatis dengan penanda untuk kalimat yang perlu ditinjau.'
      },
      {
        title: 'Pengaturan desain edisi tahunan',
        description:
          'Mengganti sampul depan, sampul belakang, pembatas bab A5, kata pengantar, tim penyusun, nomor katalog, dan keluarga warna tema lengkap dengan pratinjau langsung.'
      },
      {
        title: 'Penyusunan PDF satu atau semua wilayah',
        description:
          'Memperbarui seluruh angka tabel, menggeser tahun deret secara otomatis, dan menyusun satu buku maupun seluruh seri kecamatan ke folder Documents.'
      },
      {
        title: 'Pembaruan otomatis di aplikasi',
        description:
          'Mendeteksi rilis versi terbaru dari GitHub Releases saat aplikasi dibuka sehingga pembaruan dapat dipasang tanpa mencari installer secara manual.'
      }
    ],
    steps: [
      {
        title: 'Isi angka terbaru per sumber',
        description: 'Gunakan template Excel untuk setiap sumber data atau ketik langsung di tabel aplikasi; kolom jumlah dan persentase terhitung otomatis.'
      },
      {
        title: 'Sesuaikan desain dan ulasan',
        description: 'Unggah sampul atau pembatas bab edisi baru, perbarui kata pengantar, tim penyusun, warna tema, lalu periksa ulasan dan grafik.'
      },
      {
        title: 'Susun buku PDF siap terbit',
        description: 'Tinjau daftar pemeriksaan kesiapan lalu susun satu buku wilayah atau seluruh seri sekaligus.'
      }
    ],
    requirements: [
      { label: 'Sistem operasi', value: 'Windows 10 atau Windows 11 (64-bit)' },
      { label: 'Pemasangan', value: 'Tanpa hak Administrator, tanpa perlu memasang Python atau Adobe InDesign' },
      { label: 'Koneksi internet', value: 'Bekerja luring di komputer lokal; internet hanya untuk pembaruan aplikasi atau sinkronisasi paket data' }
    ],
    screenshots: [],
    icons: {
      light: '/icons/kcda-light.svg',
      dark: '/icons/kcda-dark.svg',
      alt: 'Ikon aplikasi Otomasi KCDA berbentuk buku terbuka'
    },
    motif: 'kcda'
  }),
  withRepoMeta({
    index: '03',
    slug: 'otomasi-podes',
    name: 'Otomasi Podes',
    shortName: 'Podes',
    category: 'Potensi desa',
    tagline: 'Pengolahan data dan penyusunan buku Potensi Desa format B5',
    summary:
      'Mengolah data mentah maupun hasil olahan menjadi publikasi buku Potensi Desa ukuran B5 dalam format PDF siap cetak dan paket InDesign sekaligus.',
    overview:
      'Otomasi Podes menggabungkan pengolahan data Potensi Desa, penyuntingan naskah dwibahasa, pengaturan desain halaman, dan penyusunan buku B5 ke dalam satu aplikasi desktop lokal. Berkas data mentah diproses sementara di komputer pengguna dan segera dibersihkan agar kerahasiaan data tetap terjaga.',
    highlights: [
      'Membaca data mikro mentah (Excel/DBF) atau hasil olahan SPSS menjadi 62 tabel utama',
      'Menyusun ringkasan eksekutif dwibahasa dan angka infografis Bab 1–11 siap salin',
      'Menghasilkan buku PDF B5 siap cetak sekaligus paket IDML tanpa perlu InDesign'
    ],
    outputs: ['Buku PDF B5', '62 Tabel', 'Paket IDML'],
    benefits: [
      'Menyusun 62 tabel utama, lampiran, dan angka infografis langsung dari berkas mentah tanpa proses manual berulang.',
      'Menyediakan mode latihan dengan data contoh agar pengguna baru bisa mencoba seluruh fitur dengan aman.',
      'Menampilkan pratinjau halaman berhadapan langsung di aplikasi sebelum buku dicetak atau dibagikan.'
    ],
    features: [
      {
        title: 'Dua jalur masukan data',
        description:
          'Menerima data mikro mentah (Excel maupun pasangan berkas DBF) sekaligus Excel hasil olahan SPSS, lengkap dengan ekspor ulang Excel 62 tabel rapi.'
      },
      {
        title: 'Angka infografis siap salin',
        description:
          'Menghitung otomatis seluruh angka infografis Bab 1–11 dengan tombol salin per bab untuk ditempel ke aplikasi desain grafis.'
      },
      {
        title: 'Desain B5 dan naskah dwibahasa',
        description:
          'Mendukung unggahan 15 slot sampul dan pembatas bab B5, penyisipan PDF kuesioner, 8 preset warna tema, serta penyuntingan ringkasan eksekutif Bahasa Indonesia dan Inggris.'
      },
      {
        title: 'Keluaran ganda PDF B5 dan IDML',
        description:
          'Menyusun buku PDF B5 siap cetak langsung tanpa InDesign, paket .idml lengkap dengan folder tautan, atau ekspor ulang lewat Adobe InDesign bila terpasang.'
      },
      {
        title: 'Mode latihan dan struktur fleksibel',
        description:
          'Dilengkapi mode latihan ber-watermark contoh untuk simulasi serta konfigurasi tabel terpisah agar mudah diperbarui pada edisi mendatang.'
      }
    ],
    steps: [
      {
        title: 'Unggah dan periksa data',
        description: 'Seret berkas data mentah (Excel atau DBF) maupun hasil olahan SPSS ke menu Data; tinjau angka tabel dan salin angka infografis bila perlu.'
      },
      {
        title: 'Atur desain dan naskah',
        description: 'Ganti sampul atau pembatas bab edisi baru, pilih warna tema, sisipkan kuesioner, lalu tinjau ringkasan eksekutif dan kata pengantar.'
      },
      {
        title: 'Susun buku PDF atau IDML',
        description: 'Periksa daftar kesiapan lalu jalankan penyusunan PDF B5, paket IDML, atau keduanya sekaligus ke folder Documents.'
      }
    ],
    requirements: [
      { label: 'Sistem operasi', value: 'Windows 10 atau Windows 11 (64-bit)' },
      { label: 'Pemasangan', value: 'Tanpa hak Administrator, tanpa perlu memasang Python, SPSS, atau Adobe InDesign' },
      { label: 'Koneksi internet', value: 'Bekerja 100% luring di komputer lokal; data mentah tidak pernah diunggah ke server mana pun' },
      { label: 'Perangkat lunak opsional', value: 'Adobe InDesign bila ingin menyunting paket .idml atau mengekspor PDF lewat InDesign' }
    ],
    screenshots: [],
    icons: {
      light: '/icons/podes-light.svg',
      dark: '/icons/podes-dark.svg',
      alt: 'Ikon aplikasi Otomasi Podes berbentuk pohon desa bergaya geometris lembut'
    },
    motif: 'podes'
  })
];

export function getAppBySlug(slug: string): AppCatalogItem | undefined {
  return APPS.find((app) => app.slug === slug);
}

export function getSiblingApps(slug: string): AppCatalogItem[] {
  return APPS.filter((app) => app.slug !== slug);
}
