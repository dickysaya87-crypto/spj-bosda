export const KECAMATAN_PIC = {
  'Gresik': 'Dimas', 'Cerme': 'Dimas', 'Duduksampeyan': 'Dimas', 'Benjeng': 'Dimas', 'Menganti': 'Dimas', 'Tambak': 'Dimas',
  'Balongpanggang': 'Eva', 'Kedamean': 'Eva', 'Sidayu': 'Eva', 'Dukun': 'Eva', 'Ujungpangkah': 'Eva', 'Panceng': 'Eva',
  'Kebomas': 'Viya', 'Manyar': 'Viya', 'Driyorejo': 'Viya', 'Wringinanom': 'Viya', 'Bungah': 'Viya', 'Sangkapura': 'Viya'
};

export const KECAMATAN_LIST = Object.keys(KECAMATAN_PIC).sort();
export const PIC_LIST = [...new Set(Object.values(KECAMATAN_PIC))].sort();

const generateSchools = (start, end) => {
  const schools = [];
  for (let i = start; i <= end; i++) schools.push(`UPT SDN ${i} GRESIK`);
  return schools;
};

export const SEKOLAH_DATA = {
  'Gresik': generateSchools(1, 15), 'Cerme': generateSchools(52, 76), 'Duduksampeyan': generateSchools(77, 92),
  'Benjeng': generateSchools(93, 117), 'Menganti': generateSchools(214, 239), 'Tambak': generateSchools(361, 389),
  'Balongpanggang': generateSchools(118, 143), 'Kedamean': generateSchools(193, 213), 'Sidayu': generateSchools(259, 272),
  'Dukun': generateSchools(273, 292), 'Ujungpangkah': generateSchools(293, 308), 'Panceng': generateSchools(309, 324),
  'Kebomas': generateSchools(16, 35), 'Manyar': generateSchools(36, 51), 'Driyorejo': generateSchools(144, 169),
  'Wringinanom': generateSchools(170, 192), 'Bungah': generateSchools(240, 258), 'Sangkapura': generateSchools(325, 360)
};

export const RINCIAN_OPTIONS = [
  "5.1.02.01.01.0002 Belanja Bahan-Bahan Kimia",
  "5.1.02.01.01.0012 Belanja Bahan-Bahan Lainnya",
  "5.1.02.01.01.0024 Belanja Alat Tulis Kantor",
  "5.1.02.01.01.0025 Belanja Kertas dan Cover",
  "5.1.02.01.01.0026 Belanja Bahan Cetak dan Penggandaan",
  "5.1.02.01.01.0027 Belanja Benda Pos",
  "5.1.02.01.01.0029 Belanja Bahan Komputer",
  "5.1.02.01.01.0030 Belanja Perabot Kantor",
  "5.1.02.01.01.0031 Belanja Alat Listrik",
  "5.1.02.01.01.0032 Belanja Seragam Sekolah",
  "5.1.02.01.01.0034 Belanja Perlengkapan Pendukung Olahraga",
  "5.1.02.01.01.0035 Belanja Suvenir/Cendera Mata",
  "5.1.02.01.01.0037 Belanja Obat-Obatan",
  "5.1.02.01.01.0052 Belanja Mamin Rapat"
];

export const INITIAL_DATA = [
  { id: 'SPJ-001', kecamatan: 'Gresik', sekolah: 'UPT SDN 1 GRESIK', pic: 'Dimas', tanggal: '2026-05-01', triwulan: 'Triwulan 1', rincian: '5.1.02.01.01.0024 Belanja Alat Tulis Kantor', nominal: 1811880, status: 'Menunggu Verifikasi', catatan: '' },
  { id: 'SPJ-002', kecamatan: 'Kebomas', sekolah: 'UPT SDN 16 GRESIK', pic: 'Viya', tanggal: '2026-05-02', triwulan: 'Triwulan 2', rincian: '5.1.02.01.01.0029 Belanja Bahan Komputer', nominal: 2500000, status: 'Siap Cair', catatan: '' },
];
