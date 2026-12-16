/**
 * Auth.gs
 * Hashing PIN (SHA-256), verifikasi PIN, dan ubah PIN.
 */

function hashPin_(pin) {
  var rawHash = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, String(pin));
  var hex = '';
  for (var i = 0; i < rawHash.length; i++) {
    var b = rawHash[i];
    if (b < 0) b += 256;
    var str = b.toString(16);
    if (str.length === 1) str = '0' + str;
    hex += str;
  }
  return hex;
}

function verifyPin(pin) {
  if (!pin || !/^\d{4,6}$/.test(String(pin))) {
    return { success: false, message: 'PIN harus berupa 4–6 digit angka.' };
  }
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName(SHEET_NAMES.PENGATURAN);
  if (!sheet) {
    initSpreadsheet();
    sheet = ss.getSheetByName(SHEET_NAMES.PENGATURAN);
  }
  var data = sheet.getDataRange().getValues();
  var storedHash = '';
  for (var i = 1; i < data.length; i++) {
    if (data[i][0] === 'PIN_HASH') {
      storedHash = String(data[i][1]);
      break;
    }
  }
  if (!storedHash) {
    return { success: false, message: 'PIN belum dikonfigurasi.' };
  }
  if (hashPin_(pin) === storedHash) {
    return { success: true };
  }
  return { success: false, message: 'PIN salah. Silakan coba lagi.' };
}

function changePin(oldPin, newPin) {
  if (!/^\d{4,6}$/.test(String(newPin))) {
    return { success: false, message: 'PIN baru harus berupa 4–6 digit angka.' };
  }
  var check = verifyPin(oldPin);
  if (!check.success) {
    return { success: false, message: 'PIN lama tidak sesuai.' };
  }

  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var sheet = ss.getSheetByName(SHEET_NAMES.PENGATURAN);
    var data = sheet.getDataRange().getValues();
    var newHash = hashPin_(newPin);
    var updated = false;
    for (var i = 1; i < data.length; i++) {
      if (data[i][0] === 'PIN_HASH') {
        sheet.getRange(i + 1, 2).setValue(newHash);
        updated = true;
        break;
      }
    }
    if (!updated) {
      sheet.appendRow(['PIN_HASH', newHash]);
    }
    return { success: true, message: 'PIN berhasil diperbarui.' };
  } finally {
    lock.releaseLock();
  }
}
