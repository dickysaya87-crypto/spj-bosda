// ============================================================
// SISTEM SPJ BOS - Google Sheets API Client
// ============================================================
// Semua komunikasi dengan Google Apps Script Web App
// menggunakan GET request untuk menghindari masalah CORS.
// URL disimpan di localStorage agar mudah diganti tanpa rebuild.
// ============================================================

const LS_KEY = 'SPJ_APPS_SCRIPT_URL';

export const getConfiguredUrl = () => localStorage.getItem(LS_KEY) || '';
export const saveConfiguredUrl = (url) => localStorage.setItem(LS_KEY, url.trim());
export const clearConfiguredUrl = () => localStorage.removeItem(LS_KEY);

/**
 * Fungsi dasar untuk memanggil API Apps Script via GET
 * URLSearchParams otomatis menangani URL encoding untuk semua nilai
 */
const callApi = async (params) => {
  const baseUrl = getConfiguredUrl();
  if (!baseUrl) throw new Error('NOT_CONFIGURED');

  // Tambah timestamp untuk mencegah browser caching GET request
  const allParams = { ...params, _t: Date.now() };
  const queryString = new URLSearchParams(allParams).toString();
  const url = `${baseUrl}?${queryString}`;

  const response = await fetch(url, {
    method: 'GET',
    redirect: 'follow',
  });

  if (!response.ok) throw new Error(`HTTP Error: ${response.status}`);

  const text = await response.text();
  let result;
  try {
    result = JSON.parse(text);
  } catch {
    throw new Error('Respons server tidak valid. Pastikan URL Apps Script sudah benar dan ter-deploy.');
  }

  if (!result.success) throw new Error(result.error || 'Terjadi kesalahan pada server');
  return result;
};

/** Ambil semua data SPJ dari Google Sheets */
export const fetchAllData = () =>
  callApi({ action: 'getAll' });

/** Tambah SPJ baru — ID akan di-generate otomatis oleh server */
export const addSpj = (data) =>
  callApi({ action: 'add', data: JSON.stringify(data) });

/** Update status SPJ hasil verifikasi (Siap Cair / Revisi / Ditunda) */
export const updateStatus = (id, status, catatan = '') =>
  callApi({ action: 'updateStatus', id, status, catatan });

/** Edit data SPJ yang sudah ada */
export const editSpj = (id, data) =>
  callApi({ action: 'edit', id, data: JSON.stringify(data) });

/** Hapus SPJ secara permanen */
export const deleteSpj = (id) =>
  callApi({ action: 'delete', id });

/**
 * Simpan urutan baru SPJ Siap Cair (untuk drag-drop)
 * Hanya kirim array ID agar tidak melebihi batas panjang URL
 */
export const reorderSpj = (orderedIds) =>
  callApi({ action: 'reorder', data: JSON.stringify(orderedIds) });
