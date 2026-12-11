# Dokumentasi Deployment - Cekin (Kelompok A5)

## 1. Informasi Server & Domain
- **URL Aplikasi:** https://cekin.erlitaal.my.id
- **Sistem Operasi:** Ubuntu Linux VPS
- **Web Server / Reverse Proxy:** Caddy (HTTPS & sertifikat TLS otomatis via Let's Encrypt)
- **Containerization:** Docker & Docker Compose (Dockerfile, compose.yaml)
- **Database:** MySQL 8.4 (berjalan pada jaringan internal Docker pada 127.0.0.1)

## 2. Konfigurasi Environment
Salin .env.example menjadi .env pada server dan isi APP_URL=https://cekin.erlitaal.my.id, COOKIE_SECURE=true, TRUST_PROXY=true, SESSION_SECRET, DB_NAME, DB_USER, DB_PASSWORD, dan DB_ROOT_PASSWORD.

## 3. Proses Build dan Start Container
1. git clone https://github.com/pawlchief/cekin.git && cd cekin
2. cp .env.example .env
3. docker compose up -d --build
4. docker compose ps && docker compose logs -f app

## 4. Reverse Proxy & Keamanan
- UFW hanya membuka port 22, 80, dan 443.
- Caddy meneruskan trafik HTTPS cekin.erlitaal.my.id ke 127.0.0.1:8080.
