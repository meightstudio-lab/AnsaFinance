/**
 * MasterService.gs
 * CRUD Master Data: Rekening, Kantong, Kategori (soft-delete Aktif / Arsip).
 */

function saveRekening(item, sessionToken) {
  requireAuth_(sessionToken);
  if (!item || !item.nama || !String(item.nama).trim() || String(item.nama).length > 100) {
    throw new Error('Nama rekening wajib diisi.');
  }
  var saldoAwal = Number(item.saldoAwal || 0);
  if (!Number.isSafeInteger(saldoAwal)) {
    throw new Error('Saldo awal tidak valid.');
  }
  var warna = String(item.warna || '#4A3222');
  if (!/^#[0-9a-fA-F]{6}$/.test(warna)) throw new Error('Warna rekening tidak valid.');
  if (item.status && item.status !== 'Aktif' && item.status !== 'Arsip') throw new Error('Status rekening tidak valid.');
  var status = item.status === 'Arsip' ? 'Arsip' : 'Aktif';
  var type = item.type ? String(item.type) : resolveAccountTypeByName_(item.nama);
  if (ACCOUNT_TYPES.indexOf(type) === -1) {
    throw new Error('Tipe rekening tidak valid.');
  }

  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var sheet = ss.getSheetByName(SHEET_NAMES.REKENING);
    var data = sheet.getDataRange().getValues();

    if (item.id) {
      for (var i = 1; i < data.length; i++) {
        if (String(data[i][0]) === String(item.id)) {
          var row = [String(item.id), spreadsheetText_(item.nama, 100), saldoAwal, warna, status, type];
          sheet.getRange(i + 1, 1, 1, 6).setValues([row]);
          return { success: true, item: { id: row[0], nama: row[1], saldoAwal: row[2], warna: row[3], status: row[4], type: row[5] } };
        }
      }
      throw new Error('Rekening tidak ditemukan.');
    } else {
      var newId = 'REK-' + Utilities.getUuid().slice(0, 6).toUpperCase();
      var newRow = [newId, spreadsheetText_(item.nama, 100), saldoAwal, warna, 'Aktif', type];
      sheet.appendRow(newRow);
      return { success: true, item: { id: newRow[0], nama: newRow[1], saldoAwal: newRow[2], warna: newRow[3], status: newRow[4], type: newRow[5] } };
    }
  } finally {
    lock.releaseLock();
  }
}

function saveKantong(item, sessionToken) {
  requireAuth_(sessionToken);
  if (!item || !item.nama || !String(item.nama).trim() || String(item.nama).length > 100) {
    throw new Error('Nama kantong wajib diisi.');
  }
  var budget = Number(item.budgetBulanan || 0);
  if (!Number.isSafeInteger(budget) || budget < 0) {
    throw new Error('Budget bulanan tidak valid.');
  }
  if (item.status && item.status !== 'Aktif' && item.status !== 'Arsip') throw new Error('Status kantong tidak valid.');
  var status = item.status === 'Arsip' ? 'Arsip' : 'Aktif';
  var icon = validateIconSelection_(item.icon, ALLOWED_KANTONG_ICONS, 'Kantong');

  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    initSpreadsheet_();
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var sheet = ss.getSheetByName(SHEET_NAMES.KANTONG);
    var data = sheet.getDataRange().getValues();

    if (item.id) {
      for (var i = 1; i < data.length; i++) {
        if (String(data[i][0]) === String(item.id)) {
          var row = [String(item.id), spreadsheetText_(item.nama, 100), budget, status, icon];
          sheet.getRange(i + 1, 1, 1, 5).setValues([row]);
          return { success: true, item: { id: row[0], nama: row[1], budgetBulanan: row[2], status: row[3], icon: row[4] } };
        }
      }
      throw new Error('Kantong tidak ditemukan.');
    } else {
      var newId = 'KAN-' + Utilities.getUuid().slice(0, 6).toUpperCase();
      var newRow = [newId, spreadsheetText_(item.nama, 100), budget, 'Aktif', icon];
      sheet.appendRow(newRow);
      return { success: true, item: { id: newRow[0], nama: newRow[1], budgetBulanan: newRow[2], status: newRow[3], icon: newRow[4] } };
    }
  } finally {
    lock.releaseLock();
  }
}

function validateIconSelection_(value, allowedIcons, label) {
  var icon = String(value || '').trim();
  if (icon && allowedIcons.indexOf(icon) === -1) {
    throw new Error('Ikon ' + label + ' tidak valid.');
  }
  return icon;
}

function saveKategori(item, sessionToken) {
  requireAuth_(sessionToken);
  if (!item || !item.nama || !String(item.nama).trim() || String(item.nama).length > 100) {
    throw new Error('Nama kategori wajib diisi.');
  }
  if (item.tipe !== 'Masuk' && item.tipe !== 'Keluar') {
    throw new Error('Tipe kategori harus Masuk atau Keluar.');
  }
  if (item.status && item.status !== 'Aktif' && item.status !== 'Arsip') throw new Error('Status kategori tidak valid.');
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
          var row = [String(item.id), spreadsheetText_(item.nama, 100), item.tipe, status];
          sheet.getRange(i + 1, 1, 1, 4).setValues([row]);
          return { success: true, item: { id: row[0], nama: row[1], tipe: row[2], status: row[3] } };
        }
      }
      throw new Error('Kategori tidak ditemukan.');
    } else {
      var newId = 'KAT-' + Utilities.getUuid().slice(0, 6).toUpperCase();
      var newRow = [newId, spreadsheetText_(item.nama, 100), item.tipe, 'Aktif'];
      sheet.appendRow(newRow);
      return { success: true, item: { id: newRow[0], nama: newRow[1], tipe: newRow[2], status: newRow[3] } };
    }
  } finally {
    lock.releaseLock();
  }
}

function deleteMasterItem(kind, id, sessionToken) {
  requireAuth_(sessionToken);
  var configs = {
    rekening: { sheet: SHEET_NAMES.REKENING, label: 'Rekening', referenceColumns: [5, 6] },
    kantong: { sheet: SHEET_NAMES.KANTONG, label: 'Kantong', referenceColumns: [7] },
    kategori: { sheet: SHEET_NAMES.KATEGORI, label: 'Kategori', referenceColumns: [8] }
  };
  var normalizedKind = String(kind || '');
  var config = Object.prototype.hasOwnProperty.call(configs, normalizedKind) ? configs[normalizedKind] : null;
  var itemId = String(id || '').trim();
  if (!config || !itemId || itemId.length > 100) {
    throw new Error('Data yang akan dihapus tidak valid.');
  }

  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var masterSheet = ss.getSheetByName(config.sheet);
    var masterRows = masterSheet.getDataRange().getValues();
    var masterRowIndex = -1;
    for (var i = 1; i < masterRows.length; i++) {
      if (String(masterRows[i][0]) === itemId) {
        masterRowIndex = i + 1;
        break;
      }
    }
    if (masterRowIndex === -1) throw new Error(config.label + ' tidak ditemukan.');

    var transactionRows = ss.getSheetByName(SHEET_NAMES.TRANSAKSI).getDataRange().getValues();
    var references = 0;
    for (var j = 1; j < transactionRows.length; j++) {
      for (var k = 0; k < config.referenceColumns.length; k++) {
        if (String(transactionRows[j][config.referenceColumns[k]] || '') === itemId) {
          references++;
          break;
        }
      }
    }
    if (references) {
      throw new Error(config.label + ' masih digunakan oleh ' + references +
        ' transaksi. Arsipkan data ini agar riwayat dan saldo tetap aman.');
    }

    masterSheet.deleteRow(masterRowIndex);
    return { success: true, kind: normalizedKind, id: itemId };
  } finally {
    lock.releaseLock();
  }
}

function saveThemePreference(theme, sessionToken) {
  requireAuth_(sessionToken);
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

function saveTabungan(item, sessionToken) {
  requireAuth_(sessionToken);
  if (!item || !item.nama || !String(item.nama).trim() || String(item.nama).length > 100) {
    throw new Error('Nama tabungan wajib diisi.');
  }
  var targetNominal = Number(item.targetNominal || 0);
  var terkumpul = Number(item.terkumpul || 0);
  if (!Number.isSafeInteger(targetNominal) || targetNominal <= 0) {
    throw new Error('Target nominal harus lebih dari 0.');
  }
  if (!Number.isSafeInteger(terkumpul) || terkumpul < 0) {
    throw new Error('Nominal terkumpul tidak valid.');
  }
  var targetTanggal = String(item.targetTanggal || '');
  if (!isValidIsoDate_(targetTanggal)) throw new Error('Tanggal target tidak valid.');
  if (item.status && ['Aktif', 'Selesai', 'Arsip'].indexOf(item.status) === -1) throw new Error('Status tabungan tidak valid.');
  var status = item.status === 'Arsip' ? 'Arsip' : (item.status === 'Selesai' ? 'Selesai' : 'Aktif');
  var icon = validateIconSelection_(item.icon, ALLOWED_TABUNGAN_ICONS, 'Tabungan');

  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    initSpreadsheet_();
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var sheet = ss.getSheetByName(SHEET_NAMES.TABUNGAN);
    var data = sheet.getDataRange().getValues();

    if (item.id) {
      for (var i = 1; i < data.length; i++) {
        if (String(data[i][0]) === String(item.id)) {
          var row = [String(item.id), spreadsheetText_(item.nama, 100), targetNominal, terkumpul, targetTanggal, status, icon];
          sheet.getRange(i + 1, 1, 1, 7).setValues([row]);
          return {
            success: true,
            item: { id: row[0], nama: row[1], targetNominal: row[2], terkumpul: row[3], targetTanggal: row[4], status: row[5], icon: row[6] }
          };
        }
      }
      throw new Error('Tabungan tidak ditemukan.');
    } else {
      var newId = 'TAB-' + Utilities.getUuid().slice(0, 6).toUpperCase();
      var newRow = [newId, spreadsheetText_(item.nama, 100), targetNominal, terkumpul, targetTanggal, status, icon];
      sheet.appendRow(newRow);
      return {
        success: true,
        item: { id: newRow[0], nama: newRow[1], targetNominal: newRow[2], terkumpul: newRow[3], targetTanggal: newRow[4], status: newRow[5], icon: newRow[6] }
      };
    }
  } finally {
    lock.releaseLock();
  }
}

function deleteTabungan(id, sessionToken) {
  requireAuth_(sessionToken);
  var itemId = String(id || '').trim();
  if (!itemId || itemId.length > 100) throw new Error('ID tabungan tidak valid.');

  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    initSpreadsheet_();
    var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_NAMES.TABUNGAN);
    var rows = sheet.getDataRange().getValues();
    for (var i = 1; i < rows.length; i++) {
      if (String(rows[i][0]) === itemId) {
        sheet.deleteRow(i + 1);
        return { success: true, id: itemId };
      }
    }
    throw new Error('Tabungan tidak ditemukan.');
  } finally {
    lock.releaseLock();
  }
}

function saveReminder(item, sessionToken) {
  requireAuth_(sessionToken);
  if (!item || !item.judul || !String(item.judul).trim() || String(item.judul).length > 120) {
    throw new Error('Judul reminder wajib diisi.');
  }
  if (!isValidIsoDate_(item.tanggalMulai)) throw new Error('Tanggal mulai tidak valid.');
  var nominal = Number(item.nominal || 0);
  if (!Number.isSafeInteger(nominal) || nominal < 0) {
    throw new Error('Nominal reminder tidak valid.');
  }
  var tipe = String(item.tipe || 'Pengeluaran');
  var pengulangan = String(item.pengulangan || 'Sekali');
  var tanggalSelesai = String(item.tanggalSelesai || '');
  if (['Pengeluaran', 'Pemasukan', 'Lainnya'].indexOf(tipe) === -1) throw new Error('Tipe reminder tidak valid.');
  if (['Sekali', 'Harian', 'Mingguan', 'Kustom'].indexOf(pengulangan) === -1) throw new Error('Pengulangan reminder tidak valid.');
  if (tanggalSelesai && !isValidIsoDate_(tanggalSelesai)) throw new Error('Tanggal selesai tidak valid.');
  if (pengulangan === 'Kustom' && !tanggalSelesai) throw new Error('Tanggal selesai wajib untuk pengulangan kustom.');
  if (tanggalSelesai && tanggalSelesai < item.tanggalMulai) throw new Error('Tanggal selesai tidak boleh sebelum tanggal mulai.');
  var keterangan = String(item.keterangan || '');
  if (keterangan.length > 500) throw new Error('Keterangan maksimal 500 karakter.');
  if (item.status && item.status !== 'Aktif' && item.status !== 'Selesai') throw new Error('Status reminder tidak valid.');
  var status = item.status === 'Selesai' ? 'Selesai' : 'Aktif';

  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var sheet = ss.getSheetByName(SHEET_NAMES.REMINDER);
    var data = sheet.getDataRange().getValues();

    if (item.id) {
      for (var i = 1; i < data.length; i++) {
        if (String(data[i][0]) === String(item.id)) {
          var row = [String(item.id), spreadsheetText_(item.judul, 120), tipe, nominal, String(item.tanggalMulai), pengulangan, tanggalSelesai, spreadsheetText_(keterangan, 500), status];
          sheet.getRange(i + 1, 1, 1, 9).setValues([row]);
          return {
            success: true,
            item: {
              id: row[0], judul: row[1], tipe: row[2], nominal: row[3],
              tanggalMulai: row[4], pengulangan: row[5], tanggalSelesai: row[6],
              keterangan: row[7], status: row[8]
            }
          };
        }
      }
      throw new Error('Reminder tidak ditemukan.');
    } else {
      var newId = 'REM-' + Utilities.getUuid().slice(0, 6).toUpperCase();
      var newRow = [newId, spreadsheetText_(item.judul, 120), tipe, nominal, String(item.tanggalMulai), pengulangan, tanggalSelesai, spreadsheetText_(keterangan, 500), status];
      sheet.appendRow(newRow);
      return {
        success: true,
        item: {
          id: newRow[0], judul: newRow[1], tipe: newRow[2], nominal: newRow[3],
          tanggalMulai: newRow[4], pengulangan: newRow[5], tanggalSelesai: newRow[6],
          keterangan: newRow[7], status: newRow[8]
        }
      };
    }
  } finally {
    lock.releaseLock();
  }
}

function deleteReminder(id, sessionToken) {
  requireAuth_(sessionToken);
  if (!id) throw new Error('ID reminder wajib diisi.');
  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var sheet = ss.getSheetByName(SHEET_NAMES.REMINDER);
    var data = sheet.getDataRange().getValues();
    for (var i = 1; i < data.length; i++) {
      if (String(data[i][0]) === String(id)) {
        sheet.deleteRow(i + 1);
        return { success: true, id: id };
      }
    }
    throw new Error('Reminder tidak ditemukan.');
  } finally {
    lock.releaseLock();
  }
}
