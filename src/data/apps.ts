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
  flowLabel: string;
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

function withRepoMeta<
  T extends Omit<
    AppCatalogItem,
    'repoUrl' | 'repoFullName' | 'releasesPageUrl' | 'latestReleasePageUrl' | 'apiReleasesUrl'
  >
>(app: T): AppCatalogItem {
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
    category: 'Rilis bulanan',
    flowLabel: 'Excel → PDF 12 hal., Infografis, PPTX',
    tagline: 'Susun paket rilis bulanan dari satu berkas Excel',
    summary:
      'Ubah berkas Excel bahan rilis menjadi publikasi PDF 12 halaman siap rilis, infografis, bahan tayang PPTX, dan paket InDesign.',
    overview:
      'Unggah satu berkas Excel bahan rilis, periksa pratinjau langsung di layar, lalu hasilkan publikasi PDF siap rilis, infografis, bahan tayang PPTX, teks narasi, dan paket InDesign sekaligus.',
    highlights: [
      'Publikasi PDF 12 halaman dan narasi otomatis dari berkas Excel',
      'Infografis (JPG & PDF vektor) plus bahan tayang PPTX',
      'Sunting teks, warna tema, dan sampul dengan pratinjau langsung'
    ],
    outputs: ['PDF 12 hal.', 'Infografis', 'PPTX', 'IDML'],
    benefits: [
      'Mengurangi pekerjaan berulang saat menyusun naskah, tabel, grafik, dan tata letak setiap bulan.',
      'Menjaga tata letak publikasi tetap konsisten tanpa harus membuka Adobe InDesign.',
      'Menyimpan draf isian otomatis sehingga pekerjaan bisa dilanjutkan kapan saja.'
    ],
    features: [
      {
        title: 'Publikasi PDF dan paket InDesign',
        description:
          'Menghasilkan PDF 12 halaman siap rilis beserta paket .idml dan folder tautan gambar bila perlu penyuntingan lanjutan di InDesign.'
      },
      {
        title: 'Infografis dan bahan tayang PPTX',
        description:
          'Membuat infografis resolusi cetak (JPG dan PDF vektor) sekaligus memperbarui slide PowerPoint lengkap dengan data grafiknya.'
      },
      {
        title: 'Pratinjau dan sunting langsung',
        description:
          'Semua paragraf narasi bisa diubah langsung di aplikasi dengan pratinjau yang ikut diperbarui, termasuk pemasangan kode QR tautan rilis.'
      },
      {
        title: 'Sampul dan warna tema',
        description:
          'Ganti desain sampul depan atau belakang, atur warna aksen template, dan perbarui template awal tahun tanpa bongkar kode.'
      },
      {
        title: 'Pembaruan otomatis di aplikasi',
        description:
          'Mengecek versi baru di GitHub Releases saat aplikasi dibuka dan memasang pembaruan tanpa menghapus hasil sebelumnya.'
      }
    ],
    steps: [
      {
        title: 'Unggah berkas Excel',
        description: 'Pilih atau seret berkas Excel (.xls atau .xlsx) bahan rilis ke jendela aplikasi.'
      },
      {
        title: 'Cek isian dan pratinjau',
        description: 'Sesuaikan nomor rilis, tanggal, narasi, atau sampul sambil melihat pratinjau publikasi dan infografis.'
      },
      {
        title: 'Buat paket rilis',
        description: 'Klik Buat rilis untuk menyimpan PDF siap rilis, paket IDML, infografis, teks narasi, dan arsip ZIP ke folder Documents.'
      }
    ],
    requirements: [
      { label: 'Sistem operasi', value: 'Windows 10 atau Windows 11 (64-bit)' },
      { label: 'Pemasangan', value: 'Tanpa hak Administrator, tanpa Python, tanpa Adobe InDesign' },
      { label: 'Koneksi internet', value: 'Bekerja offline; internet hanya untuk cek pembaruan aplikasi' },
      { label: 'Opsional', value: 'Microsoft PowerPoint untuk pratinjau slide; Adobe InDesign bila ingin ekspor ulang lewat InDesign' }
    ],
    screenshots: [],
    icons: {
      light: '/icons/brs-light.svg',
      dark: '/icons/brs-dark.svg',
      alt: 'Ikon Otomasi BRS'
    },
    motif: 'brs'
  }),
  withRepoMeta({
    index: '02',
    slug: 'otomasi-kcda',
    name: 'Otomasi KCDA',
    shortName: 'KCDA',
    category: 'Publikasi kecamatan',
    flowLabel: 'Data per sumber → Seri buku PDF A5',
    tagline: 'Susun seri buku Kecamatan Dalam Angka tanpa InDesign',
    summary:
      'Susun seri buku Kecamatan Dalam Angka langsung ke PDF dari buku edisi tahun lalu dan data terbaru, tanpa InDesign.',
    overview:
      'Memakai tata letak buku edisi sebelumnya sebagai acuan. Isi data terbaru per sumber, perbarui desain halaman yang berganti tahun ini, lalu susun satu atau seluruh buku kecamatan sekaligus.',
    highlights: [
      'Isi angka lewat template Excel per sumber atau langsung di tabel aplikasi',
      'Angka tabel, tahun edisi, 14 grafik per buku, dan ulasan terbarui otomatis',
      'Susun satu atau banyak buku sekaligus dengan tata letak seragam'
    ],
    outputs: ['Buku PDF A5', '14 Grafik', 'Multi-Buku'],
    benefits: [
      'Menghindari salah hitung karena jumlah, persentase, dan kepadatan dihitung otomatis oleh aplikasi.',
      'Mempercepat penyusunan beberapa buku wilayah dari satu jendela kerja.',
      'Menandai angka yang berubah drastis dan paragraf ulasan yang perlu diperiksa ulang.'
    ],
    features: [
      {
        title: 'Isian data fleksibel per sumber',
        description:
          'Isi data memakai template Excel per sumber atau ketik langsung di tabel aplikasi, termasuk salin-tempel blok Ctrl+V dari Excel.'
      },
      {
        title: 'Grafik dan ulasan otomatis',
        description:
          'Menggambar ulang 14 grafik per buku mengikuti warna tema aktif dan memperbarui angka di teks ulasan secara otomatis.'
      },
      {
        title: 'Desain edisi tahunan',
        description:
          'Ganti sampul, pembatas bab A5, kata pengantar, tim penyusun, nomor katalog, dan warna tema dengan pratinjau langsung.'
      },
      {
        title: 'Susun satu atau semua buku',
        description:
          'Memperbarui seluruh angka tabel, menggeser tahun deret otomatis, dan menyimpan buku PDF siap rilis ke folder Documents.'
      },
      {
        title: 'Pembaruan otomatis di aplikasi',
        description:
          'Menampilkan notifikasi saat versi terbaru terbit di GitHub Releases agar pembaruan bisa langsung dipasang.'
      }
    ],
    steps: [
      {
        title: 'Isi data per sumber',
        description: 'Gunakan template Excel yang tersedia atau ketik langsung di tabel aplikasi; jumlah dan persentase terhitung otomatis.'
      },
      {
        title: 'Atur desain dan ulasan',
        description: 'Unggah sampul atau pembatas bab baru, perbarui kata pengantar, tim penyusun, warna tema, dan cek ulasan.'
      },
      {
        title: 'Susun buku PDF',
        description: 'Periksa daftar kesiapan lalu jalankan penyusunan untuk satu wilayah atau seluruh seri buku sekaligus.'
      }
    ],
    requirements: [
      { label: 'Sistem operasi', value: 'Windows 10 atau Windows 11 (64-bit)' },
      { label: 'Pemasangan', value: 'Tanpa hak Administrator, tanpa Python, tanpa Adobe InDesign' },
      { label: 'Koneksi internet', value: 'Bekerja offline; internet hanya untuk cek pembaruan atau sinkronisasi paket data' }
    ],
    screenshots: [],
    icons: {
      light: '/icons/kcda-light.svg',
      dark: '/icons/kcda-dark.svg',
      alt: 'Ikon Otomasi KCDA'
    },
    motif: 'kcda'
  }),
  withRepoMeta({
    index: '03',
    slug: 'otomasi-podes',
    name: 'Otomasi Podes',
    shortName: 'Podes',
    category: 'Potensi desa',
    flowLabel: 'Excel / DBF → 62 tabel & buku B5',
    tagline: 'Olah data dan susun buku Potensi Desa format B5',
    summary:
      'Olah data mentah atau hasil SPSS menjadi 62 tabel, angka infografis, dan buku Potensi Desa B5 dalam format PDF siap rilis serta IDML.',
    overview:
      'Gabungkan pengolahan data Potensi Desa, penyuntingan naskah dwibahasa, pengaturan desain, dan penyusunan buku B5 dalam satu aplikasi desktop. Data mentah hanya diproses sementara di komputer Anda.',
    highlights: [
      'Baca data mikro mentah (Excel/DBF) atau hasil SPSS jadi 62 tabel utama',
      'Ringkasan eksekutif dwibahasa dan angka infografis Bab 1–11 siap salin',
      'Keluaran ganda buku PDF B5 siap rilis dan paket IDML'
    ],
    outputs: ['Buku PDF B5', '62 Tabel', 'IDML'],
    benefits: [
      'Menghasilkan 62 tabel utama, lampiran, dan angka infografis langsung dari berkas mentah tanpa olah ulang manual.',
      'Tersedia mode latihan dengan data contoh agar pengguna baru bisa mencoba seluruh fitur dengan aman.',
      'Pratinjau halaman berhadapan tampil langsung di aplikasi sebelum buku dirilis.'
    ],
    features: [
      {
        title: 'Dua jalur sumber data',
        description:
          'Menerima data mentah (Excel maupun pasangan berkas DBF) sekaligus Excel hasil olahan SPSS, plus ekspor ulang Excel 62 tabel.'
      },
      {
        title: 'Angka infografis siap salin',
        description:
          'Menghitung otomatis angka infografis Bab 1–11 dengan tombol salin per bab untuk ditempel ke aplikasi desain.'
      },
      {
        title: 'Desain B5 dan naskah dwibahasa',
        description:
          'Atur 15 slot sampul dan pembatas B5, sisipkan PDF kuesioner, pilih 8 preset warna, dan sunting ringkasan Indonesia–Inggris.'
      },
      {
        title: 'PDF B5 dan paket IDML sekaligus',
        description:
          'Susun buku PDF B5 langsung tanpa InDesign, buat paket .idml lengkap dengan folder tautan, atau ekspor lewat InDesign bila terpasang.'
      },
      {
        title: 'Mode latihan dan pembaruan otomatis',
        description:
          'Dilengkapi mode latihan ber-watermark contoh serta notifikasi pembaruan otomatis dari GitHub Releases di dalam aplikasi.'
      }
    ],
    steps: [
      {
        title: 'Unggah dan cek data',
        description: 'Seret berkas data mentah (Excel/DBF) atau olahan SPSS ke menu Data; tinjau tabel dan salin angka infografis bila perlu.'
      },
      {
        title: 'Atur desain dan naskah',
        description: 'Ganti sampul atau pembatas bab baru, pilih warna tema, sisipkan kuesioner, dan periksa naskah dwibahasa.'
      },
      {
        title: 'Susun buku PDF atau IDML',
        description: 'Cek daftar kesiapan lalu buat PDF B5, paket IDML, atau keduanya sekaligus ke folder Documents.'
      }
    ],
    requirements: [
      { label: 'Sistem operasi', value: 'Windows 10 atau Windows 11 (64-bit)' },
      { label: 'Pemasangan', value: 'Tanpa hak Administrator, tanpa Python, tanpa SPSS, tanpa Adobe InDesign' },
      { label: 'Koneksi internet', value: 'Bekerja offline; data mentah tidak pernah dikirim ke server mana pun' },
      { label: 'Opsional', value: 'Adobe InDesign bila ingin menyunting paket .idml atau mengekspor lewat InDesign' }
    ],
    screenshots: [],
    icons: {
      light: '/icons/podes-light.svg',
      dark: '/icons/podes-dark.svg',
      alt: 'Ikon Otomasi Podes'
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
