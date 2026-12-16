/**
 * PIN hashing, verification, rate limiting, and authenticated sessions.
 */

var PIN_HASH_ITERATIONS = 5000;
var PIN_FAILURE_LIMIT = 5;
var PIN_LOCK_SECONDS = 900;
var SESSION_TTL_SECONDS = 21600;

function hashPin_(pin, salt) {
  var value = String(salt) + ':' + String(pin);
  for (var i = 0; i < PIN_HASH_ITERATIONS; i++) {
    value = digestHex_(value);
  }
  return value;
}

function legacyHashPin_(pin) {
  var rawHash = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, String(pin));
  return bytesToHex_(rawHash);
}

function digestHex_(value) {
  return bytesToHex_(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, value));
}

function bytesToHex_(bytes) {
  return bytes.map(function(byte) {
    var value = byte < 0 ? byte + 256 : byte;
    return ('0' + value.toString(16)).slice(-2);
  }).join('');
}

function verifyPin(pin, includeAppState) {
  if (!/^\d{4,6}$/.test(String(pin || ''))) {
    return { success: false, message: 'PIN harus berupa 4–6 digit angka.' };
  }
  var rateKey = getPinRateKey_();
  var lockUntil = Number(PropertiesService.getScriptProperties().getProperty('PIN_LOCK_UNTIL_' + rateKey) || 0);
  if (lockUntil > Date.now()) {
    return { success: false, message: 'Terlalu banyak percobaan. Coba lagi dalam beberapa menit.' };
  }

  var settings = getPinSettings_();
  if (!settings.hash) {
    return { success: false, message: 'PIN belum dikonfigurasi.' };
  }
  var valid = settings.salt
    ? hashPin_(pin, settings.salt) === settings.hash
    : legacyHashPin_(pin) === settings.hash;
  if (!valid) {
    registerFailedPinAttempt_();
    return { success: false, message: 'PIN salah. Silakan coba lagi.' };
  }

  resetFailedPinAttempts_();
  if (!settings.salt) migrateLegacyPin_(pin);
  var sessionToken = issueSession_();
  var result = { success: true, sessionToken: sessionToken };
  if (includeAppState) {
    try {
      result.appState = getAppState(sessionToken, true);
    } catch (error) {
      CacheService.getScriptCache().remove('SESSION_' + digestHex_(sessionToken));
      throw error;
    }
  }
  return result;
}

function changePin(oldPin, newPin, sessionToken) {
  requireAuth_(sessionToken);
  if (!/^\d{4,6}$/.test(String(newPin || ''))) {
    return { success: false, message: 'PIN baru harus berupa 4–6 digit angka.' };
  }
  if (!verifyPinValue_(oldPin)) {
    registerFailedPinAttempt_();
    return { success: false, message: 'PIN lama tidak sesuai.' };
  }

  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var sheet = ss.getSheetByName(SHEET_NAMES.PENGATURAN);
    var salt = Utilities.getUuid() + Utilities.getUuid();
    writeSetting_(sheet, 'PIN_HASH', hashPin_(newPin, salt));
    writeSetting_(sheet, 'PIN_SALT', salt);
    return { success: true, message: 'PIN berhasil diperbarui.' };
  } finally {
    lock.releaseLock();
  }
}

function getPinSettings_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss && ss.getSheetByName(SHEET_NAMES.PENGATURAN);
  if (!sheet) {
    initSpreadsheet_();
    sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_NAMES.PENGATURAN);
  }
  var data = sheet.getDataRange().getValues();
  var result = { hash: '', salt: '' };
  for (var i = 1; i < data.length; i++) {
    if (data[i][0] === 'PIN_HASH') result.hash = String(data[i][1] || '');
    if (data[i][0] === 'PIN_SALT') result.salt = String(data[i][1] || '');
  }
  return result;
}

function verifyPinValue_(pin) {
  if (!/^\d{4,6}$/.test(String(pin || ''))) return false;
  var settings = getPinSettings_();
  return settings.salt
    ? hashPin_(pin, settings.salt) === settings.hash
    : legacyHashPin_(pin) === settings.hash;
}

function migrateLegacyPin_(pin) {
  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    var settings = getPinSettings_();
    if (settings.salt || legacyHashPin_(pin) !== settings.hash) return;
    var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_NAMES.PENGATURAN);
    var salt = Utilities.getUuid() + Utilities.getUuid();
    writeSetting_(sheet, 'PIN_HASH', hashPin_(pin, salt));
    writeSetting_(sheet, 'PIN_SALT', salt);
  } finally {
    lock.releaseLock();
  }
}

function writeSetting_(sheet, key, value) {
  var data = sheet.getDataRange().getValues();
  for (var i = 1; i < data.length; i++) {
    if (data[i][0] === key) {
      sheet.getRange(i + 1, 2).setValue(value);
      return;
    }
  }
  sheet.appendRow([key, value]);
}

function registerFailedPinAttempt_() {
  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    var props = PropertiesService.getScriptProperties();
    var rateKey = getPinRateKey_();
    var countKey = 'PIN_FAILURE_COUNT_' + rateKey;
    var lockKey = 'PIN_LOCK_UNTIL_' + rateKey;
    var count = Number(props.getProperty(countKey) || 0) + 1;
    props.setProperty(countKey, String(count));
    if (count >= PIN_FAILURE_LIMIT) {
      props.setProperty(lockKey, String(Date.now() + PIN_LOCK_SECONDS * 1000));
      props.setProperty(countKey, '0');
    }
  } finally {
    lock.releaseLock();
  }
}

function resetFailedPinAttempts_() {
  var props = PropertiesService.getScriptProperties();
  var rateKey = getPinRateKey_();
  props.deleteProperty('PIN_FAILURE_COUNT_' + rateKey);
  props.deleteProperty('PIN_LOCK_UNTIL_' + rateKey);
}

function getPinRateKey_() {
  var activeKey = Session.getTemporaryActiveUserKey() || '';
  return activeKey ? digestHex_(activeKey).slice(0, 24) : 'shared';
}

function issueSession_() {
  var token = Utilities.getUuid() + Utilities.getUuid();
  CacheService.getScriptCache().put('SESSION_' + digestHex_(token), 'valid', SESSION_TTL_SECONDS);
  return token;
}

function requireAuth_(sessionToken) {
  if (!sessionToken || CacheService.getScriptCache().get('SESSION_' + digestHex_(sessionToken)) !== 'valid') {
    throw new Error('Sesi berakhir. Masukkan PIN kembali.');
  }
}

function revokeSession(sessionToken) {
  requireAuth_(sessionToken);
  if (sessionToken) {
    CacheService.getScriptCache().remove('SESSION_' + digestHex_(sessionToken));
  }
  return { success: true };
}
