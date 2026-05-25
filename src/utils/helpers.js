export const formatRupiah = (number) =>
  new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(number);

export const downloadExcel = (dataToDownload) => {
  if (dataToDownload.length === 0) {
    alert('Tidak ada data untuk diunduh.');
    return;
  }

  const rows = dataToDownload.map((row, index) =>
    `<tr>
      <td class="text-center" style="padding:5px">${index + 1}</td>
      <td style="padding:5px">${row.kecamatan}</td>
      <td style="padding:5px">${row.sekolah}</td>
      <td class="text-center" style="padding:5px">${row.triwulan}</td>
      <td style="padding:5px">${row.rincian}</td>
      <td class="num" style="padding:5px">${row.nominal}</td>
    </tr>`
  ).join('');

  const tableHTML = `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40">
<head><meta charset="UTF-8"><style>.num{mso-number-format:"#\\,\\#\\#0";text-align:right}.text-center{text-align:center}</style></head>
<body><table border="1" style="border-collapse:collapse;font-family:Arial,sans-serif">
<thead><tr style="background-color:#16a34a;color:white;font-weight:bold">
<th style="padding:8px">NO</th><th style="padding:8px">KECAMATAN</th><th style="padding:8px">SEKOLAH</th>
<th style="padding:8px">TRIWULAN</th><th style="padding:8px">RINCIAN BELANJA</th><th style="padding:8px">NOMINAL (Rp)</th>
</tr></thead><tbody>${rows}</tbody></table></body></html>`;

  const blob = new Blob([tableHTML], { type: 'application/vnd.ms-excel' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute('download', `Rekap_SPJ_Siap_Cair_${new Date().toISOString().split('T')[0]}.xls`);
  link.style.visibility = 'hidden';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
};

export const downloadExcelKendala = (dataToDownload) => {
  if (dataToDownload.length === 0) {
    alert('Tidak ada data untuk diunduh.');
    return;
  }

  const rows = dataToDownload.map((row, index) =>
    `<tr>
      <td class="text-center" style="padding:5px">${index + 1}</td>
      <td style="padding:5px">${row.id}</td>
      <td style="padding:5px">${row.kecamatan}</td>
      <td style="padding:5px">${row.sekolah}</td>
      <td class="text-center" style="padding:5px">${row.triwulan}</td>
      <td style="padding:5px">${row.rincian}</td>
      <td class="num" style="padding:5px">${row.nominal}</td>
      <td class="text-center" style="padding:5px;font-weight:bold;color:${row.status === 'Revisi' ? '#b91c1c' : '#c2410c'}">${row.status}</td>
      <td style="padding:5px">${row.catatan || '-'}</td>
    </tr>`
  ).join('');

  const tableHTML = `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40">
<head><meta charset="UTF-8"><style>.num{mso-number-format:"#\\,\\#\\#0";text-align:right}.text-center{text-align:center}</style></head>
<body><table border="1" style="border-collapse:collapse;font-family:Arial,sans-serif">
<thead><tr style="background-color:#dc2626;color:white;font-weight:bold">
<th style="padding:8px">NO</th><th style="padding:8px">ID SPJ</th><th style="padding:8px">KECAMATAN</th><th style="padding:8px">SEKOLAH</th>
<th style="padding:8px">TRIWULAN</th><th style="padding:8px">RINCIAN BELANJA</th><th style="padding:8px">NOMINAL (Rp)</th>
<th style="padding:8px">STATUS</th><th style="padding:8px">CATATAN / ALASAN</th>
</tr></thead><tbody>${rows}</tbody></table></body></html>`;

  const blob = new Blob([tableHTML], { type: 'application/vnd.ms-excel' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute('download', `Rekap_SPJ_Revisi_Tunda_${new Date().toISOString().split('T')[0]}.xls`);
  link.style.visibility = 'hidden';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
};
