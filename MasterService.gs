/**
 * MasterService.gs
 * CRUD Master Data: Rekening, Kantong, Kategori (soft-delete Aktif / Arsip).
 */

function saveRekening(item) {
  if (!item || !item.nama || !String(item.nama).trim()) {
    throw new Error('Nama rekening wajib diisi.');
  }
  var saldoAwal = Number(item.saldoAwal || 0);
  if (!isFinite(saldoAwal)) {
    throw new Error('Saldo awal tidak valid.');
  }
  var warna = String(item.warna || '#4A3222');
  var status = item.status === 'Arsip' ? 'Arsip' : 'Aktif';

  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var sheet = ss.getSheetByName(SHEET_NAMES.REKENING);
    var data = sheet.getDataRange().getValues();

    if (item.id) {
      for (var i = 1; i < data.length; i++) {
        if (String(data[i][0]) === String(item.id)) {
          var row = [String(item.id), String(item.nama).trim(), saldoAwal, warna, status];
          sheet.getRange(i + 1, 1, 1, 5).setValues([row]);
          return { success: true, item: { id: row[0], nama: row[1], saldoAwal: row[2], warna: row[3], status: row[4] } };
        }
      }
      throw new Error('Rekening tidak ditemukan.');
    } else {
      var newId = 'REK-' + Utilities.getUuid().slice(0, 6).toUpperCase();
      var newRow = [newId, String(item.nama).trim(), saldoAwal, warna, 'Aktif'];
      sheet.appendRow(newRow);
      return { success: true, item: { id: newRow[0], nama: newRow[1], saldoAwal: newRow[2], warna: newRow[3], status: newRow[4] } };
    }
  } finally {
    lock.releaseLock();
  }
}

function saveKantong(item) {
  if (!item || !item.nama || !String(item.nama).trim()) {
    throw new Error('Nama kantong wajib diisi.');
  }
  var budget = Number(item.budgetBulanan || 0);
  if (!isFinite(budget) || budget < 0) {
    throw new Error('Budget bulanan tidak valid.');
  }
  var status = item.status === 'Arsip' ? 'Arsip' : 'Aktif';

  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var sheet = ss.getSheetByName(SHEET_NAMES.KANTONG);
    var data = sheet.getDataRange().getValues();

    if (item.id) {
      for (var i = 1; i < data.length; i++) {
        if (String(data[i][0]) === String(item.id)) {
          var row = [String(item.id), String(item.nama).trim(), budget, status];
          sheet.getRange(i + 1, 1, 1, 4).setValues([row]);
          return { success: true, item: { id: row[0], nama: row[1], budgetBulanan: row[2], status: row[3] } };
        }
      }
      throw new Error('Kantong tidak ditemukan.');
    } else {
      var newId = 'KAN-' + Utilities.getUuid().slice(0, 6).toUpperCase();
      var newRow = [newId, String(item.nama).trim(), budget, 'Aktif'];
      sheet.appendRow(newRow);
      return { success: true, item: { id: newRow[0], nama: newRow[1], budgetBulanan: newRow[2], status: newRow[3] } };
    }
  } finally {
    lock.releaseLock();
  }
}

function saveKategori(item) {
  if (!item || !item.nama || !String(item.nama).trim()) {
    throw new Error('Nama kategori wajib diisi.');
  }
  if (item.tipe !== 'Masuk' && item.tipe !== 'Keluar') {
    throw new Error('Tipe kategori harus Masuk atau Keluar.');
  }
  var status = item.status === 'Arsip' ? 'Arsip' : 'Aktif';

  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var sheet = ss.getSheetByName(SHEET_NAMES.KATEGORI);
    var data = sheet.getDataRange().getValues();

    if (item.id) {
      for (var i = 1; i < data.length; i++) {
        if (String(data[i][0]) === String(item.id)) {
          var row = [String(item.id), String(item.nama).trim(), item.tipe, status];
          sheet.getRange(i + 1, 1, 1, 4).setValues([row]);
          return { success: true, item: { id: row[0], nama: row[1], tipe: row[2], status: row[3] } };
        }
      }
      throw new Error('Kategori tidak ditemukan.');
    } else {
      var newId = 'KAT-' + Utilities.getUuid().slice(0, 6).toUpperCase();
      var newRow = [newId, String(item.nama).trim(), item.tipe, 'Aktif'];
      sheet.appendRow(newRow);
      return { success: true, item: { id: newRow[0], nama: newRow[1], tipe: newRow[2], status: newRow[3] } };
    }
  } finally {
    lock.releaseLock();
  }
}

function saveThemePreference(theme) {
  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var sheet = ss.getSheetByName(SHEET_NAMES.PENGATURAN);
    var data = sheet.getDataRange().getValues();
    var val = theme === 'dark' ? 'dark' : 'light';
    for (var i = 1; i < data.length; i++) {
      if (data[i][0] === 'THEME') {
        sheet.getRange(i + 1, 2).setValue(val);
        return { success: true, theme: val };
      }
    }
    sheet.appendRow(['THEME', val]);
    return { success: true, theme: val };
  } finally {
    lock.releaseLock();
  }
}
