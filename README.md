# Cekin — Sistem Presensi Perkuliahan

Aplikasi web pencatatan dan rekapitulasi kehadiran mahasiswa berbasis full-stack untuk tugas besar UAS mata kuliah **Pengembangan Aplikasi Web** oleh **Kelompok A5 (Kelas IF A 24)**, Program Studi Teknik Informatika, UIN Sunan Gunung Djati Bandung.

- **Aplikasi Online (HTTPS):** https://cekin.erlitaal.my.id
- **Repositori GitHub:** https://github.com/pawlchief/cekin
- **Dokumentasi Deployment:** [docs/deployment.md](docs/deployment.md)
- **Dokumentasi Pengujian:** [docs/testing.md](docs/testing.md)

## Anggota Kelompok A5

| Nama Lengkap | NIM |
| :--- | :--- |
| Adi Satria Permana | 1247050074 |
| Adi Karunia | 1247050127 |
| Alya Khansa Dzafira | 1247050105 |
| Erlita Amelia | 1247050088 |
| Faiz Muhammad Ilham Hariry | 1247050032 |

## Fitur Wajib & Aturan Bisnis

- **Administrator:** Verifikasi/persetujuan pendaftaran akun dosen, kelola akun pengguna (tambah, aktif/nonaktif, reset password, hapus), dan monitoring/moderasi seluruh kelas.
- **Dosen:** CRUD mata kuliah dan kelas (kode join acak 6 karakter), pengaturan jadwal kuliah dengan deteksi bentrok ruang/waktu otomatis, pembuatan dan kontrol sesi pertemuan (mode `auto`, `buka`, `tutup`), koreksi status kehadiran, rekap persentase kehadiran, serta ekspor laporan ke format `.xlsx` dan `.csv`.
- **Mahasiswa:** Registrasi mandiri, bergabung ke kelas via kode join 6 karakter, melihat jadwal kuliah terpadu, mengisi presensi pada sesi aktif, serta memantau riwayat dan rekap persentase kehadiran pribadi.
- **Aturan Bisnis Tervalidasi:**
  1. Satu presensi per mahasiswa per sesi pertemuan.
  2. Pengisian presensi hanya diizinkan sesuai waktu sesi aktif.
  3. Mahasiswa hanya dapat mengisi presensi pada kelas yang diikutinya.

## Teknologi & Arsitektur

| Lapisan | Teknologi |
| :--- | :--- |
| Frontend | React 18, Vite, Tailwind CSS, React Router DOM, XLSX |
| Backend | Node.js, Express.js (RESTful API) |
| Database | MySQL 8.4 (10 tabel relasional) |
| Autentikasi & Keamanan | express-session, express-mysql-session, bcryptjs, CSRF token, Helmet, Express-Rate-Limit |
| Deployment | Docker, Docker Compose, Ubuntu Linux VPS, Caddy Reverse Proxy (HTTPS / TLS) |

## Cara Build & Menjalankan dengan Docker

1. Clone repositori dan masuk ke direktori proyek:
   ```bash
   git clone https://github.com/pawlchief/cekin.git
   cd cekin
   ```
2. Salin konfigurasi environment dan sesuaikan nilainya:
   ```bash
   cp .env.example .env
   ```
3. Build image dan jalankan seluruh container di latar belakang:
   ```bash
   docker compose up -d --build
   ```
4. Periksa status container dan log aplikasi:
   ```bash
   docker compose ps
   docker compose logs -f app
   ```

## Struktur Proyek

```text
cekin/
├── client/            # Frontend React + Vite + Tailwind CSS
├── server/            # Backend Express REST API (routes, middleware, lib, config)
├── database/          # Skema relasional MySQL (schema.sql)
├── scripts/           # Migrasi database & inisialisasi akun admin (migrate.js)
├── docs/              # Dokumentasi deployment.md & testing.md
├── Dockerfile
├── compose.yaml
├── .dockerignore
├── .env.example
├── .gitignore
└── README.md
```

## Keamanan Aplikasi

- Password di-hash menggunakan `bcrypt` (cost 12) dan tidak pernah disimpan dalam bentuk plain text.
- Manajemen sesi tersimpan di MySQL dengan cookie `httpOnly`, `SameSite=Strict`, dan `Secure` pada HTTPS.
- Validasi input dan pemeriksaan hak akses peran (RBAC) dilakukan langsung di sisi server.
- Seluruh query database menggunakan parameterized queries untuk mencegah SQL Injection.
- File `.env` dikecualikan dari Git dan Docker image, serta port MySQL hanya dibuka pada `127.0.0.1`.
