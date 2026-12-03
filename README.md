# Cekin: Sistem Presensi Perkuliahan

> Presensi kampus, tanpa ribet.

Aplikasi web untuk mencatat dan merekap kehadiran mahasiswa. Dikerjakan **Kelompok A5** sebagai tugas besar mata kuliah Pengembangan Aplikasi Web. Desain mengikuti Figma "Sistem Presensi Perkuliahan - Kelompok A5".

## Fitur

**Untuk semua pengguna**
- Login dengan **NIM, NIP, atau username** (email juga diterima)
- Dashboard dan profil sesuai peran, ubah profil, dan ganti password
- Lupa password dengan **kode OTP** lewat email (berlaku 5 menit, maksimal 5 kali percobaan)
- Tampilan responsif: sidebar di desktop, bottom bar di mobile

**Admin**
- Menyetujui atau menolak pendaftaran dosen
- Menambah, menonaktifkan/mengaktifkan, mereset password, dan menghapus akun
- Melihat dan menghapus data kelas dari semua dosen

**Dosen**
- Mengelola mata kuliah dan kelas, dengan **kode join acak 6 karakter** (generate ulang, buka/tutup pendaftaran)
- Mengatur jadwal kelas dengan **pengecekan jadwal bentrok**
- Memantau peserta kelas, melihat **rekap persentase kehadiran**, dan membuat **laporan presensi** (per sesi, kelas, dan periode, dengan filter kelas, tanggal, dan status)
- **Ekspor laporan** ke CSV dan Excel (format rapi di Excel maupun WPS Office)

**Mahasiswa**
- Bergabung ke kelas dengan kode join
- Melihat jadwal kuliah, kelas yang diikuti, dan rekap kehadiran sendiri
- Melihat **riwayat presensi pribadi**

## Teknologi

| Bagian | Yang dipakai |
|---|---|
| Frontend | React 18, Vite, Tailwind CSS (SPA) |
| Backend | Node.js, Express (REST API) |
| Database | MySQL 8.4 |
| Autentikasi | Session berbasis cookie (disimpan di MySQL), password di-hash dengan bcrypt |
| Otorisasi | RBAC (admin, dosen, mahasiswa) ditambah pengecekan kepemilikan data |
| Deployment | Docker dan Docker Compose, reverse proxy Caddy untuk HTTPS |

```
Browser --> Express (API + React hasil build) --> MySQL
```

## Menjalankan dengan Docker

Butuh Docker Desktop (atau Docker Engine di server).

```bash
git clone https://github.com/pawlchief/cekin.git
cd cekin
cp .env.example .env        # lalu isi nilainya (lihat tabel di bawah)
docker compose up -d --build
docker compose ps           # app dan db harus running, app "healthy"
```

Buka **http://localhost:8080**. Log aplikasi: `docker compose logs -f app`.

Variabel penting di `.env`:

| Variabel | Isi |
|---|---|
| `SESSION_SECRET` | String acak minimal 32 karakter: `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"` |
| `DB_NAME`, `DB_USER`, `DB_PASSWORD`, `DB_ROOT_PASSWORD` | Konfigurasi MySQL (password kuat) |
| `ADMIN_EMAIL`, `ADMIN_USERNAME`, `ADMIN_PASSWORD` | Admin pertama (password minimal 8 karakter, huruf dan angka) |
| `SMTP_*`, `MAIL_FROM` | Opsional. Kosong = kode OTP tampil di log server |
| `COOKIE_SECURE`, `TRUST_PROXY` | `true` bila sudah HTTPS di belakang Caddy/Nginx |

Jangan pernah meng-commit file `.env`.

**Admin pertama:** `npm run db:init` (dijalankan otomatis saat container app menyala) membuat admin dari `ADMIN_*` bila belum ada admin. Masuk dengan username yang diisi di `ADMIN_USERNAME`. Kalau admin belum terbuat, angkat satu akun terdaftar lewat SQL:

```sql
UPDATE users SET role = 'admin', status = 'aktif' WHERE email = 'email-akun-itu';
```

## Menjalankan untuk pengembangan

Butuh Node.js 20 atau lebih baru.

```bash
cp .env.example .env
docker compose up -d db     # hanya database
npm install
npm run db:init             # membuat atau memperbarui tabel (aman diulang)
npm run dev                 # API dan React
```

Buka **http://localhost:5174**.

| Layanan | Alamat |
|---|---|
| Aplikasi (Docker) | http://localhost:8080 |
| React (mode dev) | http://localhost:5174 |
| API (mode dev) | http://localhost:3001 |
| MySQL | 127.0.0.1:3308 |

Setiap `git pull` yang menambah tabel baru perlu diikuti `npm run db:init`. Di mode Docker cukup `docker compose up -d --build`.

## Peran dan hak akses

| Peran | Cara mendapatkan akun | Hak akses |
|---|---|---|
| Admin | Dibuat dari konfigurasi server atau oleh admin lain, tidak bisa mendaftar sendiri | Kelola akun, lihat dan hapus semua data |
| Dosen | Daftar sendiri, **menunggu persetujuan admin** | Mengelola mata kuliah, kelas, dan jadwal **miliknya** |
| Mahasiswa | Daftar sendiri, langsung aktif | Melihat dan bergabung ke kelas, jadwal, dan rekap miliknya |

Hak akses dicek di server (`requireRole`), bukan hanya disembunyikan di tampilan.

## Keamanan

- Password di-hash dengan bcrypt (cost 12), tidak pernah disimpan sebagai teks asli
- Session di server (tabel `sessions`), cookie `httpOnly` dan `SameSite=Strict`, dibuat ulang saat login
- Akses langsung dicabut saat akun dinonaktifkan, ditolak, dihapus, atau password diganti
- Token CSRF pada setiap request yang mengubah data, header keamanan lewat Helmet, dan pembatasan percobaan login
- Query memakai parameter (bukan sambungan teks), dan input divalidasi di server
- Rahasia hanya ada di `.env` (tidak masuk Git maupun image Docker), dan port database hanya terbuka di `127.0.0.1`

## Struktur proyek

```
cekin/
├── server/            API Express (routes, middleware, lib, config)
├── client/            React + Vite + Tailwind (src/pages, src/components)
├── database/          schema.sql
├── scripts/           migrate.js (menyiapkan tabel dan admin pertama)
├── docs/              deployment.md, testing.md
├── Dockerfile
├── compose.yaml
├── .dockerignore
├── .env.example
├── .gitignore
└── README.md
```

## Dokumentasi

- [Panduan deployment: Docker, VPS, domain, HTTPS](docs/deployment.md)
- [Skenario pengujian](docs/testing.md)

## Cara kerja tim

- Satu branch per issue (`feat/<nomor>-<nama>`), commit dan Pull Request menyebut nomor issue (`Closes #11`)
- Branch `main` dilindungi: perubahan lewat Pull Request dan review
- Sebelum mulai bekerja: `git pull origin main`

## Tim Kelompok A5

| Nama | NIM |
|---|---|
| Erlita | [ISI NIM] |
| Adi Satria Permana | [ISI NIM] |
| Faiz | [ISI NIM] |
| Adi Karunia | [ISI NIM] |
| Alya | [ISI NIM] |
| [ISI nama anggota lain] | [ISI NIM] |

---

Dibuat sebagai tugas besar UAS, Pengembangan Aplikasi Website.
