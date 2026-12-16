# Panduan Pemasangan & Cara Pakai (`cara_pakai.md`)

Panduan lengkap untuk memasang aplikasi pencatatan keuangan pribadi ke Google Sheets & Google Apps Script, memasangnya di layar utama HP, serta cara menggunakannya sehari-hari.

---

## 1. Persiapan & Pemasangan (Setup Sekali Saja)

### Langkah 1: Buat Google Spreadsheet Baru

1. Buka Google Drive atau kunjungi `sheets.new` untuk membuat file Google Sheets baru.
2. Beri nama file tersebut, misalnya: **`Database Keuangan Pribadi`**.
3. Biarkan lembar kerja kosong—tab dan kolom akan dibuat otomatis oleh skrip.

### Langkah 2: Buka Google Apps Script & Buat File Modular

1. Di dalam Google Sheets tadi, klik menu **Extensions (Ekstensi) -> Apps Script**.
2. Hapus kode bawaan di `Code.gs`, lalu buat file-file berikut sesuai struktur modular pada `design.md`:
   * **File Script (`.gs`)** *(klik ikon `+` -> Script)*:
     * `Code.gs`
     * `Config.gs`
     * `Setup.gs`
     * `Auth.gs`
     * `TransactionService.gs`
     * `MasterService.gs`
   * **File HTML (`.html`)** *(klik ikon `+` -> HTML)*:
     * `Index.html`
     * `Styles.html`
     * `Modals.html`
     * `Scripts.html`
3. Tempelkan (*paste*) masing-masing kode ke file yang sesuai, lalu tekan **Ctrl + S** (Save).

### Langkah 3: Inisialisasi Database Otomatis

1. Di editor Apps Script, buka file `Setup.gs`.
2. Pada dropdown fungsi di bagian atas, pilih **`initSpreadsheet`**, lalu klik **Run (Jalankan)**.
3. Jika muncul jendela *Authorization required*, klik **Review permissions -> pilih akun Google kamu -> Advanced -> Go to ... (unsafe) -> Allow**.
4. Cek kembali Google Sheets kamu: 5 tab (`Transaksi`, `Rekening`, `Kantong`, `Kategori`, `Pengaturan`) sudah terbuat otomatis beserta PIN awal **`123456`**.

### Langkah 4: Deploy sebagai Web App

1. Di pojok kanan atas editor Apps Script, klik **Deploy -> New deployment**.
2. Pada ikon roda gigi (*Select type*), pilih **Web app**.
3. Isi pengaturan berikut:
   * **Description:** `v1.0 - Rilis Awal`
   * **Execute as:** `Me` *(akun Google kamu sendiri)*
   * **Who has access:** `Only myself` *(penting agar aplikasi privat dan tidak bisa dibuka orang lain)*
4. Klik **Deploy**, lalu salin **Web app URL** yang muncul.

### Langkah 5: Pasang di Layar Utama HP (Ala Aplikasi Native)

* **Android (Chrome):** Buka URL Web App -> ketuk menu titik tiga di pojok kanan atas -> pilih **Add to Home screen (Tambahkan ke layar utama)**.
* **iPhone (Safari):** Buka URL Web App -> ketuk ikon **Share** di bawah -> pilih **Add to Home Screen (Tambah ke Layar Utama)**.

---

## 2. Pengaturan Awal Setelah Login Pertama

1. Buka aplikasi dari ikon di layar utama HP.
2. Masukkan PIN bawaan **`123456`**.
3. Masuk ke tab **Kelola** (pojok kanan bawah):
   * **Ganti PIN:** Segera ubah PIN bawaan dengan PIN pribadimu (4–6 digit).
   * **Atur Rekening:** Sesuaikan daftar rekening (misal: BSI, ShopeePay, GoPay, Tunai), masukkan **Saldo Awal** masing-masing saat ini, dan pilih **warna kartu** dari 8 preset yang tersedia.
   * **Atur Kantong:** Tambahkan pos anggaranmu (misal: Jajan, Sedekah, Tagihan) beserta batas **Budget Bulanan**-nya.
   * **Atur Kategori:** Tambahkan atau sesuaikan kategori *Uang Masuk* dan *Uang Keluar* sesuai kebiasaanmu.

---

## 3. Cara Pakai Sehari-hari

### Mencatat Uang Keluar

1. Ketuk tombol **`+` (Catat)** di tengah bawah, atau tombol bulat **Keluar** di Dashboard.
2. Pastikan tab berada di **Uang Keluar**.
3. Ketik nominal persis (tanpa pembulatan) atau ketuk *chip* cepat (`+5rb`, `+10rb`, `+25rb`, `+50rb`, `+100rb`) untuk menambah nominal.
4. Pilih **Rekening** asal, **Kantong** (wajib agar terhitung ke budget bulanan), **Kategori**, dan isi **Keterangan**.
5. Ketuk **Simpan**. Saldo rekening dan *progress* budget kantong langsung terbarui.

### Mencatat Uang Masuk

1. Ketuk tombol **`+`** lalu pilih tab **Uang Masuk**.
2. Isi Nominal, Tanggal, **Rekening Tujuan**, **Kategori**, dan Keterangan *(kolom Kantong otomatis disembunyikan)*.
3. Ketuk **Simpan**.

### Transfer / Pindah Saldo Antar Rekening

1. Ketuk tombol **`+`** lalu pilih tab **Transfer**.
2. Pilih **Rekening Asal** dan **Rekening Tujuan** (keduanya tidak boleh sama).
3. Isi nominal transfer dan **Biaya Admin** (jika ada; kosongkan atau isi `0` jika gratis).
4. Ketuk **Simpan**. Saldo rekening asal berkurang sebesar `Nominal + Biaya Admin`, sedangkan rekening tujuan bertambah sebesar `Nominal`.

### Memantau Dashboard & Analisis

* Gunakan tombol filter waktu (**Hari Ini**, **7 Hari**, **Bulan Ini**, **Kustom**) untuk melihat arus kas pada periode tertentu.
* Ketuk **ikon mata** di kartu Total Saldo jika ingin menyembunyikan angka saldo saat membuka aplikasi di tempat umum.
* Ketuk **ikon bulan/matahari** di pojok kanan atas untuk berpindah antara **ANSA Light Mode** dan **Dark Mode**.
* Buka tab **Analisis** untuk melihat *Donut Chart* rincian pengeluaran per Kategori atau per Kantong serta grafik tren pengeluaran.

### Mencari, Mengedit, & Menghapus Transaksi

1. Buka tab **Riwayat**.
2. Gunakan kolom pencarian untuk mencari teks `Keterangan`, atau ketuk **Filter** untuk menyaring berdasarkan tanggal, Tipe, Rekening, Kantong, atau Kategori.
3. Ketuk salah satu transaksi untuk membuka detailnya, lalu pilih **Edit** untuk mengubah data atau **Hapus** untuk menghapus transaksi.

---

## 4. Tips Perawatan & Backup Data

* **Jangan ubah nama tab & header Google Sheets:** Perubahan nama sheet atau judul kolom baris pertama di Spreadsheet dapat membuat aplikasi gagal membaca data.
* **Arsipkan, jangan hapus paksa:** Jika ada Rekening, Kantong, atau Kategori yang sudah tidak dipakai, ubah statusnya menjadi **Arsip** dari menu **Kelola** agar riwayat transaksi lamanya tetap akurat.
* **Cara Update Kode Tanpa Ganti Link HP:** Jika suatu saat kamu memperbarui kode di Apps Script, klik **Deploy -> Manage deployments -> ikon pensil (Edit) -> Version: New version -> Deploy**. Dengan cara ini, URL Web App di layar utama HP-mu tetap sama dan tidak perlu pasang ulang.