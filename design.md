# Dokumen Desain Teknis & UI/UX (`design.md`): Aplikasi Pencatatan Keuangan Pribadi

**Referensi:** `PRD_Aplikasi_Keuangan_Pribadi.md`\
**Stack:** Google Apps Script (Modular `.gs` + `HtmlService` Template) & Google Sheets\
**Target Layar:** Mobile-First (`360px – 430px` optimal, aman hingga `320px`, tetap rapi di desktop)\
**Standar Kualitas UI:** Mengadopsi prinsip *anti-slop* dari `design-taste-frontend` (*One System*, *Equal Edges*, *Tap-Size >= 44px*, *Quiet Micro-Interactions*, *High Contrast*, dan *No Violet/Lavender*).

---

## 1. Arsitektur Sistem & Struktur File Modular (Best Practice GAS)

Aplikasi berjalan sebagai **Single Page Application (SPA)** di dalam `HtmlService` Google Apps Script menggunakan pola modular `<?!= include('NamaFile'); ?>`.

### 1.1 Struktur Backend (`.gs`)

* **`Code.gs`**: Entry point `doGet()`, helper `include(filename)`, `getAppState(token, true)` untuk payload Dashboard ringkas (saldo, agregat periode, budget kantong, dan 3 transaksi terbaru), serta `getTransactionsPage()` / `getAllTransactions()` untuk histori sesuai kebutuhan.
* **`Config.gs`**: Konstanta nama sheet, daftar kolom, dan **8–10 preset warna kurasi** untuk kartu Rekening.
* **`Setup.gs`**: `initSpreadsheet()` untuk membuat otomatis 5 tab Google Sheets + data awal jika masih kosong.
* **`Auth.gs`**: Hashing PIN (`SHA-256`), `verifyPin()`, dan `changePin()`.
* **`TransactionService.gs`**: CRUD transaksi (`saveTransaction`, `updateTransaction`, `deleteTransaction`) dengan `LockService` dan validasi nominal tanpa pembulatan.
* **`MasterService.gs`**: CRUD `Rekening` (termasuk kolom `Warna`), `Kantong`, dan `Kategori` (`Aktif` / `Arsip`).

### 1.2 Struktur Frontend (`.html`)

* **`Index.html`**: Kerangka utama SPA (meta *viewport*, Google Fonts *Lora* & *Plus Jakarta Sans*, *Bottom Navigation*, skeleton Dashboard, dan container layar). Chart.js dimuat ketika Analisis dibuka.
* **`Styles.html`**: Semua CSS & CSS Variables (tema terpadu **ANSA Light & Dark Mode**, *One System* button/card/radius, dan *micro-interactions*).
* **`Modals.html`**: Layar kunci PIN, modal Catat & Edit Transaksi (dengan chip nominal cepat), dan dialog konfirmasi hapus.
* **`Scripts.html`**: State management *client-side* dengan snapshot sesi stale-while-revalidate, pemuatan halaman Riwayat bertahap, optimistic save/delete dengan rollback, filter waktu & pencarian, render grafik, serta toggle *Light/Dark Mode* & *Hide/Show Saldo*.

### 1.3 Dukungan PWA pada Google Apps Script

* `Code.gs` menyajikan manifest melalui endpoint `?asset=manifest`; ikon disematkan sebagai data URI agar dapat dipakai HtmlService tanpa meng-host file PNG di Apps Script.
* PNG hasil resize dan manifest statis disimpan di `public/` untuk hosting aset statis; folder tersebut sengaja dikecualikan dari `clasp push`.
* Service worker tidak didaftarkan pada origin Apps Script karena HtmlService tidak menyediakan URL file statis same-origin yang stabil. Install prompt pada deployment Apps Script karenanya best-effort.

### 1.4 GitHub Pages

* `scripts/build-static.js` merakit template HtmlService menjadi `public/index.html`; semua aset PWA memakai path relatif agar cocok di `/AnsaFinance/`.
* `public/sw.js` hanya menyimpan shell HTML, manifest, JavaScript bridge, dan ikon pada origin Pages. RPC ke Apps Script berjalan di iframe lintas-origin dan tidak dicache.
* `GasBridge.html` hanya menerima pesan dari `https://meightstudio-lab.github.io` dan membatasi nama RPC ke allowlist. Endpoint bridge memakai `ALLOWALL` khusus pada halaman bridge. URL bridge memakai `webAppDeploymentId` (bukan `scriptId`) di `.clasp.json`; setelah perubahan backend, deploy versi Apps Script terbaru.
* `.github/workflows/deploy.yml` membangun dan menerbitkan `public/` saat ada push ke `main`. Aktifkan GitHub Pages dengan source **GitHub Actions** pada pengaturan repository.
* Endpoint Apps Script tetap memakai akses `MYSELF`; browser harus memiliki sesi Google yang valid. Pembatasan cookie pihak ketiga dapat memengaruhi iframe pada sebagian browser.

---

## 2. Sistem Desain Visual & Tema ANSA

### 2.1 Palet Warna Terpadu (ANSA Light & Dark Mode)

Menggabungkan karakter *Organic Sanctuary*, *Warm Heritage*, dan *Japandi Minimalist* ke dalam **1 tema utama** dengan dukungan *Dark Mode*. **Warna ungu/lavender dilarang keras** pada seluruh elemen UI maupun grafik.

| Token CSS | ANSA Light Mode | ANSA Dark Mode | Penggunaan |
| :--- | :--- | :--- | :--- |
| `--bg-canvas` | `#FAF9F6` (*Porcelain*) | `#241710` (*Deep Espresso*) | Latar utama halaman |
| `--bg-surface` | `#FFFDFA` (*Soft Ivory*) | `#362419` (*Dark Coffee*) | Permukaan kartu & modal |
| `--bg-elevated` | `#F8F5EE` (*Floral White*) | `#4A3222` (*Deep Walnut*) | Kartu sekunder & input |
| `--border-subtle` | `#D7C4B7` (*Pale Oak*) | `#5C4030` (*Muted Walnut*) | Garis tepi & pemisah |
| `--text-primary` | `#362419` (*Dark Coffee*) | `#F8F5EE` (*Floral White*) | Judul & teks utama |
| `--text-secondary` | `#6F4E37` (*Hazelnut*) | `#D7C4B7` (*Pale Oak*) | Subjudul & label |
| `--accent-primary` | `#4A3222` (*Deep Walnut*) | `#C68B59` (*Toasted Almond*) | Tombol utama & tab aktif |
| `--accent-gold` | `#D4AF37` (*Champagne Gold*) | `#D4AF37` (*Champagne Gold*) | Highlight & aksen premium |

### 2.2 Indikator Angka (Hybrid) & Status

* **Uang Masuk / Budget Aman (`< 80%`):** Hijau `#16A34A` (Dark Mode: `#4ADE80`) agar langsung terbaca sekilas.
* **Uang Keluar / Over Budget (`> 100%`):** Merah `#DC2626` (Dark Mode: `#F87171`).
* **Peringatan Budget (`80% – 100%`):** Amber `#D97706` (Dark Mode: `#FBBF24`).
* **Transfer Rekening:** Cinnamon / Terracotta `#B86B3A` (selaras palet ANSA).

### 2.3 Tipografi & Format Angka

* **Judul & Header:** *Lora* (`Serif`, klasik dan elegan).
* **Angka, Form, & Body UI:** *Plus Jakarta Sans* (`Sans-serif`, tegas dan bersih) dengan `font-variant-numeric: tabular-nums` agar deretan nominal sejajar presisi.
* **Format Nominal:** Pemisah ribuan titik khas Indonesia (`Rp 15.750`) tanpa pembulatan. Desimal ditampilkan persis sesuai input pengguna.

### 2.4 Preset Palet Kurasi Kartu Rekening (8 Pilihan)

Disimpan di kolom `Warna` pada sheet `Rekening`, dengan kontras teks otomatis (putih gading di atas warna gelap):

1. Deep Walnut (`#4A3222`) — *Default / Tunai*
2. Ebony Sage (`#4D5D43`) — *BSI / Syariah*
3. Cinnamon Wood (`#B86B3A`) — *ShopeePay*
4. Terracotta (`#8B4513`)
5. Hazelnut (`#6F4E37`)
6. Ocean Teal (`#0F766E`) — *GoPay / E-Wallet*
7. Slate Navy (`#1E3A5F`) — *Bank Umum*
8. Charcoal (`#2D2D2D`)

---

## 3. Desain Layar & Tata Letak (*Adaptasi Referensi Mockup*)

### 3.1 Layar Login (PIN Lock Screen)

* Keypad angka besar `0–9` + tombol hapus (`tap-size >= 56px`), indikator 4–6 titik PIN, dan pesan error ringkas jika PIN salah.

### 3.2 Navigasi Utama (*Bottom Navigation Bar*)

Menempel di bawah (`height: 64px`) dengan 5 menu (`tap-size >= 44px`):

1. **Dashboard** | 2. **Riwayat** | 3. **Catat (+)** *(tombol bulat menonjol)* | 4. **Analisis** | 5. **Kelola**

### 3.3 Tab 1: Dashboard

1. **Top Bar:** Judul aplikasi (*Lora*) di kiri; tombol **Toggle Light/Dark Mode** dan **Kunci/PIN** di kanan.
2. **Hero Card — Total Gabungan Saldo:** Kartu besar membulat warna **Deep Walnut (`#4A3222`)** dengan aksen **Champagne Gold**, menampilkan total saldo seluruh rekening aktif + **ikon mata** untuk sembunyikan/tampilkan nominal (`Rp ••••••`).
3. **4 Tombol Aksi Cepat Bulat:** Tepat di bawah kartu saldo: **Keluar**, **Masuk**, **Transfer**, dan **Riwayat/Filter**.
4. **Filter Waktu Global:** Pill horizontal (`Hari Ini` | `7 Hari` | `Bulan Ini` | `Kustom`).
5. **Quick Overview (3 Kolom Ringkas):** **Masuk** (hijau), **Keluar** (merah), dan **Selisih Bersih** sesuai filter waktu.
6. **Kartu Saldo Rekening:** Deretan kartu berwarna kustom sesuai pilihan user di menu Kelola.
7. **Budgeting Kantong (Bulan Berjalan):** *Progress bar* per kantong aktif (`Terpakai / Budget_Bulanan`, indikator warna hijau/amber/merah).
8. **Transaksi Terbaru:** 5 transaksi terakhir dengan tautan **Lihat Semua** menuju tab Riwayat.

### 3.4 Modal Catat (+) & Edit Transaksi

* **3 Segmented Tab:** `Uang Keluar` (default) | `Uang Masuk` | `Transfer`.
* **Input Nominal:** Kolom besar dengan `inputmode="decimal"` (keyboard angka HP langsung muncul, tanpa pembulatan) + **chip nominal cepat** (`+5rb`, `+10rb`, `+25rb`, `+50rb`, `+100rb`) di bawahnya untuk menambah nominal secara instan.
* **Aturan Field Dinamis:**
  * `Uang Keluar`: Nominal, Tanggal, Rekening, **Kantong** (wajib), Kategori Keluar, Keterangan.
  * `Uang Masuk`: Nominal, Tanggal, Rekening Tujuan, Kategori Masuk, Keterangan (*Kantong disembunyikan*).
  * `Transfer`: Nominal, Tanggal, Rekening Asal, Rekening Tujuan, **Biaya Admin** (opsional, default `0`), Keterangan.

### 3.5 Tab 2: Riwayat (Semua Transaksi)

* **Search & Filter:** Input cari teks `Keterangan` + filter rentang tanggal, Tipe, Rekening, Kantong, dan Kategori.
* **Daftar Lengkap:** Dikelompokkan per tanggal. Klik item untuk membuka detail dengan tombol **Edit** dan **Hapus** (disertai konfirmasi).

### 3.6 Tab 4: Analisis

* **Filter Waktu** di pojok kanan atas (*Hari Ini, 7 Hari, Bulan Ini, Kustom*).
* **Kartu Donut Chart Kontras Gelap:** Kartu bernuansa **Dark Coffee (`#362419`)** (selalu kontras dan elegan di Light maupun Dark Mode) berisi **Donut Chart** di sisi kiri (total pengeluaran di tengah lubang) dan **daftar persentase + nominal persis** di sisi kanan, dengan *toggle* **Per Kategori / Per Kantong**.
* **Grafik Tren Pengeluaran (*Bar Chart*):** Menampilkan pola pengeluaran harian/mingguan sesuai filter waktu menggunakan warna palet ANSA (Toasted Almond & Champagne Gold).

### 3.7 Tab 5: Kelola (Pengaturan)

* Sub-tab untuk **Rekening** (termasuk pilih **8 preset warna**), **Kantong** (atur `Budget_Bulanan`), **Kategori** (`Masuk` / `Keluar`), dan **Ganti PIN**.

---

## 4. Aturan Craft & Teknis (`design-taste-frontend` Alignment)

1. **One System & Equal Edges:** Seluruh halaman memakai *grid* dan *padding* horizontal seragam (`16px`), satu gaya kartu (`rounded-2xl`), dan nol *horizontal overflow* hingga lebar layar `320px`.
2. **Touch Ergonomics:** Semua kontrol interaktif memiliki area sentuh minimal `44px × 44px` dengan jarak minimal `8px`. Konten utama diberi `padding-bottom: 88px` agar tidak tertutup *Bottom Navigation*.
3. **Quiet Micro-Interactions:** Elemen utama masuk halus saat dimuat (`data-enter`), kartu interaktif terangkat `2px` saat *hover*, tombol memberikan umpan balik tekan (`scale(0.97)`), dan seluruh animasi berhenti jika `prefers-reduced-motion: reduce` aktif. Tidak ada animasi *fade-in* berulang saat scroll.
4. **Aksesibilitas & Integritas Data:** Setiap input memiliki `<label>` yang terlihat, tombol ikon memiliki `aria-label`, penulisan Sheets dilindungi `LockService`, dan master data memakai *soft-delete* (`Arsip`) agar riwayat lama tetap akurat.