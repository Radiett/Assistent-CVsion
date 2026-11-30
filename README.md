# Asisstent CVsion (v2.0.0)

Aplikasi personal berbasis AI lokal untuk menganalisis, mengevaluasi, dan meningkatkan kualitas Curriculum Vitae (CV) berdasarkan standar CV profesional serta kompatibilitas ATS.

## Spesifikasi Utama (PRD v2.0.0)
- **Arsitektur**: Modular Monolith (Laravel 12 + Inertia.js + React + TypeScript + Tailwind CSS)
- **Database**: MySQL (`assistent_cvsion`) tanpa tabel multi-user (Single-User Local Workspace)
- **AI Engine**: Google Gemini API (`GEMINI_MODEL=gemini-2.5-flash` secara default, dikonfigurasi via `.env`)
- **PDF Parsing & Export**: `smalot/pdfparser` (ekstraksi teks & deteksi PDF scan) dan `barryvdh/laravel-dompdf` (ekspor laporan A4 dari data tersimpan tanpa request AI kedua)
- **Akses Aplikasi**: `http://127.0.0.1:8000`

---

## Prasyarat Lingkungan (Windows 11)
1. **PHP 8.2+** (misalnya melalui XAMPP di `C:\xampp\php\php.exe` dengan ekstensi `zip`, `pdo_mysql`, `mbstring`, `gd`)
2. **Composer**
3. **Node.js & npm**
4. **MySQL Server** (berjalan di `127.0.0.1:3306`)
5. **Koneksi Internet** (untuk menghubungi endpoint Google Gemini API)

---

## Konfigurasi & Menjalankan Aplikasi

1. **Konfigurasi `.env`**
   Buka file `.env` dan isi kunci API Google Gemini Anda:
   ```env
   APP_NAME="Asisstent CVsion"
   APP_URL=http://127.0.0.1:8000

   DB_CONNECTION=mysql
   DB_HOST=127.0.0.1
   DB_PORT=3306
   DB_DATABASE=assistent_cvsion
   DB_USERNAME=root
   DB_PASSWORD=

   QUEUE_CONNECTION=database

   GEMINI_API_KEY=masukkan_api_key_gemini_anda_di_sini
   GEMINI_MODEL=gemini-2.5-flash
   GEMINI_TIMEOUT=60
   ```

2. **Jalankan Migrasi Database**
   ```powershell
   C:\xampp\php\php.exe artisan migrate
   ```

3. **Build Aset Frontend**
   ```powershell
   npm run build
   ```

4. **Jalankan Server Lokal & Queue Worker**
   - Jalankan web server lokal (hanya bind ke `127.0.0.1:8000`):
     ```powershell
     C:\xampp\php\php.exe artisan serve --host=127.0.0.1 --port=8000
     ```
   - Jalankan database queue worker untuk pemrosesan analisis CV di latar belakang:
     ```powershell
     C:\xampp\php\php.exe artisan queue:work --tries=1 --timeout=120
     ```

5. **Menjalankan Pengujian Otomatis (PHPUnit)**
   ```powershell
   C:\xampp\php\php.exe vendor\phpunit\phpunit\phpunit
   ```
