/**
 * SISTEM SPJ BOS - Google Apps Script Backend (Database & Web App)
 * 
 * Script ini berfungsi sebagai API backend untuk aplikasi React SPJ BOS.
 * Semua data disimpan secara persisten di Google Sheets.
 * Database dipecah menjadi beberapa sheet otomatis untuk memudahkan kolaborasi:
 * 1. DATA (Master data seluruh SPJ)
 * 2. Penerimaan SPJ (Semua log penerimaan)
 * 3. Antrian Verifikasi (Otomatis memfilter status "Menunggu Verifikasi")
 * 4. Siap Cair (Otomatis memfilter status "Siap Cair")
 * 5. Revisi & Tunda (Otomatis memfilter status "Revisi" atau "Ditunda")
 * 
 * PETUNJUK DEPLOY:
 * 1. Buka Google Sheets baru di akun Google Anda.
 * 2. Ganti nama Sheet Utama (atau buat baru) sesuai nama di atas.
 * 3. Klik menu Extensions -> Apps Script.
 * 4. Hapus kode default, paste seluruh isi file ini, lalu simpan (Ctrl+S).
 * 5. Klik tombol "Deploy" di kanan atas -> "New deployment".
 * 6. Pilih tipe: "Web app".
 * 7. Set "Execute as" ke: "Me (your-email@gmail.com)".
 * 8. Set "Who has access" ke: "Anyone" (Agar React App bisa memanggil API ini).
 * 9. Klik "Deploy", izinkan akses jika diminta.
 * 10. Copy "Web app URL" dan masukkan ke pengaturan Aplikasi SPJ BOS Anda!
 */

const SHEET_DATA = "DATA";
const SHEET_PENERIMAAN = "Penerimaan SPJ";
const SHEET_VERIFIKASI = "Antrian Verifikasi";
const SHEET_SIAP_CAIR = "Siap Cair";
const SHEET_REVISI_TUNDA = "Revisi & Tunda";

const HEADERS = ["ID", "Kecamatan", "PIC", "Sekolah", "Tanggal", "Triwulan", "Rincian", "Nominal", "Status", "Catatan"];

/** Initializer & Sheet Validator */
function initSheets() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  
  // 1. Setup Sheet DATA (Master)
  let dataSheet = ss.getSheetByName(SHEET_DATA);
  if (!dataSheet) {
    dataSheet = ss.insertSheet(SHEET_DATA);
    dataSheet.appendRow(HEADERS);
    // Format header agar rapi
    dataSheet.getRange("A1:J1").setFontWeight("bold").setBackground("#e2e8f0").setHorizontalAlignment("center");
    
    // Tambah data awal contoh agar tidak kosong
    dataSheet.appendRow(["SPJ-001", "Gresik", "Dimas", "UPT SDN 1 GRESIK", "2026-05-01", "Triwulan 1", "5.1.02.01.01.0024 Belanja Alat Tulis Kantor", 1811880, "Menunggu Verifikasi", ""]);
    dataSheet.appendRow(["SPJ-002", "Kebomas", "Viya", "UPT SDN 16 GRESIK", "2026-05-02", "Triwulan 2", "5.1.02.01.01.0029 Belanja Bahan Komputer", 2500000, "Siap Cair", ""]);
  }
  
  // Helper untuk membuat sheet view otomatis dengan formula QUERY
  const setupQuerySheet = (sheetName, queryFormula) => {
    let sheet = ss.getSheetByName(sheetName);
    if (!sheet) {
      sheet = ss.insertSheet(sheetName);
      sheet.getRange("A1").setFormula(queryFormula);
      // Hiasi header sheet view agar berbeda warna dengan master
      sheet.getRange("A1:J1").setFontWeight("bold").setBackground("#cbd5e1").setHorizontalAlignment("center");
    }
  };

  // 2. Setup Sheet Penerimaan (Menampilkan semua data dari Master)
  setupQuerySheet(SHEET_PENERIMAAN, '=QUERY(DATA!A:J, "select * where A is not null", 1)');

  // 3. Setup Sheet Antrian Verifikasi
  setupQuerySheet(SHEET_VERIFIKASI, '=QUERY(DATA!A:J, "select * where I = \'Menunggu Verifikasi\'", 1)');

  // 4. Setup Sheet Siap Cair
  setupQuerySheet(SHEET_SIAP_CAIR, '=QUERY(DATA!A:J, "select * where I = \'Siap Cair\'", 1)');

  // 5. Setup Sheet Revisi & Tunda
  setupQuerySheet(SHEET_REVISI_TUNDA, '=QUERY(DATA!A:J, "select * where I = \'Revisi\' or I = \'Ditunda\'", 1)');
  
  // Hapus "Sheet1" default jika masih ada dan kosong
  const defaultSheet = ss.getSheetByName("Sheet1");
  if (defaultSheet && defaultSheet.getLastRow() === 0) {
    try { ss.deleteSheet(defaultSheet); } catch(e) {}
  }
  
  return dataSheet;
}

/** 
 * Handle HTTP GET Requests.
 * Karena CORS, semua operasi (baca, tambah, edit, hapus, reorder) dijembatani lewat GET
 */
function doGet(e) {
  const result = { success: false };
  
  try {
    const dataSheet = initSheets();
    const action = e.parameter.action;
    
    if (!action) {
      throw new Error("Action parameter is required");
    }
    
    if (action === "getAll") {
      result.data = getAllData(dataSheet);
      result.success = true;
    } 
    else if (action === "add") {
      const inputData = JSON.parse(e.parameter.data);
      result.data = addSpj(dataSheet, inputData);
      result.success = true;
    } 
    else if (action === "updateStatus") {
      const id = e.parameter.id;
      const status = e.parameter.status;
      const catatan = e.parameter.catatan || "";
      result.data = updateSpjStatus(dataSheet, id, status, catatan);
      result.success = true;
    } 
    else if (action === "edit") {
      const id = e.parameter.id;
      const inputData = JSON.parse(e.parameter.data);
      result.data = editSpj(dataSheet, id, inputData);
      result.success = true;
    } 
    else if (action === "delete") {
      const id = e.parameter.id;
      deleteSpj(dataSheet, id);
      result.success = true;
    } 
    else if (action === "reorder") {
      const orderedIds = JSON.parse(e.parameter.data);
      reorderSpj(dataSheet, orderedIds);
      result.success = true;
    } 
    else {
      throw new Error("Unknown action: " + action);
    }
    
  } catch (error) {
    result.success = false;
    result.error = error.toString();
  }
  
  // Return respons sebagai JSON
  const output = ContentService.createTextOutput(JSON.stringify(result));
  output.setMimeType(ContentService.MimeType.JSON);
  
  return output;
}

/** Ambil semua data dari sheet DATA */
function getAllData(sheet) {
  const lastRow = sheet.getLastRow();
  if (lastRow <= 1) return [];
  
  const values = sheet.getRange(2, 1, lastRow - 1, 10).getValues();
  return values.map(row => ({
    id: row[0].toString(),
    kecamatan: row[1].toString(),
    pic: row[2].toString(),
    sekolah: row[3].toString(),
    tanggal: row[4] instanceof Date ? Utilities.formatDate(row[4], Session.getScriptTimeZone(), "yyyy-MM-dd") : row[4].toString(),
    triwulan: row[5].toString(),
    rincian: row[6].toString(),
    nominal: Number(row[7]),
    status: row[8].toString(),
    catatan: row[9].toString()
  }));
}

/** Cari index baris berdasarkan ID SPJ (1-indexed) */
function findRowIndexById(sheet, id) {
  const lastRow = sheet.getLastRow();
  if (lastRow <= 1) return -1;
  const ids = sheet.getRange(2, 1, lastRow - 1, 1).getValues().map(r => r[0].toString());
  const index = ids.indexOf(id.toString());
  return index !== -1 ? index + 2 : -1; // +2 karena baris data mulai dari 2
}

/** Tambah SPJ Baru */
function addSpj(sheet, data) {
  const lastRow = sheet.getLastRow();
  
  // Generate ID baru (format: SPJ-00X)
  let nextIdNum = 1;
  if (lastRow > 1) {
    const ids = sheet.getRange(2, 1, lastRow - 1, 1).getValues().map(r => r[0].toString());
    const idNumbers = ids.map(id => {
      const match = id.match(/SPJ-(\d+)/);
      return match ? parseInt(match[1], 10) : 0;
    });
    const maxId = Math.max(...idNumbers);
    if (maxId > 0) nextIdNum = maxId + 1;
  }
  
  const formattedId = "SPJ-" + String(nextIdNum).padStart(3, "0");
  const today = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), "yyyy-MM-dd");
  
  const newRow = [
    formattedId,
    data.kecamatan,
    data.pic,
    data.sekolah,
    today,
    data.triwulan,
    data.rincian,
    Number(data.nominal),
    "Menunggu Verifikasi",
    ""
  ];
  
  sheet.appendRow(newRow);
  
  return {
    id: formattedId,
    kecamatan: data.kecamatan,
    pic: data.pic,
    sekolah: data.sekolah,
    tanggal: today,
    triwulan: data.triwulan,
    rincian: data.rincian,
    nominal: Number(data.nominal),
    status: "Menunggu Verifikasi",
    catatan: ""
  };
}

/** Update status verifikasi SPJ */
function updateSpjStatus(sheet, id, status, catatan) {
  const rowIndex = findRowIndexById(sheet, id);
  if (rowIndex === -1) throw new Error("SPJ dengan ID " + id + " tidak ditemukan");
  
  const today = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), "yyyy-MM-dd");
  
  sheet.getRange(rowIndex, 5).setValue(today); // Kolom Tanggal
  sheet.getRange(rowIndex, 9).setValue(status); // Kolom Status
  sheet.getRange(rowIndex, 10).setValue(catatan); // Kolom Catatan
  
  return { id, status, catatan, tanggal: today };
}

/** Edit Data SPJ */
function editSpj(sheet, id, data) {
  const rowIndex = findRowIndexById(sheet, id);
  if (rowIndex === -1) throw new Error("SPJ dengan ID " + id + " tidak ditemukan");
  
  sheet.getRange(rowIndex, 2).setValue(data.kecamatan);
  sheet.getRange(rowIndex, 3).setValue(data.pic);
  sheet.getRange(rowIndex, 4).setValue(data.sekolah);
  sheet.getRange(rowIndex, 6).setValue(data.triwulan);
  sheet.getRange(rowIndex, 7).setValue(data.rincian);
  sheet.getRange(rowIndex, 8).setValue(Number(data.nominal));
  
  return { id, ...data };
}

/** Hapus Data SPJ */
function deleteSpj(sheet, id) {
  const rowIndex = findRowIndexById(sheet, id);
  if (rowIndex === -1) throw new Error("SPJ dengan ID " + id + " tidak ditemukan");
  
  sheet.deleteRow(rowIndex);
  return true;
}

/** Reorder Data (Drag & Drop) */
function reorderSpj(sheet, orderedIds) {
  const lastRow = sheet.getLastRow();
  if (lastRow <= 1) return;
  
  // Baca semua data saat ini
  const allData = getAllData(sheet);
  const dataMap = {};
  allData.forEach(item => {
    dataMap[item.id] = item;
  });
  
  // Susun ulang baris berdasarkan orderedIds
  const newRows = [];
  
  // Pertama, masukkan item yang ada di orderedIds sesuai urutannya
  orderedIds.forEach(id => {
    if (dataMap[id]) {
      const item = dataMap[id];
      newRows.push([
        item.id, item.kecamatan, item.pic, item.sekolah,
        item.tanggal, item.triwulan, item.rincian, item.nominal,
        item.status, item.catatan
      ]);
      delete dataMap[id]; // Hapus dari map agar tahu sisa item
    }
  });
  
  // Kedua, masukkan sisa item yang tidak tercantum dalam orderedIds (jika ada)
  Object.keys(dataMap).forEach(id => {
    const item = dataMap[id];
    newRows.push([
      item.id, item.kecamatan, item.pic, item.sekolah,
      item.tanggal, item.triwulan, item.rincian, item.nominal,
      item.status, item.catatan
    ]);
  });
  
  // Hapus semua data lama (kecuali header)
  sheet.getRange(2, 1, lastRow - 1, 10).clearContent();
  
  // Tulis data yang sudah di-reorder
  if (newRows.length > 0) {
    sheet.getRange(2, 1, newRows.length, 10).setValues(newRows);
  }
}
