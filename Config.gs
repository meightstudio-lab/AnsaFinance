/**
 * Config.gs
 * Konstanta nama sheet, header kolom, preset warna kartu Rekening, dan data awal.
 */

var SHEET_NAMES = {
  TRANSAKSI: 'Transaksi',
  REKENING: 'Rekening',
  KANTONG: 'Kantong',
  KATEGORI: 'Kategori',
  PENGATURAN: 'Pengaturan'
};

var HEADERS = {
  TRANSAKSI: [
    'ID', 'Tanggal', 'Tipe', 'Nominal', 'Biaya_Admin',
    'Rekening_Asal', 'Rekening_Tujuan', 'Kantong', 'Kategori',
    'Keterangan', 'Created_At', 'Updated_At'
  ],
  REKENING: ['ID', 'Nama_Rekening', 'Saldo_Awal', 'Warna', 'Status'],
  KANTONG: ['ID', 'Nama_Kantong', 'Budget_Bulanan', 'Status'],
  KATEGORI: ['ID', 'Nama_Kategori', 'Tipe', 'Status'],
  PENGATURAN: ['Key', 'Value']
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

var DEFAULT_PIN = '1234';
