/**
 * Konfigurasi website kampus — mengacu ke https://saintekmu.ac.id/
 * Universitas Saintek Muhammadiyah
 */
export const campus = {
  name: "Universitas Saintek Muhammadiyah",
  tagline: "Unggul, Sinergi, Madani",
  shortDesc:
    "Universitas Saintek Muhammadiyah hadir dengan program studi unggulan, biaya terjangkau, serta sistem perkuliahan fleksibel.",
  websiteUrl: "https://saintekmu.ac.id",

  // Sambutan pimpinan (Rektor/Dekan)
  welcome: {
    title: "Sambutan Pimpinan",
    name: "Prof. Dr. [Nama Pimpinan], M.Si.",
    position: "Rektor / Dekan",
    image: "/gedung-depan.jpg",
    quote:
      "Selamat datang di Universitas Saintek Muhammadiyah. Kami berkomitmen menyediakan pendidikan berkualitas dan lingkungan yang mendukung perkembangan akademik serta karakter mahasiswa.",
  },

  // Tentang kampus (sumber: saintekmu.ac.id)
  about: {
    title: "Tentang Kampus",
    description: `Universitas Saintek Muhammadiyah berawal dari STMIK Muhammadiyah Jakarta yang didirikan pada 10 November 1992 oleh Pimpinan Wilayah Muhammadiyah DKI Jakarta.`,
    vision: "Menjadi perguruan tinggi terkemuka yang menghasilkan lulusan berilmu dan berakhlak mulia.",
    mission: [
      "Menyelenggarakan pendidikan berkualitas dan relevan dengan kebutuhan masyarakat.",
      "Mengembangkan penelitian dan pengabdian kepada masyarakat.",
      "Menjalin kemitraan dengan institusi dalam dan luar negeri.",
    ],
  },

  // Statistik (sumber: saintekmu.ac.id)
  stats: [
    { label: "Mahasiswa Aktif", value: "700+" },
    { label: "Dosen Tetap", value: "50+" },
    { label: "Program Studi", value: "6" },
    { label: "Fakultas", value: "2" },
  ],

  // Program studi (sumber: saintekmu.ac.id — Fakultas Ilmu Komputer & Fakultas Komunikasi dan Bisnis)
  programs: [
    { name: "Teknik Informatika", slug: "teknik-informatika", faculty: "Fakultas Ilmu Komputer" },
    { name: "Sistem Informasi", slug: "sistem-informasi", faculty: "Fakultas Ilmu Komputer" },
    { name: "Sains Data", slug: "sains-data", faculty: "Fakultas Ilmu Komputer" },
    { name: "Sains Komunikasi", slug: "sains-komunikasi", faculty: "Fakultas Komunikasi dan Bisnis" },
    { name: "Kewirausahaan", slug: "kewirausahaan", faculty: "Fakultas Komunikasi dan Bisnis" },
    { name: "Film Dan Televisi", slug: "film-dan-televisi", faculty: "Fakultas Komunikasi dan Bisnis" },
  ],

  // PMB (sumber: saintekmu.ac.id — "Kuliah Murah, Kuliah Mudah, Masa Depan Cerah")
  pmb: {
    title: "Penerimaan Mahasiswa Baru",
    subtitle: "Kuliah Murah, Kuliah Mudah, Masa Depan Cerah",
    description: "Program studi kekinian dengan kurikulum berbasis industri, biaya kuliah terjangkau dengan berbagai pilihan beasiswa.",
    ctaText: "Daftar Sekarang",
    ctaUrl: "https://saintekmu.ac.id/", // ganti dengan link PMB resmi bila ada
    ctaSecondaryText: "Lihat Fasilitas",
    ctaSecondaryUrl: "/#fasilitas",
    period: "Pendaftaran dibuka — kunjungi website resmi untuk info terbaru.",
  },

  // Keunggulan (Why Choose Us)
  features: {
    title: "Kenapa Pilih SAINTEK?",
    subtitle: "Kampus teknologi dengan kurikulum berbasis industri dan nilai-nilai Islam",
    items: [
      { icon: "Code", title: "Kurikulum Berbasis Industri", desc: "Materi pembelajaran disusun bersama praktisi IT dan perusahaan teknologi terkemuka.", gradient: "from-teal-500 to-teal-600" },
      { icon: "Briefcase", title: "Dosen Praktisi & Akademisi", desc: "Belajar langsung dari profesional yang berpengalaman di industri teknologi.", gradient: "from-cyan-500 to-cyan-600" },
      { icon: "Cpu", title: "Lab & Fasilitas Modern", desc: "Laboratorium komputer dengan peralatan terkini dan akses internet cepat.", gradient: "from-teal-500 to-cyan-500" },
      { icon: "Handshake", title: "Kerja Sama Perusahaan", desc: "Mitra dengan berbagai perusahaan IT untuk magang dan penempatan kerja.", gradient: "from-cyan-500 to-teal-500" },
      { icon: "Award", title: "Program Sertifikasi", desc: "Pelatihan dan sertifikasi profesional untuk meningkatkan daya saing.", gradient: "from-teal-600 to-teal-500" },
      { icon: "Globe", title: "Integrasi Nilai Islam", desc: "Pendidikan teknologi dengan landasan akhlak dan nilai-nilai Islami.", gradient: "from-cyan-600 to-cyan-500" },
    ],
  },

  // Kontak & lokasi (sumber: saintekmu.ac.id)
  contact: {
    title: "Kontak & Lokasi",
    address:
      "Jl. Raya Kelapa Dua Wetan No.17, RT.7/RW.4, Kelapa Dua Wetan, Ciracas, Kota Jakarta Timur, DKI Jakarta 13730",
    phone: "+62 21 8771 7489",
    email: "info@saintekmu.ac.id",
    hours: "Senin – Jumat: 08.00 – 16.00 WIB",
    mapUrl: "https://maps.google.com/?q=Jl.+Raya+Kelapa+Dua+Wetan+No.17+Ciracas+Jakarta+Timur",
    whatsappNumber: "628123456789",
    social: [
      { name: "Facebook", url: "#", icon: "facebook" },
      { name: "Instagram", url: "#", icon: "instagram" },
      { name: "YouTube", url: "#", icon: "youtube" },
      { name: "Twitter/X", url: "#", icon: "twitter" },
    ],
  },

  // Agenda / Event (bisa dari Strapi nanti)
  agenda: {
    title: "Agenda Kegiatan",
    subtitle: "Jadwal kegiatan terbaru kampus",
    items: [
      { title: "Seminar Nasional Teknologi", dateFrom: "2025-03-15T09:00:00", dateTo: "2025-03-15T16:00:00", location: "Aula Utama", slug: "seminar-nasional" },
      { title: "Pendaftaran PMB Gelombang 2", dateFrom: "2025-04-01T00:00:00", dateTo: "2025-04-30T23:59:59", location: "Online", slug: "pmb-gelombang-2" },
      { title: "Wisuda Periode Maret 2025", dateFrom: "2025-03-20T08:00:00", dateTo: "2025-03-20T12:00:00", location: "Gedung Serba Guna", slug: "wisuda-maret-2025" },
    ],
  },

  // Quick links (layanan kampus — sumber: saintekmu.ac.id)
  quickLinks: {
    title: "Layanan & Tautan",
    items: [
      { label: "SSO SaintekMu", href: "https://saintekmu.ac.id", icon: "login" },
      { label: "PMB", href: "https://saintekmu.ac.id", icon: "user-plus" },
      { label: "Jurnal Nasional", href: "#", icon: "book" },
      { label: "Informasi Akademik", href: "#", icon: "graduation-cap" },
      { label: "Perpus Digital", href: "#", icon: "library" },
      { label: "Webmail", href: "#", icon: "mail" },
    ],
  },

  // FAQ (bisa dari Strapi nanti)
  faq: {
    title: "Pertanyaan Umum",
    subtitle: "Informasi yang sering ditanyakan",
    items: [
      { question: "Bagaimana cara mendaftar PMB?", answer: "Pendaftaran dilakukan secara online melalui laman PMB. Kunjungi website resmi dan ikuti langkah pendaftaran." },
      { question: "Berapa biaya kuliah per semester?", answer: "Biaya bervariasi per program studi. Informasi lengkap dapat dilihat di laman PMB atau hubungi bagian kemahasiswaan." },
      { question: "Apakah tersedia beasiswa?", answer: "Ya, tersedia berbagai skema beasiswa. Informasi dapat dilihat di laman Beasiswa atau hubungi bagian kemahasiswaan." },
      { question: "Di mana lokasi kampus?", answer: "Kampus berada di Jl. Raya Kelapa Dua Wetan No.17, Ciracas, Jakarta Timur. Lihat peta di section Kontak." },
    ],
  },

  // Testimoni alumni (photo: path di public/, bisa diganti dari Strapi nanti)
  testimonials: {
    title: "Kata Alumni",
    subtitle: "Pengalaman mereka di kampus",
    items: [
      { quote: "Kampus yang nyaman dan dosen sangat mendukung perkembangan karir.", name: "[Nama Alumni]", program: "Teknik Informatika", photo: "/photo-para-mahasiswa.jpg" },
      { quote: "Kurikulum relevan dengan industri, sangat membantu saat kerja.", name: "[Nama Alumni]", program: "Sistem Informasi", photo: "/photo-para-mahasiswa2.webp" },
      { quote: "Lingkungan belajar kondusif dan banyak praktik langsung.", name: "[Nama Alumni]", program: "Sains Data", photo: "/photo-mahasiswa-seminar.jpeg" },
    ],
  },

  // Fasilitas (placeholder)
  facilities: {
    title: "Fasilitas Kampus",
    subtitle: "Fasilitas penunjang pembelajaran",
    items: [
      { title: "Perpustakaan", description: "Koleksi buku dan akses digital", icon: "book" },
      { title: "Laboratorium", description: "Lab komputer dan praktikum", icon: "cpu" },
      { title: "Ruang Kelas", description: "Ruang nyaman ber-AC", icon: "building" },
      { title: "Wifi Kampus", description: "Akses internet di seluruh area", icon: "wifi" },
    ],
  },

  // Prestasi / penghargaan (placeholder)
  achievements: {
    title: "Prestasi & Penghargaan",
    subtitle: "Akreditasi dan pencapaian institusi",
    items: [
      { title: "Akreditasi B", year: "2024", description: "Akreditasi institusi" },
      { title: "Kampus Terbaik Muhammadiyah", year: "2023", description: "Penghargaan wilayah" },
    ],
  },

  // Video profil (embed YouTube)
  video: {
    title: "Video Profil Kampus",
    embedUrl: "", // isi dengan link embed YouTube, mis. https://www.youtube.com/embed/xxxxx
    placeholder: true, // true = tampilkan placeholder sampai embedUrl diisi
  },

  // Beasiswa (placeholder)
  scholarships: {
    title: "Beasiswa",
    subtitle: "Program beasiswa untuk mahasiswa",
    items: [
      { name: "Beasiswa Prestasi", deadline: "Setiap semester", link: "#" },
      { name: "Beasiswa KIP-K", deadline: "Sesuai jadwal pemerintah", link: "#" },
    ],
  },

  // Mitra / kerja sama (placeholder — logo atau nama)
  partners: {
    title: "Kerja Sama",
    subtitle: "Institusi dan mitra kerja sama",
    items: [
      { name: "Mitra 1", url: "#", logo: null },
      { name: "Mitra 2", url: "#", logo: null },
    ],
  },

  // Embed peta (iframe src dari Google Maps embed)
  mapEmbedUrl: "", // isi dengan URL embed dari Google Maps (Share > Embed map)

  // Asset gambar (path di public/)
  assets: {
    logo: "/logo-landscapce-saintekmu.png",
    logoIcon: "/Universitas_Saintek_Muhammadiyah.png",
    heroImage: "/gedung-depan.jpg",
    /** Background tekstur batik untuk section (opacity rendah agar profesional) */
    backgroundPattern: "/images/batik-coklat.jpg",
    gallery: [
      "/photo-para-mahasiswa.jpg",
      "/photo-para-mahasiswa2.webp",
      "/photo-mahasiswa-seminar.jpeg",
    ],
  },

  // Footer (sumber: saintekmu.ac.id — navigasi & link)
  footer: {
    copyright: `© ${new Date().getFullYear()} Universitas Saintek Muhammadiyah. All Rights Reserved.`,
    links: [
      { label: "Tentang", href: "#tentang" },
      { label: "Prodi", href: "#prodi" },
      { label: "Pengumuman", href: "#pengumuman" },
      { label: "PMB", href: "#pmb" },
      { label: "Kontak", href: "#kontak" },
    ],
    externalLinks: [
      { label: "Website Resmi", href: "https://saintekmu.ac.id" },
      { label: "PMB", href: "https://saintekmu.ac.id/" },
      { label: "Informasi Akademik", href: "https://saintekmu.ac.id/" },
    ],
  },
} as const;
