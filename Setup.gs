/**
 * Setup.gs
 * Inisialisasi otomatis 5 tab Google Sheets beserta data awal jika masih kosong.
 */

function initSpreadsheet() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  if (!ss) {
    throw new Error('Spreadsheet aktif tidak ditemukan. Pastikan script terikat ke Google Spreadsheet.');
  }

  ensureSheetWithHeaders_(ss, SHEET_NAMES.TRANSAKSI, HEADERS.TRANSAKSI);

  var rekSheet = ensureSheetWithHeaders_(ss, SHEET_NAMES.REKENING, HEADERS.REKENING);
  if (rekSheet.getLastRow() <= 1) {
    rekSheet.getRange(2, 1, 4, 5).setValues([
      ['REK-001', 'Tunai', 0, '#4A3222', 'Aktif'],
      ['REK-002', 'BSI', 0, '#4D5D43', 'Aktif'],
      ['REK-003', 'ShopeePay', 0, '#B86B3A', 'Aktif'],
      ['REK-004', 'GoPay', 0, '#0F766E', 'Aktif']
    ]);
  }

  var kanSheet = ensureSheetWithHeaders_(ss, SHEET_NAMES.KANTONG, HEADERS.KANTONG);
  if (kanSheet.getLastRow() <= 1) {
    kanSheet.getRange(2, 1, 4, 4).setValues([
      ['KAN-001', 'Makan & Jajan', 1500000, 'Aktif'],
      ['KAN-002', 'Tagihan & Rutin', 2000000, 'Aktif'],
      ['KAN-003', 'Transportasi', 500000, 'Aktif'],
      ['KAN-004', 'Sedekah & Sosial', 500000, 'Aktif']
    ]);
  }

  var katSheet = ensureSheetWithHeaders_(ss, SHEET_NAMES.KATEGORI, HEADERS.KATEGORI);
  if (katSheet.getLastRow() <= 1) {
    katSheet.getRange(2, 1, 8, 4).setValues([
      ['KAT-001', 'Gaji', 'Masuk', 'Aktif'],
      ['KAT-002', 'Bonus / Hadiah', 'Masuk', 'Aktif'],
      ['KAT-003', 'Lainnya (Masuk)', 'Masuk', 'Aktif'],
      ['KAT-004', 'Makanan & Minuman', 'Keluar', 'Aktif'],
      ['KAT-005', 'Belanja Harian', 'Keluar', 'Aktif'],
      ['KAT-006', 'Transportasi', 'Keluar', 'Aktif'],
      ['KAT-007', 'Tagihan', 'Keluar', 'Aktif'],
      ['KAT-008', 'Sedekah', 'Keluar', 'Aktif']
    ]);
  }

  var setSheet = ensureSheetWithHeaders_(ss, SHEET_NAMES.PENGATURAN, HEADERS.PENGATURAN);
  if (setSheet.getLastRow() <= 1) {
    setSheet.getRange(2, 1, 2, 2).setValues([
      ['PIN_HASH', hashPin_(DEFAULT_PIN)],
      ['THEME', 'light']
    ]);
  }
}

function ensureSheetWithHeaders_(ss, sheetName, headers) {
  var sheet = ss.getSheetByName(sheetName);
  if (!sheet) {
    sheet = ss.insertSheet(sheetName);
  }
  if (sheet.getLastRow() === 0) {
    sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
    sheet.setFrozenRows(1);
  }
  return sheet;
}
