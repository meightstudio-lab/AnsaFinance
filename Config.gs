/**
 * Config.gs
 * Konstanta nama sheet, header kolom, preset warna kartu Rekening, dan data awal.
 */

var SHEET_NAMES = {
  TRANSAKSI: 'Transaksi',
  REKENING: 'Rekening',
  KANTONG: 'Kantong',
  KATEGORI: 'Kategori',
  PENGATURAN: 'Pengaturan',
  TABUNGAN: 'Tabungan',
  REMINDER: 'Reminder'
};

var ACCOUNT_TYPES = ['cash', 'bank', 'ewallet', 'investment', 'other'];

var HEADERS = {
  TRANSAKSI: [
    'ID', 'Tanggal', 'Tipe', 'Nominal', 'Biaya_Admin',
    'Rekening_Asal', 'Rekening_Tujuan', 'Kantong', 'Kategori',
    'Keterangan', 'Created_At', 'Updated_At'
  ],
  REKENING: ['ID', 'Nama_Rekening', 'Saldo_Awal', 'Warna', 'Status', 'Tipe'],
  KANTONG: ['ID', 'Nama_Kantong', 'Budget_Bulanan', 'Status', 'Icon'],
  KATEGORI: ['ID', 'Nama_Kategori', 'Tipe', 'Status'],
  PENGATURAN: ['Key', 'Value'],
  TABUNGAN: ['ID', 'Nama_Tabungan', 'Target_Nominal', 'Terkumpul', 'Target_Tanggal', 'Status', 'Icon'],
  REMINDER: ['ID', 'Judul', 'Tipe', 'Nominal', 'Tanggal_Mulai', 'Pengulangan', 'Tanggal_Selesai', 'Keterangan', 'Status']
};

var COLOR_PRESETS = [
  { name: 'Deep Walnut', hex: '#4A3222' },
  { name: 'Ebony Sage', hex: '#4D5D43' },
  { name: 'Cinnamon Wood', hex: '#B86B3A' },
  { name: 'Terracotta', hex: '#8B4513' },
  { name: 'Hazelnut', hex: '#6F4E37' },
  { name: 'Ocean Teal', hex: '#0F766E' },
  { name: 'Slate Navy', hex: '#1E3A5F' },
  { name: 'Charcoal', hex: '#2D2D2D' }
];

var ALLOWED_KANTONG_ICONS = [
  'utensils', 'receipt', 'bike', 'heart-handshake', 'wifi', 'smartphone', 'shopping-bag',
  'coffee', 'gamepad-2', 'graduation-cap', 'house', 'heart-pulse', 'briefcase'
];

var ALLOWED_TABUNGAN_ICONS = [
  'sprout', 'target', 'shield-check', 'laptop', 'smartphone', 'plane',
  'house', 'car', 'gem', 'graduation-cap', 'heart', 'umbrella',
  'coffee', 'utensils', 'shopping-bag', 'shopping-cart'
];

var DEFAULT_PIN = '1234';

function spreadsheetText_(value, maxLength) {
  var text = String(value == null ? '' : value).trim();
  if (text.length > maxLength) throw new Error('Teks melebihi batas ' + maxLength + ' karakter.');
  return /^[=+\-@]/.test(text) ? "'" + text : text;
}
