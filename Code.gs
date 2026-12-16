/**
 * Code.gs
 * Entry point Web App Google Apps Script, modular include(), dan getAppState().
 */

function doGet(e) {
  if (e && e.parameter && e.parameter.asset === 'manifest') {
    return ContentService.createTextOutput(JSON.stringify(getPwaManifest_()))
      .setMimeType(ContentService.MimeType.JSON);
  }
  return HtmlService.createTemplateFromFile('Index')
    .evaluate()
    .setTitle('ANSA Finance — Catatan Keuangan')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.DEFAULT);
}

function doPost(e) {
  try {
    var contents = e && e.postData ? String(e.postData.contents || '') : '';
    if (!contents || contents.length > 100000) {
      throw new Error('Permintaan kosong atau terlalu besar.');
    }

    var request = JSON.parse(contents);
    var result = dispatchApiRequest_(request);
    if (isAppStateMutationAction_(request.action) && (!result || result.success !== false)) {
      invalidateAppStateCache_();
    }
    return apiJsonOutput_({ ok: true, result: result });
  } catch (error) {
    return apiJsonOutput_({
      ok: false,
      error: { message: error && error.message ? String(error.message) : 'Permintaan gagal.' }
    });
  }
}

function isAppStateMutationAction_(action) {
  return [
    'saveThemePreference', 'saveTransaction', 'updateTransaction', 'deleteTransaction',
    'deleteMasterItem', 'saveRekening', 'saveKantong', 'saveKategori', 'changePin',
    'saveTabungan', 'deleteTabungan', 'saveReminder', 'deleteReminder'
  ].indexOf(action) !== -1;
}

function invalidateAppStateCache_() {
  try {
    CacheService.getScriptCache().remove('ANSA_APP_STATE_DASHBOARD_V1');
  } catch (error) {
    console.warn('Dashboard cache tidak dapat dibatalkan:', error);
  }
}

function apiJsonOutput_(value) {
  return ContentService.createTextOutput(JSON.stringify(value))
    .setMimeType(ContentService.MimeType.JSON);
}

function dispatchApiRequest_(request) {
  if (!request || typeof request !== 'object' || Array.isArray(request)) {
    throw new Error('Format permintaan tidak valid.');
  }
  if (typeof request.action !== 'string' || request.action.length > 60) {
    throw new Error('Aksi permintaan tidak valid.');
  }

  var payload = request.payload == null ? {} : request.payload;
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    throw new Error('Payload permintaan tidak valid.');
  }
  var token = request.token == null ? '' : String(request.token);
  if (token.length > 200) throw new Error('Token sesi tidak valid.');

  switch (request.action) {
    case 'verifyPin':
      return verifyPin(payload.pin, payload.includeAppState === true);
    case 'revokeSession':
      return revokeSession(token);
    case 'getAppState':
      return getAppState(token, payload.dashboardOnly === true);
    case 'getTransactionsPage':
      return getTransactionsPage(token, payload.offset, payload.limit);
    case 'getAllTransactions':
      return getAllTransactions(token);
    case 'saveThemePreference':
      return saveThemePreference(payload.theme, token);
    case 'saveTransaction':
      return saveTransaction(payload.transaction, token);
    case 'updateTransaction':
      return updateTransaction(payload.transaction, token);
    case 'deleteTransaction':
      return deleteTransaction(payload.id, token);
    case 'deleteMasterItem':
      return deleteMasterItem(payload.kind, payload.id, token);
    case 'saveRekening':
      return saveRekening(payload.item, token);
    case 'saveKantong':
      return saveKantong(payload.item, token);
    case 'saveKategori':
      return saveKategori(payload.item, token);
    case 'changePin':
      return changePin(payload.oldPin, payload.newPin, token);
    case 'saveTabungan':
      return saveTabungan(payload.item, token);
    case 'deleteTabungan':
      return deleteTabungan(payload.id, token);
    case 'saveReminder':
      return saveReminder(payload.item, token);
    case 'deleteReminder':
      return deleteReminder(payload.id, token);
    default:
      throw new Error('Aksi API tidak dikenal.');
  }
}

function include_(filename) {
  return HtmlService.createHtmlOutputFromFile(filename).getContent();
}

function getAppState(sessionToken, dashboardOnly) {
  requireAuth_(sessionToken);
  initSpreadsheet_();
  var dashboardCacheKey = 'ANSA_APP_STATE_DASHBOARD_V1';
  var dashboardCache = dashboardOnly ? CacheService.getScriptCache() : null;
  if (dashboardCache) {
    try {
      var cachedState = dashboardCache.get(dashboardCacheKey);
      if (cachedState) {
        return JSON.parse(cachedState);
      }
    } catch (error) {
      console.warn('Dashboard cache tidak dapat dibaca:', error);
      try {
        dashboardCache.remove(dashboardCacheKey);
      } catch (removeError) {
        console.warn('Dashboard cache tidak dapat dihapus:', removeError);
      }
    }
  }
  var ss = SpreadsheetApp.getActiveSpreadsheet();

  var rekRows = ss.getSheetByName(SHEET_NAMES.REKENING).getDataRange().getValues();
  var rekening = [];
  for (var j = 1; j < rekRows.length; j++) {
    var rr = rekRows[j];
    if (!rr[0]) continue;
    rekening.push({
      id: String(rr[0]),
      nama: String(rr[1]),
      saldoAwal: Number(rr[2] || 0),
      warna: String(rr[3] || '#4A3222'),
      status: String(rr[4] || 'Aktif'),
      type: String(rr[5] || '')
    });
  }

  var todayIso = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd');
  var sevenDaysStart = new Date();
  sevenDaysStart.setDate(sevenDaysStart.getDate() - 6);
  var sevenDaysStartIso = Utilities.formatDate(sevenDaysStart, Session.getScriptTimeZone(), 'yyyy-MM-dd');
  var monthPrefix = todayIso.slice(0, 7);
  var dashboardSummary = dashboardOnly ? {
    transactionCount: 0,
    balances: {},
    monthlyPocketSpending: {},
    rangeTotals: {
      today: { Masuk: 0, Keluar: 0 },
      '7days': { Masuk: 0, Keluar: 0 },
      month: { Masuk: 0, Keluar: 0 }
    },
    recentTransactions: []
  } : null;
  if (dashboardSummary) {
    rekening.forEach(function(account) {
      dashboardSummary.balances[account.id] = account.saldoAwal;
    });
  }

  var transaksiRows = ss.getSheetByName(SHEET_NAMES.TRANSAKSI).getDataRange().getValues();
  var transaksi = [];
  for (var i = 1; i < transaksiRows.length; i++) {
    var r = transaksiRows[i];
    if (!r[0]) continue;
    if (dashboardSummary) {
      dashboardSummary.transactionCount++;
      var type = String(r[2]);
      var amount = Number(r[3] || 0);
      var fee = Number(r[4] || 0);
      var sourceId = String(r[5] || '');
      var destinationId = String(r[6] || '');
      var pocketId = String(r[7] || '');
      var dateIso = transactionDateToIso_(r[1]);

      if (type === 'Masuk' && Object.prototype.hasOwnProperty.call(dashboardSummary.balances, destinationId)) {
        dashboardSummary.balances[destinationId] += amount;
      } else if (type === 'Keluar' && Object.prototype.hasOwnProperty.call(dashboardSummary.balances, sourceId)) {
        dashboardSummary.balances[sourceId] -= amount;
      } else if (type === 'Transfer') {
        if (Object.prototype.hasOwnProperty.call(dashboardSummary.balances, sourceId)) {
          dashboardSummary.balances[sourceId] -= amount + fee;
        }
        if (Object.prototype.hasOwnProperty.call(dashboardSummary.balances, destinationId)) {
          dashboardSummary.balances[destinationId] += amount;
        }
      }

      if (type === 'Keluar' && dateIso.slice(0, 7) === monthPrefix) {
        dashboardSummary.monthlyPocketSpending[pocketId] =
          (dashboardSummary.monthlyPocketSpending[pocketId] || 0) + amount;
      }
      if (type === 'Masuk' || type === 'Keluar') {
        if (dateIso === todayIso) dashboardSummary.rangeTotals.today[type] += amount;
        if (dateIso >= sevenDaysStartIso && dateIso <= todayIso) dashboardSummary.rangeTotals['7days'][type] += amount;
        if (dateIso.slice(0, 7) === monthPrefix) dashboardSummary.rangeTotals.month[type] += amount;
      }

      var candidate = transactionFromSheetRow_(r);
      dashboardSummary.recentTransactions.push(candidate);
      dashboardSummary.recentTransactions.sort(compareTransactionsNewest_);
      if (dashboardSummary.recentTransactions.length > 3) dashboardSummary.recentTransactions.pop();
    } else {
      transaksi.push(transactionFromSheetRow_(r));
    }
  }

  var kanRows = ss.getSheetByName(SHEET_NAMES.KANTONG).getDataRange().getValues();
  var kantong = [];
  for (var k = 1; k < kanRows.length; k++) {
    var kr = kanRows[k];
    if (!kr[0]) continue;
    kantong.push({
      id: String(kr[0]),
      nama: String(kr[1]),
      budgetBulanan: Number(kr[2] || 0),
      status: String(kr[3] || 'Aktif'),
      icon: String(kr[4] || '')
    });
  }

  var katRows = ss.getSheetByName(SHEET_NAMES.KATEGORI).getDataRange().getValues();
  var kategori = [];
  for (var m = 1; m < katRows.length; m++) {
    var ktr = katRows[m];
    if (!ktr[0]) continue;
    kategori.push({
      id: String(ktr[0]),
      nama: String(ktr[1]),
      tipe: String(ktr[2]),
      status: String(ktr[3] || 'Aktif')
    });
  }

  var setRows = ss.getSheetByName(SHEET_NAMES.PENGATURAN).getDataRange().getValues();
  var theme = 'light';
  for (var s = 1; s < setRows.length; s++) {
    if (setRows[s][0] === 'THEME') {
      theme = String(setRows[s][1] || 'light');
      break;
    }
  }

  var tabRows = ss.getSheetByName(SHEET_NAMES.TABUNGAN).getDataRange().getValues();
  var tabungan = [];
  for (var t = 1; t < tabRows.length; t++) {
    var tr = tabRows[t];
    if (!tr[0]) continue;
    var tDate = tr[4];
    if (tDate instanceof Date) {
      tDate = Utilities.formatDate(tDate, Session.getScriptTimeZone(), 'yyyy-MM-dd');
    } else {
      tDate = String(tDate || '').slice(0, 10);
    }
    tabungan.push({
      id: String(tr[0]),
      nama: String(tr[1]),
      targetNominal: Number(tr[2] || 0),
      terkumpul: Number(tr[3] || 0),
      targetTanggal: tDate,
      status: String(tr[5] || 'Aktif'),
      icon: String(tr[6] || '')
    });
  }

  var remRows = ss.getSheetByName(SHEET_NAMES.REMINDER).getDataRange().getValues();
  var reminder = [];
  for (var rm = 1; rm < remRows.length; rm++) {
    var rmr = remRows[rm];
    if (!rmr[0]) continue;
    var startD = rmr[4];
    if (startD instanceof Date) {
      startD = Utilities.formatDate(startD, Session.getScriptTimeZone(), 'yyyy-MM-dd');
    } else {
      startD = String(startD || '').slice(0, 10);
    }
    var endD = rmr[6];
    if (endD instanceof Date) {
      endD = Utilities.formatDate(endD, Session.getScriptTimeZone(), 'yyyy-MM-dd');
    } else {
      endD = String(endD || '').slice(0, 10);
    }
    reminder.push({
      id: String(rmr[0]),
      judul: String(rmr[1]),
      tipe: String(rmr[2] || 'Pengeluaran'),
      nominal: Number(rmr[3] || 0),
      tanggalMulai: startD,
      pengulangan: String(rmr[5] || 'Sekali'),
      tanggalSelesai: endD,
      keterangan: String(rmr[7] || ''),
      status: String(rmr[8] || 'Aktif')
    });
  }

  var result = {
    transaksi: dashboardSummary ? dashboardSummary.recentTransactions : transaksi,
    rekening: rekening,
    kantong: kantong,
    kategori: kategori,
    tabungan: tabungan,
    reminder: reminder,
    colorPresets: COLOR_PRESETS,
    theme: theme
  };
  if (dashboardSummary) {
    delete dashboardSummary.recentTransactions;
    result.dashboardSummary = dashboardSummary;
  }
  if (dashboardCache) {
    var cachedJson = JSON.stringify(result);
    if (Utilities.newBlob(cachedJson).getBytes().length <= 95000) {
      try {
        dashboardCache.put(dashboardCacheKey, cachedJson, 300);
      } catch (error) {
        console.warn('Dashboard cache tidak dapat disimpan:', error);
      }
    }
  }
  return result;
}

function transactionDateToIso_(value) {
  if (value instanceof Date) {
    return Utilities.formatDate(value, Session.getScriptTimeZone(), 'yyyy-MM-dd');
  }
  return String(value || '').slice(0, 10);
}

function transactionFromSheetRow_(row) {
  return {
    id: String(row[0]),
    tanggal: transactionDateToIso_(row[1]),
    tipe: String(row[2]),
    nominal: Number(row[3]),
    biayaAdmin: Number(row[4] || 0),
    rekeningAsal: String(row[5] || ''),
    rekeningTujuan: String(row[6] || ''),
    kantong: String(row[7] || ''),
    kategori: String(row[8] || ''),
    keterangan: String(row[9] || ''),
    createdAt: String(row[10] || ''),
    updatedAt: String(row[11] || '')
  };
}

function compareTransactionsNewest_(a, b) {
  return b.tanggal.localeCompare(a.tanggal) || b.createdAt.localeCompare(a.createdAt);
}

function getTransactionsPage(sessionToken, offset, limit) {
  requireAuth_(sessionToken);
  initSpreadsheet_();
  var safeOffset = Number(offset);
  var pageSize = Number(limit);
  if (!Number.isInteger(safeOffset) || safeOffset < 0) throw new Error('Offset riwayat tidak valid.');
  if (!Number.isInteger(pageSize) || pageSize < 1 || pageSize > 100) throw new Error('Ukuran halaman riwayat tidak valid.');

  var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_NAMES.TRANSAKSI);
  var lastRow = sheet.getLastRow();
  var availableRows = Math.max(0, lastRow - 1);
  var rowCount = Math.min(pageSize, Math.max(0, availableRows - safeOffset));
  if (!rowCount) {
    return { transactions: [], nextOffset: safeOffset, hasMore: false, totalRows: availableRows };
  }

  var endRow = lastRow - safeOffset;
  var startRow = endRow - rowCount + 1;
  var rows = sheet.getRange(startRow, 1, rowCount, 12).getValues();
  var transactions = [];
  for (var i = rows.length - 1; i >= 0; i--) {
    if (rows[i][0]) transactions.push(transactionFromSheetRow_(rows[i]));
  }
  var nextOffset = safeOffset + rowCount;
  return {
    transactions: transactions,
    nextOffset: nextOffset,
    hasMore: nextOffset < availableRows,
    totalRows: availableRows
  };
}

function getAllTransactions(sessionToken) {
  requireAuth_(sessionToken);
  initSpreadsheet_();
  var rows = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_NAMES.TRANSAKSI).getDataRange().getValues();
  var transactions = [];
  for (var i = 1; i < rows.length; i++) {
    if (rows[i][0]) transactions.push(transactionFromSheetRow_(rows[i]));
  }
  return transactions;
}
