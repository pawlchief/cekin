const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const { q, one } = require('../config/db');
const V = require('../lib/validate');
const { identitasDipakai } = require('../lib/identitas');
const { publicUser } = require('../lib/helpers');
const { killUserSessions } = require('../lib/sessions');
const { USER_COLS } = require('../middleware/auth');

// Batasi tebakan kata sandi lewat fitur ganti email/username: 5 kali gagal -> tunggu 15 menit.
const gagalEmail = new Map();
const MAKS_GAGAL = 5;
const JENDELA = 15 * 60 * 1000;
const terblokir = (id) => {
  const g = gagalEmail.get(id);
  if (!g) return false;
  if (Date.now() > g.sampai) { gagalEmail.delete(id); return false; }
  return g.n >= MAKS_GAGAL;
};
const catatGagal = (id) => {
  const g = gagalEmail.get(id);
  if (!g || Date.now() > g.sampai) gagalEmail.set(id, { n: 1, sampai: Date.now() + JENDELA });
  else g.n += 1;
};

const opsional = (v, max) => (String(v ?? '').trim() === '' ? { ok: true, val: null } : V.str(v, { max }) ? { ok: true, val: String(v).trim() } : { ok: false });

// Edit profil sendiri. NIM/NIP dan peran hanya bisa diubah administrator.
// Email dan username (khusus mahasiswa/dosen) boleh diganti pemilik akun, tapi wajib konfirmasi
// dengan kata sandi saat ini karena keduanya dipakai untuk masuk.
router.put('/', async (req, res) => {
  const b = req.body;
  const errors = [];
  const nama = V.str(b.nama, { min: 2, max: 100 });
  if (!nama) errors.push('Nama wajib diisi (2-100 karakter).');

  const hp = String(b.no_hp ?? '').trim();
  if (hp && !/^[0-9+\-\s]{6,20}$/.test(hp)) errors.push('No. HP hanya boleh angka, spasi, + atau - (6-20 karakter).');

  // Email: hanya diproses bila berubah.
  let email = req.user.email;
  const emailInput = b.email !== undefined && String(b.email).trim().toLowerCase() !== String(req.user.email).toLowerCase();
  const emailBaru = emailInput ? V.email(b.email) : null;
  if (emailInput && !emailBaru) errors.push('Format email tidak valid.');

  // Username admin disimpan di nim_nip.
  // Username mahasiswa/dosen disimpan di username.
  const isAdmin = req.user.role === 'admin';
  const usernameLama = isAdmin
    ? req.user.nim_nip
    : (req.user.username ?? null);

  let usernameBaru = usernameLama;
  let usernameInput = false;

  if (b.username !== undefined) {
    const mentah = String(b.username ?? '').trim();

    if (isAdmin && mentah === '') {
      errors.push('Username admin wajib diisi.');
    } else if (mentah === '') {
      // Mahasiswa/dosen boleh menghapus username.
      usernameBaru = null;
    } else {
      const v = V.username(mentah);
      if (!v) {
        errors.push('Username 3-30 karakter, diawali huruf, hanya huruf, angka, titik, strip, atau garis bawah.');
      } else {
        usernameBaru = v;
      }
    }

    usernameInput =
      !errors.some((e) => e.startsWith('Username')) &&
      usernameBaru !== usernameLama;
  }

  // Mengganti email/username = mengganti kunci masuk, jadi butuh kata sandi saat ini.
  if ((emailBaru || usernameInput) && !errors.length) {
    if (terblokir(req.user.id)) errors.push('Terlalu banyak percobaan. Coba lagi dalam 15 menit.');
    else {
      const row = await one('SELECT password_hash FROM users WHERE id = ?', [req.user.id]);
      const benar = typeof b.password_saat_ini === 'string' && b.password_saat_ini !== '' && (await bcrypt.compare(b.password_saat_ini, row.password_hash));
      if (!benar) {
        catatGagal(req.user.id);
        errors.push('Kata sandi saat ini salah. Kata sandi diperlukan untuk mengganti email atau username.');
      } else {
        if (emailBaru) {
          if (await one('SELECT id FROM users WHERE email = ? AND id <> ?', [emailBaru, req.user.id])) errors.push('Email sudah dipakai akun lain.');
          else email = emailBaru;
        }
        if (usernameInput && await identitasDipakai(usernameBaru, req.user.id)) {
        errors.push('Username sudah dipakai akun lain.');
        }
      }
    }
  }

  let { program_studi, angkatan, departemen, jabatan } = req.user;
  if (req.user.role === 'mahasiswa') {
    const ps = opsional(b.program_studi, 100);
    if (!ps.ok) errors.push('Program studi maksimal 100 karakter.');
    else program_studi = ps.val;
    if (String(b.angkatan ?? '').trim() === '') angkatan = null;
    else {
      const a = V.int(b.angkatan, { min: 1990, max: new Date().getFullYear() + 1 });
      if (!a) errors.push('Angkatan harus berupa tahun, mis. 2022.');
      else angkatan = a;
    }
  } else if (req.user.role === 'dosen') {
    const d = opsional(b.departemen, 100);
    const j = opsional(b.jabatan, 100);
    if (!d.ok) errors.push('Departemen maksimal 100 karakter.'); else departemen = d.val;
    if (!j.ok) errors.push('Jabatan maksimal 100 karakter.'); else jabatan = j.val;
  }
  if (errors.length) return res.status(400).json({ errors });

  try {
    const kolomUsername = isAdmin ? 'nim_nip' : 'username';

    await q(
      `UPDATE users SET nama = ?, email = ?, ${kolomUsername} = ?, no_hp = ?, program_studi = ?, angkatan = ?, departemen = ?, jabatan = ? WHERE id = ?`,
      [
        nama,
        email,
        usernameBaru,
        hp || null,
        program_studi ?? null,
        angkatan ?? null,
        departemen ?? null,
        jabatan ?? null,
        req.user.id
      ]
    );
  } catch (e) {
    if (e.code === 'ER_DUP_ENTRY') return res.status(400).json({ errors: [/username/.test(e.message) ? 'Username sudah dipakai akun lain.' : 'Email sudah dipakai akun lain.'] });
    throw e;
  }
  const emailBerubah = email.toLowerCase() !== String(req.user.email).toLowerCase();
  const usernameBerubah = usernameBaru !== usernameLama;
  if (emailBerubah || usernameBerubah) {
    gagalEmail.delete(req.user.id);
    await killUserSessions(req.user.id, req.sessionID); // keluarkan perangkat lain
  }
  const fresh = await one(`SELECT ${USER_COLS} FROM users WHERE id = ?`, [req.user.id]);
  const diganti = [emailBerubah && 'email', usernameBerubah && 'username'].filter(Boolean).join(' dan ');
  res.json({ user: publicUser(fresh), message: diganti ? `Profil dan ${diganti} diperbarui. Perangkat lain sudah dikeluarkan.` : 'Profil diperbarui.' });
});

// ---------- Foto profil ----------
// Disimpan di tabel user_foto. Browser mengecilkan foto lebih dulu (persegi 320 px),
// server tetap memeriksa tipe asli file lewat byte awal, bukan dari header yang dikirim.
const deteksiMime = (b) => {
  if (b.length > 12 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'image/jpeg';
  if (b.length > 12 && b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'image/png';
  if (b.length > 12 && b.subarray(0, 4).toString('latin1') === 'RIFF' && b.subarray(8, 12).toString('latin1') === 'WEBP') return 'image/webp';
  return null;
};

router.put('/foto', express.raw({ type: ['image/jpeg', 'image/png', 'image/webp'], limit: '300kb' }), async (req, res) => {
  const buf = req.body;
  if (!Buffer.isBuffer(buf) || !buf.length) return res.status(400).json({ errors: ['Pilih file foto (JPG, PNG, atau WebP).'] });
  const mime = deteksiMime(buf);
  if (!mime) return res.status(400).json({ errors: ['File bukan foto yang valid (JPG, PNG, atau WebP).'] });

  await q('INSERT INTO user_foto (user_id, mime, data) VALUES (?, ?, ?) ON DUPLICATE KEY UPDATE mime = VALUES(mime), data = VALUES(data)',
    [req.user.id, mime, buf]);
  await q('UPDATE users SET foto_updated_at = NOW(3) WHERE id = ?', [req.user.id]);
  const fresh = await one(`SELECT ${USER_COLS} FROM users WHERE id = ?`, [req.user.id]);
  res.json({ user: publicUser(fresh), message: 'Foto profil diperbarui.' });
});

router.delete('/foto', async (req, res) => {
  await q('DELETE FROM user_foto WHERE user_id = ?', [req.user.id]);
  await q('UPDATE users SET foto_updated_at = NULL WHERE id = ?', [req.user.id]);
  const fresh = await one(`SELECT ${USER_COLS} FROM users WHERE id = ?`, [req.user.id]);
  res.json({ user: publicUser(fresh), message: 'Foto profil dihapus.' });
});

router.get('/foto/:id', async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id < 1) return res.status(404).end();
  const row = await one('SELECT mime, data FROM user_foto WHERE user_id = ?', [id]);
  if (!row) return res.status(404).end();
  res.set({ 'Content-Type': row.mime, 'Cache-Control': 'private, max-age=86400', 'X-Content-Type-Options': 'nosniff' });
  res.send(row.data);
});

router.post('/password', async (req, res) => {
  const { lama, baru, konfirmasi } = req.body;
  const errors = [];
  const row = await one('SELECT password_hash FROM users WHERE id = ?', [req.user.id]);
  if (typeof lama !== 'string' || !(await bcrypt.compare(lama, row.password_hash))) errors.push('Kata sandi saat ini salah.');
  const pwErr = V.passwordError(baru);
  if (pwErr) errors.push(pwErr);
  else if (baru !== konfirmasi) errors.push('Konfirmasi kata sandi baru tidak sama.');
  else if (baru === lama) errors.push('Kata sandi baru harus berbeda dari yang lama.');
  if (errors.length) return res.status(400).json({ errors });

  await q('UPDATE users SET password_hash = ? WHERE id = ?', [await bcrypt.hash(baru, 12), req.user.id]);
  await killUserSessions(req.user.id, req.sessionID); // keluarkan perangkat lain
  res.json({ message: 'Kata sandi diganti. Perangkat lain sudah dikeluarkan.' });
});

module.exports = router;