# Product Requirements Document (PRD): Aplikasi Pencatatan Keuangan Pribadi

**Versi:** 1.1 (Final)\
**Tanggal:** 16 Desember 2026\
**Tech Stack:** Google Apps Script (Modular `.gs` + `HtmlService` Template) & Google Sheets\
**Target Pengguna:** Single-user (1 pengguna)\
**Referensi Teknis & UI:** `design.md`

---

## 1. Ringkasan Eksekutif & Tujuan Produk

Aplikasi web pencatatan keuangan pribadi berbasis **Google Apps Script (GAS)** dengan **Google Sheets** sebagai database. Dirancang khusus untuk satu pengguna (*single-user*) dengan pendekatan **mobile-first** agar pengguna dapat mencatat pemasukan, pengeluaran, dan transfer antar rekening secara cepat melalui ponsel tanpa perlu membuka file Spreadsheet secara manual.

### Tujuan Utama

* Memantau total kekayaan dan sisa saldo riil di masing-masing rekening secara akurat.
* Mengontrol pengeluaran bulanan melalui fitur *budgeting* berbasis **Kantong** (pos anggaran).
* Menyajikan ringkasan arus kas, *donut chart* pengeluaran, tren pengeluaran, dan seluruh riwayat transaksi dalam satu antarmuka bernuansa **ANSA (Light & Dark Mode)** yang ergonomis di ponsel.

---

## 2. Pengguna Target & Prinsip Desain

* **Pengguna:** 1 orang pengguna pribadi (*single-user*).
* **Perangkat Utama:** Ponsel / *mobile browser* (desain responsif *mobile-first*, aman hingga lebar `320px`, area sentuh tombol minimal `44px`).
* **Prinsip Akurasi Nominal:** Tidak ada pembulatan angka otomatis. Sistem wajib menyimpan dan menampilkan nominal persis sesuai input pengguna.
* **Konsep Rekening vs Kantong:**
  * **Rekening** *(contoh: BSI, ShopeePay, GoPay, Tunai)*: Menyimpan saldo uang riil, dilengkapi kustomisasi warna kartu.
  * **Kantong** *(contoh: Jajan, Sedekah, Tagihan)*: Berfungsi murni sebagai label pos anggaran (*budgeting*) bulanan untuk pengeluaran, bukan tempat saldo mengendap.
* **Identitas Visual:** 1 tema terpadu **ANSA** (dukungan **Light Mode** & **Dark Mode**), judul *Serif* (*Lora*), angka & form *Sans-serif* (*Plus Jakarta Sans*), serta indikator angka **Hybrid** (hijau/merah standar agar cepat terbaca).

---

## 3. Arsitektur & Desain Database (Google Sheets)

Aplikasi menggunakan 1 file Google Spreadsheet yang terdiri dari **7 tab (sheet)**:

| Nama Sheet | Kolom Utama | Fungsi & Aturan |
| :--- | :--- | :--- |
| `Transaksi` | `ID`, `Tanggal`, `Tipe`, `Nominal`, `Biaya_Admin`, `Rekening_Asal`, `Rekening_Tujuan`, `Kantong`, `Kategori`, `Keterangan`, `Created_At`, `Updated_At` | Menyimpan seluruh riwayat transaksi (`Masuk` / `Keluar` / `Transfer`) secara kronologis dengan nominal persis input pengguna. `Biaya_Admin` default `0`. |
| `Rekening` | `ID`, `Nama_Rekening`, `Saldo_Awal`, `Warna`, `Status` | Daftar rekening/dompet (`Aktif` / `Arsip`) beserta kode warna kartu kurasi. Saldo terkini = `Saldo_Awal + Total Masuk - Total Keluar - Total Transfer Keluar - Total Biaya Admin + Total Transfer Masuk`. |
| `Kantong` | `ID`, `Nama_Kantong`, `Budget_Bulanan`, `Status`, `Icon` | Daftar pos anggaran bulanan beserta batas maksimal pengeluaran per bulan (`Aktif` / `Arsip`) dan nama ikon Lucide opsional. |
| `Kategori` | `ID`, `Nama_Kategori`, `Tipe`, `Status` | Daftar kategori pemasukan (`Masuk`) dan pengeluaran (`Keluar`). |
| `Pengaturan` | `Key`, `Value` | Menyimpan PIN login (dalam bentuk *hash* SHA-256) dan preferensi aplikasi (seperti mode tema default). |
| `Tabungan` | `ID`, `Nama_Tabungan`, `Target_Nominal`, `Terkumpul`, `Target_Tanggal`, `Status`, `Icon` | Menyimpan target tabungan dengan nama ikon Lucide opsional; data lama tanpa ikon menggunakan fallback. |
| `Reminder` | `ID`, `Judul`, `Tipe`, `Nominal`, `Tanggal_Mulai`, `Pengulangan`, `Tanggal_Selesai`, `Keterangan`, `Status` | Menyimpan reminder pemasukan, pengeluaran, dan jadwal lainnya. |

---

## 4. Spesifikasi Fitur & Persyaratan Fungsional

### 4.1 Autentikasi & Keamanan (PIN Login)

* Layar login meminta input **PIN angka 4–6 digit** menggunakan *keypad* besar sebelum mengakses dashboard maupun data transaksi.
* PIN disimpan di sheet `Pengaturan` dalam format *hash* (`SHA-256`).
* Akses *deployment* Google Apps Script disetel ke akun pemilik saja (*Only myself*).
* Sesi login disimpan sementara di *browser session* selama sesi aktif.

### 4.2 Pencatatan Transaksi

Tersedia 3 jenis pencatatan dari tombol utama **Catat (+)** atau **4 Tombol Aksi Cepat** di Dashboard:

* **Input Nominal:** Menggunakan *keyboard* angka HP (`inputmode="decimal"`) tanpa pembulatan, dilengkapi **chip nominal cepat** (`+5rb`, `+10rb`, `+25rb`, `+50rb`, `+100rb`) untuk menambah nominal dengan sekali ketuk.

1. **Uang Masuk**
   * **Field:** Tanggal (default hari ini), Nominal (wajib, tanpa pembulatan), Rekening Tujuan (wajib), Kategori Masuk (wajib), Keterangan.
   * **Aturan:** Kolom **Kantong tidak ditampilkan** pada form Uang Masuk karena Kantong khusus digunakan untuk *budgeting* pengeluaran.
2. **Uang Keluar**
   * **Field:** Tanggal (default hari ini), Nominal (wajib, tanpa pembulatan), Rekening Asal (wajib), Kantong (wajib untuk perhitungan budget), Kategori Keluar (wajib), Keterangan.
3. **Transfer / Pindah Saldo**
   * **Field:** Tanggal, Nominal Transfer, Rekening Asal, Rekening Tujuan (tidak boleh sama dengan Rekening Asal), Biaya Admin (opsional, default `0`), Keterangan.
   * **Dampak Saldo:** Rekening Asal berkurang sebesar `Nominal + Biaya_Admin`, sedangkan Rekening Tujuan bertambah sebesar `Nominal`. Transaksi transfer tidak dihitung sebagai pemasukan maupun pengeluaran pada laporan arus kas.

### 4.3 Dashboard & Analisis Keuangan

* **Header & Tema:** Tombol *toggle* **Light / Dark Mode** dan tombol kunci layar.
* **Kartu Hero Total Saldo:** Berada di posisi paling atas, menampilkan total gabungan seluruh rekening aktif dilengkapi **ikon mata** untuk menyembunyikan/menampilkan nominal saldo.
* **4 Tombol Aksi Cepat Bulat:** Akses instan untuk *Uang Keluar*, *Uang Masuk*, *Transfer*, dan *Riwayat/Filter*.
* **Filter Waktu Global:** Pilihan **Hari Ini**, **7 Hari Terakhir**, **Bulan Ini**, dan **Tanggal Kustom**.
* **Quick Overview & Kartu Rekening:** Ringkasan 3 kolom (*Masuk*, *Keluar*, *Selisih Bersih*) sesuai filter waktu, serta deretan kartu saldo per rekening dengan warna kustom pilihan pengguna.
* **Budgeting per Kantong (Selalu Bulanan):** *Progress bar* pemakaian masing-masing Kantong pada **bulan berjalan** (`Total Keluar Kantong / Budget_Bulanan`), dengan indikator warna hijau (`<80%`), amber (`80%–100%`), dan merah (`>100%`).
* **Layar Analisis:**
  * **Kartu Donut Chart Kontras Gelap:** Menampilkan proporsi pengeluaran per **Kategori** atau per **Kantong** (dengan total pengeluaran di tengah grafik dan rincian persentase serta nominal eksak di sampingnya).
  * **Grafik Tren Pengeluaran (*Bar Chart*):** Pola pengeluaran harian/mingguan sesuai filter waktu.

### 4.4 Riwayat Seluruh Transaksi (List, Filter, Edit & Hapus)

* Menampilkan daftar lengkap seluruh transaksi tanpa batasan ringkas, dikelompokkan per tanggal dari yang terbaru.
* **Pencarian & Filter:** Kolom pencarian teks berdasarkan `Keterangan`, filter rentang waktu (*Hari Ini*, *7 Hari Terakhir*, *Bulan Ini*, *Kustom*), serta filter *dropdown* berdasarkan Tipe, Rekening, Kantong, dan Kategori.
* **Edit & Hapus Transaksi:** Mengetuk transaksi membuka detail lengkap beserta tombol **Edit** dan **Hapus** (dengan dialog konfirmasi).

### 4.5 Menu Kelola (Pengaturan Master Data)

Pengguna dapat mengelola seluruh data master langsung dari web app tanpa membuka Google Sheets:

* **Kelola Rekening:** Tambah rekening baru, ubah nama atau saldo awal, pilih **warna kartu dari 8 preset kurasi**, serta arsipkan/nonaktifkan rekening.
* **Kelola Kantong:** Tambah kantong baru, ubah nama, atur/ubah `Budget_Bulanan`, dan arsipkan kantong.
* **Kelola Kategori:** Tambah, ubah, dan arsipkan kategori Masuk maupun Keluar.
* **Ganti PIN:** Ubah PIN login dengan verifikasi PIN lama terlebih dahulu.

---

## 5. Arsitektur Antarmuka & Struktur Kode Modular

* **Navigasi 5 Tab (*Bottom Navigation Bar*):** `Dashboard`, `Riwayat`, `Catat (+)`, `Analisis`, dan `Kelola`.
* **Struktur File Google Apps Script:**
  * **Backend (`.gs`):** `Code.gs`, `Config.gs`, `Setup.gs`, `Auth.gs`, `TransactionService.gs`, `MasterService.gs`.
  * **Frontend (`.html`):** `Index.html`, `Styles.html`, `Modals.html`, `Scripts.html`.

---

## 6. Persyaratan Non-Fungsional

* **Akurasi Angka:** Semua penyimpanan dan kalkulasi menggunakan tipe numerik presisi tanpa fungsi pembulatan (`Math.round` dilarang pada nominal).
* **Integritas Data:** Penulisan ke Google Sheets menggunakan `LockService` pada Google Apps Script untuk mencegah tabrakan data (*race condition*).
* **Performa & Aksesibilitas:** Data dimuat sekali saat login untuk *client-side filtering* yang instan; seluruh kontrol interaktif memenuhi standar kontras dan ukuran sentuh minimal `44px`.

---

## 7. Rencana Implementasi Bertahap

1. **Tahap 1 – Setup Database & Backend Modular (`.gs`):** Penulisan `Config.gs`, `Setup.gs`, `Auth.gs`, `TransactionService.gs`, `MasterService.gs`, dan `Code.gs`.
2. **Tahap 2 – Antarmuka Mobile-First (`.html`):** Penulisan `Styles.html` (tema ANSA Light & Dark), `Index.html`, `Modals.html`, dan `Scripts.html` (*Chart.js*, filter instan, chip nominal cepat).
3. **Tahap 3 – Uji Coba & Deployment:** Pengujian akurasi saldo (termasuk skenario Transfer + Biaya Admin, Edit, Hapus, dan kustom warna kartu) lalu *publish* sebagai Web App Google Apps Script.