/**
 * TransactionService.gs
 * CRUD Transaksi dengan LockService dan presisi nominal tanpa pembulatan.
 */

function validateTransaction_(tx) {
  if (!tx || !tx.tipe) {
    throw new Error('Tipe transaksi wajib diisi.');
  }
  var nominal = Number(tx.nominal);
  if (!isFinite(nominal) || nominal <= 0) {
    throw new Error('Nominal harus berupa angka lebih besar dari 0.');
  }
  var biayaAdmin = Number(tx.biayaAdmin || 0);
  if (!isFinite(biayaAdmin) || biayaAdmin < 0) {
    throw new Error('Biaya admin tidak valid.');
  }
  if (!tx.tanggal) {
    throw new Error('Tanggal wajib diisi.');
  }

  if (tx.tipe === 'Masuk') {
    if (!tx.rekeningTujuan) throw new Error('Rekening tujuan wajib dipilih.');
    if (!tx.kategori) throw new Error('Kategori masuk wajib dipilih.');
  } else if (tx.tipe === 'Keluar') {
    if (!tx.rekeningAsal) throw new Error('Rekening asal wajib dipilih.');
    if (!tx.kantong) throw new Error('Kantong wajib dipilih untuk uang keluar.');
    if (!tx.kategori) throw new Error('Kategori keluar wajib dipilih.');
  } else if (tx.tipe === 'Transfer') {
    if (!tx.rekeningAsal) throw new Error('Rekening asal wajib dipilih.');
    if (!tx.rekeningTujuan) throw new Error('Rekening tujuan wajib dipilih.');
    if (tx.rekeningAsal === tx.rekeningTujuan) {
      throw new Error('Rekening asal dan rekening tujuan tidak boleh sama.');
    }
  } else {
    throw new Error('Tipe transaksi tidak dikenali.');
  }
}

function saveTransaction(tx) {
  validateTransaction_(tx);
  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    var ss = SpreadsheetApp.getActiveSpreadsheet();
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
      String(tx.keterangan || ''),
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

function updateTransaction(tx) {
  if (!tx || !tx.id) {
    throw new Error('ID transaksi tidak ditemukan.');
  }
  validateTransaction_(tx);

  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var sheet = ss.getSheetByName(SHEET_NAMES.TRANSAKSI);
    var data = sheet.getDataRange().getValues();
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
          String(tx.keterangan || ''),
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

function deleteTransaction(id) {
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
