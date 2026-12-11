// Menjalankan database/schema.sql. Aman dijalankan berulang.
require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });
const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

(async () => {
  const sql = fs.readFileSync(path.join(__dirname, '..', 'database', 'schema.sql'), 'utf8');
  let conn;

  for (let i = 1; i <= 30; i++) {
    try {
      conn = await mysql.createConnection({
        host: process.env.DB_HOST || '127.0.0.1',
        port: Number(process.env.DB_PORT || 3308),
        user: process.env.DB_USER,
        password: process.env.DB_PASSWORD,
        database: process.env.DB_NAME,
        multipleStatements: true
      });
      break;
    } catch (e) {
      console.log(`Menunggu database (${i}/30): ${e.code || e.message}`);
      await sleep(2000);
    }
  }

  if (!conn) {
    console.error('Tidak bisa terhubung ke database.');
    process.exit(1);
  }

  try {
    await conn.query(sql);

    // Upgrade kolom users untuk database lama.
    const [userCols] = await conn.query(
      "SELECT COLUMN_NAME FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'users'"
    );

    const userHave = new Set(userCols.map((c) => c.COLUMN_NAME));

    const userTambah = {
      no_hp: 'VARCHAR(20) NULL',
      program_studi: 'VARCHAR(100) NULL',
      angkatan: 'SMALLINT UNSIGNED NULL',
      departemen: 'VARCHAR(100) NULL',
      jabatan: 'VARCHAR(100) NULL',
      last_login_at: 'DATETIME NULL',
      username: 'VARCHAR(30) NULL'
    };

    for (const [nama, def] of Object.entries(userTambah)) {
      if (!userHave.has(nama)) {
        await conn.query(`ALTER TABLE users ADD COLUMN ${nama} ${def}`);
        console.log(`Kolom users.${nama} ditambahkan.`);
      }
    }

    const [idxUsername] = await conn.query(
      "SELECT 1 FROM information_schema.STATISTICS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'users' AND INDEX_NAME = 'uq_users_username' LIMIT 1"
    );
    if (idxUsername.length === 0) {
      await conn.query('ALTER TABLE users ADD UNIQUE KEY uq_users_username (username)');
      console.log('Indeks unik users.username ditambahkan.');
    }

    await conn.query(
      "ALTER TABLE users MODIFY status ENUM('pending','aktif','ditolak','nonaktif') NOT NULL DEFAULT 'pending'"
    );

    // Upgrade tabel password_resets untuk OTP.
    const [resetCols] = await conn.query(
      "SELECT COLUMN_NAME FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'password_resets'"
    );

    const resetHave = new Set(resetCols.map((c) => c.COLUMN_NAME));

    const resetTambah = {
      attempts: 'TINYINT UNSIGNED NOT NULL DEFAULT 0',
      verified_at: 'DATETIME NULL'
    };

    for (const [nama, def] of Object.entries(resetTambah)) {
      if (!resetHave.has(nama)) {
        await conn.query(`ALTER TABLE password_resets ADD COLUMN ${nama} ${def}`);
        console.log(`Kolom password_resets.${nama} ditambahkan.`);
      }
    }

    // Satu kelas = satu jadwal mingguan: tambahkan indeks UNIQUE pada tabel lama.
    const [uqJadwal] = await conn.query(
      "SELECT 1 FROM information_schema.STATISTICS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'jadwal' AND INDEX_NAME = 'uq_jadwal_kelas' LIMIT 1"
    );

    if (!uqJadwal.length) {
      const [ganda] = await conn.query(
        'SELECT kelas_id FROM jadwal GROUP BY kelas_id HAVING COUNT(*) > 1'
      );

      if (ganda.length) {
        console.warn(
          `PERINGATAN: kelas_id ${ganda.map((g) => g.kelas_id).join(', ')} punya lebih dari satu jadwal. ` +
          'Hapus jadwal gandanya dulu, lalu jalankan npm run db:init lagi.'
        );
      } else {
        await conn.query('ALTER TABLE jadwal ADD UNIQUE KEY uq_jadwal_kelas (kelas_id)');
        console.log('Indeks UNIQUE jadwal.kelas_id ditambahkan.');
      }
    }

    // Upgrade sesi_pertemuan dan presensi untuk modul Pengisian Kehadiran (#34).
    const tambahKolom = async (tabel, kolom) => {
      const [cols] = await conn.query(
        'SELECT COLUMN_NAME FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ?',
        [tabel]
      );
      const have = new Set(cols.map((c) => c.COLUMN_NAME));

      for (const [nama, def] of Object.entries(kolom)) {
        if (!have.has(nama)) {
          await conn.query(`ALTER TABLE ${tabel} ADD COLUMN ${nama} ${def}`);
          console.log(`Kolom ${tabel}.${nama} ditambahkan.`);
        }
      }
    };

    await tambahKolom('sesi_pertemuan', {
      jam_mulai: 'TIME NULL',
      jam_selesai: 'TIME NULL',
      mode: "ENUM('auto','buka','tutup') NOT NULL DEFAULT 'auto'"
    });

    await tambahKolom('presensi', {
      dikoreksi_oleh: 'INT UNSIGNED NULL',
      dikoreksi_at: 'DATETIME NULL',
      alasan_koreksi: 'VARCHAR(200) NULL'
    });

    const [fkKoreksi] = await conn.query(
      "SELECT 1 FROM information_schema.TABLE_CONSTRAINTS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'presensi' AND CONSTRAINT_NAME = 'fk_presensi_koreksi' LIMIT 1"
    );

    if (!fkKoreksi.length) {
      await conn.query(
        'ALTER TABLE presensi ADD CONSTRAINT fk_presensi_koreksi FOREIGN KEY (dikoreksi_oleh) REFERENCES users(id) ON DELETE SET NULL'
      );
      console.log('Foreign key presensi.dikoreksi_oleh ditambahkan.');
    }

    const [[{ jumlahAdmin }]] = await conn.query("SELECT COUNT(*) AS jumlahAdmin FROM users WHERE role = 'admin'");
    if (Number(jumlahAdmin) === 0) {
      const { ADMIN_NAMA = 'Admin Cekin', ADMIN_EMAIL, ADMIN_USERNAME = 'admin', ADMIN_PASSWORD } = process.env;
      if (!ADMIN_EMAIL || !ADMIN_PASSWORD) {
        console.log('Belum ada admin. Isi ADMIN_EMAIL dan ADMIN_PASSWORD di .env, lalu jalankan npm run db:init lagi.');
      } else {
        const V = require('../server/lib/validate');
        const email = V.email(ADMIN_EMAIL);
        const username = V.nimNip(ADMIN_USERNAME);
        const pwErr = V.passwordError(ADMIN_PASSWORD);
        if (!email || !username || pwErr) {
          console.warn('ADMIN_EMAIL / ADMIN_USERNAME / ADMIN_PASSWORD di .env tidak valid.' + (pwErr ? ` ${pwErr}` : ''));
        } else {
          try {
            const hash = await require('bcryptjs').hash(ADMIN_PASSWORD, 12);
            await conn.query(
              "INSERT INTO users (nama, email, nim_nip, password_hash, role, status) VALUES (?, ?, ?, ?, 'admin', 'aktif')",
              [ADMIN_NAMA, email, username, hash]
            );
            console.log(`Akun admin dibuat. Masuk dengan username "${username}".`);
          } catch (e) {
            if (e.code !== 'ER_DUP_ENTRY') throw e;
            console.warn('Admin tidak dibuat: email atau username itu sudah dipakai akun lain. Ganti ADMIN_EMAIL / ADMIN_USERNAME di .env.');
          }
        }
      }
    }
    // Rapikan nama kelas lama: buang awalan "Kelas " karena tampilan sudah menambahkannya sendiri
    // (mencegah "Kelas Kelas A"). Aman diulang: setelah bersih, tidak ada baris yang cocok lagi.
    const [bersih] = await conn.query(
      "UPDATE kelas SET nama_kelas = TRIM(SUBSTRING(nama_kelas, 7)) WHERE LOWER(nama_kelas) LIKE 'kelas %' AND TRIM(SUBSTRING(nama_kelas, 7)) <> ''"
    );
    if (bersih.affectedRows) console.log(`Nama kelas dirapikan: ${bersih.affectedRows} baris.`);

    console.log('Skema database siap.');
  } finally {
    await conn.end();
  }
})().catch((e) => {
  console.error('Migrasi database gagal:', e.message);
  process.exit(1);
});