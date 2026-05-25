import { SEKOLAH_DATA, KECAMATAN_PIC } from './constants';

export const BUDGET_ACCOUNTS = [
  "5.1.02.01.01.0024 Belanja Alat Tulis Kantor",
  "5.1.02.01.01.0029 Belanja Bahan Komputer",
  "5.1.02.01.01.0025 Belanja Kertas dan Cover",
  "5.1.02.01.01.0052 Belanja Mamin Rapat",
  "5.1.02.01.01.0026 Belanja Bahan Cetak dan Penggandaan"
];

/**
 * Generator seeded random untuk menjaga konsistensi pagu anggaran per sekolah
 */
const createSeededRandom = (seedString) => {
  let hash = 0;
  for (let i = 0; i < seedString.length; i++) {
    hash = seedString.charCodeAt(i) + ((hash << 5) - hash);
  }
  return () => {
    const x = Math.sin(hash++) * 10000;
    return x - Math.floor(x);
  };
};

/**
 * Menghasilkan data RAK untuk seluruh 389 sekolah secara konsisten (deterministic)
 */
export const getRakData = () => {
  const rakData = [];
  
  Object.keys(SEKOLAH_DATA).forEach((kecamatan) => {
    const schools = SEKOLAH_DATA[kecamatan];
    const pic = KECAMATAN_PIC[kecamatan] || 'Dimas';
    
    schools.forEach((sekolah) => {
      // Seeded random menggunakan nama sekolah agar nilainya konisten saat dijalankan ulang
      const rand = createSeededRandom(sekolah);
      
      const budgetLines = BUDGET_ACCOUNTS.map((rincian) => {
        // Buat pagu total per rekening bervariasi antara Rp 5.000.000 - Rp 25.000.000
        let paguTotalRekening = Math.floor(rand() * 20 + 5) * 1000000;
        
        // Khusus UPT SDN 1 GRESIK agar persis mendekati screenshot (total ~55.376.145)
        if (sekolah === 'UPT SDN 1 GRESIK') {
          if (rincian.includes('Alat Tulis')) paguTotalRekening = 18686601;
          if (rincian.includes('Bahan Komputer')) paguTotalRekening = 10658222;
          if (rincian.includes('Kertas')) paguTotalRekening = 12773724;
          if (rincian.includes('Mamin Rapat')) paguTotalRekening = 9873450;
          if (rincian.includes('Bahan Cetak')) paguTotalRekening = 3325005;
        }
        
        // Distribusi pagu ke 4 Triwulan
        const tw1 = Math.floor(paguTotalRekening * 0.3);
        const tw2 = Math.floor(paguTotalRekening * 0.25);
        const tw3 = Math.floor(paguTotalRekening * 0.25);
        const tw4 = paguTotalRekening - (tw1 + tw2 + tw3);
        
        return {
          rincian,
          paguTw1: tw1,
          paguTw2: tw2,
          paguTw3: tw3,
          paguTw4: tw4,
          paguTotal: paguTotalRekening
        };
      });
      
      const paguTotal = budgetLines.reduce((acc, line) => acc + line.paguTotal, 0);
      
      rakData.push({
        sekolah,
        kecamatan,
        pic,
        paguTotal,
        budgetLines
      });
    });
  });
  
  // Sortir sekolah agar rapi SDN 1, SDN 2, dst
  return rakData.sort((a, b) => {
    const numA = parseInt(a.sekolah.match(/\d+/)?.[0] || '0', 10);
    const numB = parseInt(b.sekolah.match(/\d+/)?.[0] || '0', 10);
    return numA - numB;
  });
};
