/**
 * Code.gs
 * Entry point Web App Google Apps Script, modular include(), dan getAppState().
 */

function doGet() {
  return HtmlService.createTemplateFromFile('Index')
    .evaluate()
    .setTitle('ANSA Finance — Catatan Keuangan')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

function include(filename) {
  return HtmlService.createHtmlOutputFromFile(filename).getContent();
}

function getAppState() {
  initSpreadsheet();
  var ss = SpreadsheetApp.getActiveSpreadsheet();

  var transaksiRows = ss.getSheetByName(SHEET_NAMES.TRANSAKSI).getDataRange().getValues();
  var transaksi = [];
  for (var i = 1; i < transaksiRows.length; i++) {
    var r = transaksiRows[i];
    if (!r[0]) continue;
    var tgl = r[1];
    if (tgl instanceof Date) {
      tgl = Utilities.formatDate(tgl, Session.getScriptTimeZone(), 'yyyy-MM-dd');
    } else {
      tgl = String(tgl).slice(0, 10);
    }
    transaksi.push({
      id: String(r[0]),
      tanggal: tgl,
      tipe: String(r[2]),
      nominal: Number(r[3]),
      biayaAdmin: Number(r[4] || 0),
      rekeningAsal: String(r[5] || ''),
      rekeningTujuan: String(r[6] || ''),
      kantong: String(r[7] || ''),
      kategori: String(r[8] || ''),
      keterangan: String(r[9] || ''),
      createdAt: String(r[10] || ''),
      updatedAt: String(r[11] || '')
    });
  }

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
      status: String(rr[4] || 'Aktif')
    });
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
      status: String(kr[3] || 'Aktif')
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

  return {
    transaksi: transaksi,
    rekening: rekening,
    kantong: kantong,
    kategori: kategori,
    colorPresets: COLOR_PRESETS,
    theme: theme
  };
}
