/**
 * Setup.gs
 * Inisialisasi otomatis 5 tab Google Sheets beserta data awal jika masih kosong.
 */

function initSpreadsheet_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  if (!ss) {
    throw new Error('Spreadsheet aktif tidak ditemukan. Pastikan script terikat ke Google Spreadsheet.');
  }

  ensureSheetWithHeaders_(ss, SHEET_NAMES.TRANSAKSI, HEADERS.TRANSAKSI);

  var rekSheet = ensureSheetWithHeaders_(ss, SHEET_NAMES.REKENING, HEADERS.REKENING);
  ensureRekeningTypeColumn_(rekSheet);
  if (rekSheet.getLastRow() <= 1) {
    rekSheet.getRange(2, 1, 4, 6).setValues([
      ['REK-001', 'Tunai', 0, '#4A3222', 'Aktif', 'cash'],
      ['REK-002', 'BSI', 0, '#4D5D43', 'Aktif', 'bank'],
      ['REK-003', 'ShopeePay', 0, '#B86B3A', 'Aktif', 'ewallet'],
      ['REK-004', 'GoPay', 0, '#0F766E', 'Aktif', 'ewallet']
    ]);
  }

  var kanSheet = ensureSheetWithHeaders_(ss, SHEET_NAMES.KANTONG, HEADERS.KANTONG);
  ensureOptionalColumn_(kanSheet, 'Icon');
  if (kanSheet.getLastRow() <= 1) {
    kanSheet.getRange(2, 1, 4, 5).setValues([
      ['KAN-001', 'Makan & Jajan', 1500000, 'Aktif', 'utensils'],
      ['KAN-002', 'Tagihan & Rutin', 2000000, 'Aktif', 'receipt'],
      ['KAN-003', 'Transportasi', 500000, 'Aktif', 'car'],
      ['KAN-004', 'Sedekah & Sosial', 500000, 'Aktif', 'heart-handshake']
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
    var pinSalt = Utilities.getUuid() + Utilities.getUuid();
    setSheet.getRange(2, 1, 3, 2).setValues([
      ['PIN_HASH', hashPin_(DEFAULT_PIN, pinSalt)],
      ['PIN_SALT', pinSalt],
      ['THEME', 'light']
    ]);
  }

  var tabunganSheet = ensureSheetWithHeaders_(ss, SHEET_NAMES.TABUNGAN, HEADERS.TABUNGAN);
  ensureOptionalColumn_(tabunganSheet, 'Icon');
  ensureSheetWithHeaders_(ss, SHEET_NAMES.REMINDER, HEADERS.REMINDER);
}

function ensureOptionalColumn_(sheet, header) {
  var lastColumn = sheet.getLastColumn();
  if (lastColumn > 0) {
    var headers = sheet.getRange(1, 1, 1, lastColumn).getValues()[0];
    if (headers.indexOf(header) !== -1) return;
  }
  sheet.getRange(1, lastColumn + 1).setValue(header);
}

function ensureRekeningTypeColumn_(sheet) {
  var lastColumn = sheet.getLastColumn();
  if (lastColumn < 6) {
    sheet.getRange(1, 6).setValue(HEADERS.REKENING[5]);
  }
  var lastRow = sheet.getLastRow();
  if (lastRow < 2) return;

  var values = sheet.getRange(2, 1, lastRow - 1, 6).getValues();
  var hasMissingType = values.some(function(row) { return !row[5]; });
  if (!hasMissingType) return;
  var typeRange = sheet.getRange(2, 6, lastRow - 1, 1);
  var types = values.map(function(row) {
    return [row[5] || resolveAccountTypeByName_(row[1])];
  });
  typeRange.setValues(types);
}

function resolveAccountTypeByName_(name) {
  var value = String(name || '').toLowerCase();
  if (value.indexOf('tunai') !== -1 || value.indexOf('cash') !== -1) return 'cash';
  if (/(bibit|ajaib|bareksa|pluang|saham|reksadana|emas|investasi)/.test(value)) return 'investment';
  if (/(bsi|bca|mandiri|bri|bni|jago|bank)/.test(value)) return 'bank';
  if (/(shopeepay|gopay|ovo|dana|linkaja)/.test(value)) return 'ewallet';
  return 'other';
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
