/**
 * TransactionService.gs
 * CRUD Transaksi dengan LockService dan presisi nominal tanpa pembulatan.
 */

function validateTransaction_(tx, ss, excludeTransactionId) {
  if (!tx || ['Masuk', 'Keluar', 'Transfer'].indexOf(tx.tipe) === -1) {
    throw new Error('Tipe transaksi tidak dikenali.');
  }
  var nominal = Number(tx.nominal);
  if (!Number.isSafeInteger(nominal) || nominal <= 0) {
    throw new Error('Nominal harus berupa bilangan Rupiah bulat lebih besar dari 0.');
  }
  var biayaAdmin = Number(tx.biayaAdmin || 0);
  if (!Number.isSafeInteger(biayaAdmin) || biayaAdmin < 0 || !Number.isSafeInteger(nominal + biayaAdmin)) {
    throw new Error('Biaya admin harus berupa bilangan Rupiah bulat 0 atau lebih.');
  }
  if (!isValidIsoDate_(tx.tanggal)) throw new Error('Tanggal transaksi tidak valid.');
  if (String(tx.keterangan || '').length > 500) throw new Error('Keterangan maksimal 500 karakter.');

  var accounts = ss.getSheetByName(SHEET_NAMES.REKENING).getDataRange().getValues();
  var categories = ss.getSheetByName(SHEET_NAMES.KATEGORI).getDataRange().getValues();
  var pockets = ss.getSheetByName(SHEET_NAMES.KANTONG).getDataRange().getValues();
  var accountIds = Object.create(null);
  var balances = Object.create(null);
  for (var i = 1; i < accounts.length; i++) {
    if (!accounts[i][0]) continue;
    var accountId = String(accounts[i][0]);
    accountIds[accountId] = accounts[i][4] === 'Aktif';
    balances[accountId] = Number(accounts[i][2] || 0);
    if (!Number.isSafeInteger(balances[accountId])) throw new Error('Saldo awal rekening tidak valid.');
  }

  if (tx.tipe === 'Masuk') {
    requireActiveReference_(accountIds, tx.rekeningTujuan, 'Rekening tujuan');
    requireActiveMasterItem_(categories, tx.kategori, 'Kategori', 'Masuk');
  } else if (tx.tipe === 'Keluar') {
    requireActiveReference_(accountIds, tx.rekeningAsal, 'Rekening asal');
    requireActiveMasterItem_(categories, tx.kategori, 'Kategori', 'Keluar');
    requireActiveMasterItem_(pockets, tx.kantong, 'Kantong');
  } else {
    requireActiveReference_(accountIds, tx.rekeningAsal, 'Rekening asal');
    requireActiveReference_(accountIds, tx.rekeningTujuan, 'Rekening tujuan');
    if (tx.rekeningAsal === tx.rekeningTujuan) {
      throw new Error('Rekening asal dan rekening tujuan tidak boleh sama.');
    }
  }

  var transactions = ss.getSheetByName(SHEET_NAMES.TRANSAKSI).getDataRange().getValues();
  for (var j = 1; j < transactions.length; j++) {
    var row = transactions[j];
    if (!row[0] || String(row[0]) === String(excludeTransactionId || '')) continue;
    var amount = Number(row[3] || 0);
    var fee = Number(row[4] || 0);
    if (row[2] === 'Masuk' && Object.prototype.hasOwnProperty.call(balances, row[6])) {
      balances[row[6]] += amount;
    } else if (row[2] === 'Keluar' && Object.prototype.hasOwnProperty.call(balances, row[5])) {
      balances[row[5]] -= amount;
    } else if (row[2] === 'Transfer') {
      if (Object.prototype.hasOwnProperty.call(balances, row[5])) balances[row[5]] -= amount + fee;
      if (Object.prototype.hasOwnProperty.call(balances, row[6])) balances[row[6]] += amount;
    }
  }
  Object.keys(balances).forEach(function(accountId) {
    if (!Number.isSafeInteger(balances[accountId])) throw new Error('Saldo rekening melebihi batas angka yang aman.');
  });
  if (tx.tipe === 'Transfer' && balances[tx.rekeningAsal] < nominal + biayaAdmin) {
    throw new Error('Saldo rekening asal tidak cukup untuk transfer dan biaya admin.');
  }
}

function isValidIsoDate_(value) {
  var text = String(value || '');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) return false;
  var date = new Date(text + 'T00:00:00Z');
  return !isNaN(date.getTime()) && date.toISOString().slice(0, 10) === text;
}

function requireActiveReference_(accountIds, id, label) {
  var key = String(id || '');
  if (!key || !Object.prototype.hasOwnProperty.call(accountIds, key)) {
    throw new Error(label + ' tidak ditemukan.');
  }
  if (!accountIds[key]) throw new Error(label + ' tidak aktif.');
}

function requireActiveMasterItem_(rows, id, label, expectedType) {
  var key = String(id || '');
  for (var i = 1; i < rows.length; i++) {
    if (String(rows[i][0]) !== key) continue;
    if (rows[i][3] !== 'Aktif') throw new Error(label + ' tidak aktif.');
    if (expectedType && rows[i][2] !== expectedType) throw new Error(label + ' tidak sesuai tipe transaksi.');
    return;
  }
  throw new Error(label + ' tidak ditemukan.');
}

function saveTransaction(tx, sessionToken) {
  requireAuth_(sessionToken);
  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    validateTransaction_(tx, ss);
    var sheet = ss.getSheetByName(SHEET_NAMES.TRANSAKSI);
    var now = new Date().toISOString();
    var id = 'TRX-' + Utilities.getUuid().slice(0, 8).toUpperCase();

    var row = [
      id,
      String(tx.tanggal),
      String(tx.tipe),
      Number(tx.nominal),
      tx.tipe === 'Transfer' ? Number(tx.biayaAdmin || 0) : 0,
      tx.tipe === 'Masuk' ? '' : String(tx.rekeningAsal || ''),
      tx.tipe === 'Keluar' ? '' : String(tx.rekeningTujuan || ''),
      tx.tipe === 'Keluar' ? String(tx.kantong || '') : '',
      tx.tipe === 'Transfer' ? '' : String(tx.kategori || ''),
      spreadsheetText_(tx.keterangan || '', 500),
      now,
      now
    ];

    sheet.appendRow(row);
    return {
      success: true,
      transaction: {
        id: row[0],
        tanggal: row[1],
        tipe: row[2],
        nominal: row[3],
        biayaAdmin: row[4],
        rekeningAsal: row[5],
        rekeningTujuan: row[6],
        kantong: row[7],
        kategori: row[8],
        keterangan: row[9],
        createdAt: row[10],
        updatedAt: row[11]
      }
    };
  } finally {
    lock.releaseLock();
  }
}

function updateTransaction(tx, sessionToken) {
  requireAuth_(sessionToken);
  if (!tx || !tx.id) {
    throw new Error('ID transaksi tidak ditemukan.');
  }

  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var sheet = ss.getSheetByName(SHEET_NAMES.TRANSAKSI);
    var data = sheet.getDataRange().getValues();
    validateTransaction_(tx, ss, tx.id);
    var now = new Date().toISOString();

    for (var i = 1; i < data.length; i++) {
      if (String(data[i][0]) === String(tx.id)) {
        var createdAt = data[i][10] || now;
        var updatedRow = [
          String(tx.id),
          String(tx.tanggal),
          String(tx.tipe),
          Number(tx.nominal),
          tx.tipe === 'Transfer' ? Number(tx.biayaAdmin || 0) : 0,
          tx.tipe === 'Masuk' ? '' : String(tx.rekeningAsal || ''),
          tx.tipe === 'Keluar' ? '' : String(tx.rekeningTujuan || ''),
          tx.tipe === 'Keluar' ? String(tx.kantong || '') : '',
          tx.tipe === 'Transfer' ? '' : String(tx.kategori || ''),
          spreadsheetText_(tx.keterangan || '', 500),
          createdAt,
          now
        ];
        sheet.getRange(i + 1, 1, 1, updatedRow.length).setValues([updatedRow]);
        return {
          success: true,
          transaction: {
            id: updatedRow[0],
            tanggal: updatedRow[1],
            tipe: updatedRow[2],
            nominal: updatedRow[3],
            biayaAdmin: updatedRow[4],
            rekeningAsal: updatedRow[5],
            rekeningTujuan: updatedRow[6],
            kantong: updatedRow[7],
            kategori: updatedRow[8],
            keterangan: updatedRow[9],
            createdAt: updatedRow[10],
            updatedAt: updatedRow[11]
          }
        };
      }
    }
    throw new Error('Transaksi tidak ditemukan.');
  } finally {
    lock.releaseLock();
  }
}

function deleteTransaction(id, sessionToken) {
  requireAuth_(sessionToken);
  if (!id) {
    throw new Error('ID transaksi wajib diisi.');
  }
  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var sheet = ss.getSheetByName(SHEET_NAMES.TRANSAKSI);
    var data = sheet.getDataRange().getValues();
    for (var i = 1; i < data.length; i++) {
      if (String(data[i][0]) === String(id)) {
        sheet.deleteRow(i + 1);
        return { success: true, id: id };
      }
    }
    throw new Error('Transaksi tidak ditemukan.');
  } finally {
    lock.releaseLock();
  }
}
