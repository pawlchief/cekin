const router = require('express').Router();
const { q, one } = require('../config/db');
const { requireRole } = require('../middleware/auth');
const { SESI_COLS, SESI_FROM } = require('../lib/sesi');
const { bacaIsian } = require('../lib/isianSesi');

router.use(requireRole('dosen'));

const toId = (v) => {
  const n = Number(v);
  return Number.isInteger(n) && n > 0 ? n : null;
};
const hm = (t) => String(t).slice(0, 5);

const ambilSesi = (id) => one(`SELECT ${SESI_COLS}, (s.tanggal = CURDATE()) AS hari_ini ${SESI_FROM} WHERE s.id = ?`, [id]);

// Dosen hanya boleh mengelola sesi pada kelas miliknya.
async function kelasMilik(req, res, kelasId) {
  const id = toId(kelasId);
  const kelas = id
    ? await one(
        `SELECT k.id, k.nama_kelas, mk.kode_mk, mk.nama_mk, mk.dosen_id
         FROM kelas k JOIN mata_kuliah mk ON mk.id = k.mata_kuliah_id WHERE k.id = ?`,
        [id]
      )
    : null;
  if (!kelas) { res.status(404).json({ error: 'Kelas tidak ditemukan.' }); return null; }
  if (kelas.dosen_id !== req.user.id) { res.status(403).json({ error: 'Kamu hanya bisa mengelola sesi kelas milikmu sendiri.' }); return null; }
  return kelas;
}

async function sesiMilik(req, res, sesiId) {
  const id = toId(sesiId);
  const s = id ? await ambilSesi(id) : null;
  if (!s) { res.status(404).json({ error: 'Sesi tidak ditemukan.' }); return null; }
  if (s.dosen_id !== req.user.id) { res.status(403).json({ error: 'Kamu hanya bisa mengelola sesi kelas milikmu sendiri.' }); return null; }
  return s;
}

async function adaJadwal(kelasId) {
  return Boolean(await one('SELECT id FROM jadwal WHERE kelas_id = ?', [kelasId]));
}

// GET /api/sesi/form?kelas_id=1 -> data awal form "Buat Sesi" (jam dari jadwal, pertemuan berikutnya)
router.get('/form', async (req, res) => {
  const kelas = await kelasMilik(req, res, req.query.kelas_id);
  if (!kelas) return;
  const jadwal = await one('SELECT jam_mulai, jam_selesai FROM jadwal WHERE kelas_id = ?', [kelas.id]);
  const maks = await one('SELECT COALESCE(MAX(pertemuan_ke), 0) AS m FROM sesi_pertemuan WHERE kelas_id = ?', [kelas.id]);
  res.json({
    kelas: { id: kelas.id, nama_kelas: kelas.nama_kelas, nama_mk: kelas.nama_mk, kode_mk: kelas.kode_mk },
    jadwal: jadwal ? { jam_mulai: hm(jadwal.jam_mulai), jam_selesai: hm(jadwal.jam_selesai) } : null,
    pertemuan_berikutnya: Number(maks.m) + 1
  });
});

// GET /api/sesi/:id -> data sesi untuk form ubah
router.get('/:id', async (req, res) => {
  const s = await sesiMilik(req, res, req.params.id);
  if (!s) return;
  res.json({
    sesi: {
      id: s.id, kelas_id: s.kelas_id, pertemuan_ke: s.pertemuan_ke, tanggal: s.tanggal,
      jam_mulai: s.jam_mulai, jam_selesai: s.jam_selesai, topik: s.topik, status_sesi: s.status_sesi
    }
  });
});

// POST /api/sesi -> buat sesi
router.post('/', async (req, res) => {
  const kelas = await kelasMilik(req, res, req.body?.kelas_id);
  if (!kelas) return;

  const v = bacaIsian(req.body);
  if (v.error) return res.status(400).json({ error: v.error });
  const d = v.data;

  // Tanpa jam sendiri, jam sesi mengikuti jadwal kelas, jadi jadwalnya harus ada.
  if (!d.jam_mulai && !(await adaJadwal(kelas.id))) {
    return res.status(400).json({ error: 'Kelas ini belum punya jadwal. Isi waktu buka dan tutup sesi.' });
  }

  let ke = d.pertemuan_ke;
  if (!ke) {
    const maks = await one('SELECT COALESCE(MAX(pertemuan_ke), 0) AS m FROM sesi_pertemuan WHERE kelas_id = ?', [kelas.id]);
    ke = Number(maks.m) + 1;
  }

  let hasil;
  try {
    hasil = await q(
      'INSERT INTO sesi_pertemuan (kelas_id, pertemuan_ke, tanggal, topik, jam_mulai, jam_selesai) VALUES (?, ?, ?, ?, ?, ?)',
      [kelas.id, ke, d.tanggal, d.topik, d.jam_mulai, d.jam_selesai]
    );
  } catch (e) {
    if (e && e.code === 'ER_DUP_ENTRY') return res.status(409).json({ error: `Pertemuan ${ke} sudah ada di kelas ini.` });
    throw e;
  }
  const baru = await ambilSesi(hasil.insertId);
  res.status(201).json({ message: `Pertemuan ${ke} berhasil dibuat.`, data: { id: baru.id, pertemuan_ke: baru.pertemuan_ke, tanggal: baru.tanggal, status_sesi: baru.status_sesi } });
});

// PUT /api/sesi/:id -> ubah sesi (pengaturan buka/tutup manual dikembalikan ke otomatis)
router.put('/:id', async (req, res) => {
  const s = await sesiMilik(req, res, req.params.id);
  if (!s) return;

  const v = bacaIsian(req.body);
  if (v.error) return res.status(400).json({ error: v.error });
  const d = v.data;

  if (!d.jam_mulai && !(await adaJadwal(s.kelas_id))) {
    return res.status(400).json({ error: 'Kelas ini belum punya jadwal. Isi waktu buka dan tutup sesi.' });
  }
  const ke = d.pertemuan_ke || s.pertemuan_ke;

  try {
    await q(
      `UPDATE sesi_pertemuan
       SET pertemuan_ke = ?, tanggal = ?, topik = ?, jam_mulai = ?, jam_selesai = ?, mode = 'auto'
       WHERE id = ?`,
      [ke, d.tanggal, d.topik, d.jam_mulai, d.jam_selesai, s.id]
    );
  } catch (e) {
    if (e && e.code === 'ER_DUP_ENTRY') return res.status(409).json({ error: `Pertemuan ${ke} sudah ada di kelas ini.` });
    throw e;
  }
  res.json({ message: `Pertemuan ${ke} berhasil diperbarui.` });
});

// DELETE /api/sesi/:id -> hapus sesi beserta presensinya (cascade)
router.delete('/:id', async (req, res) => {
  const s = await sesiMilik(req, res, req.params.id);
  if (!s) return;
  await q('DELETE FROM sesi_pertemuan WHERE id = ?', [s.id]);
  res.json({ message: `Pertemuan ${s.pertemuan_ke} dihapus.` });
});

// POST /api/sesi/:id/buka -> buka sesi lebih awal (hanya pada tanggalnya) atau batalkan penutupan manual
router.post('/:id/buka', async (req, res) => {
  const s = await sesiMilik(req, res, req.params.id);
  if (!s) return;

  if (s.status_sesi === 'belum_dibuka') {
    if (!s.hari_ini) {
      return res.status(409).json({ error: `Sesi ini dijadwalkan ${s.tanggal}. Sesi hanya bisa dibuka pada tanggalnya; ubah tanggal sesi bila perlu.` });
    }
    await q("UPDATE sesi_pertemuan SET mode = 'buka' WHERE id = ?", [s.id]);
    return res.json({ message: `Pertemuan ${s.pertemuan_ke} dibuka. Mahasiswa sudah bisa mengisi presensi.` });
  }

  if (s.mode === 'tutup') {
    await q("UPDATE sesi_pertemuan SET mode = 'auto' WHERE id = ?", [s.id]);
    const baru = await ambilSesi(s.id);
    return res.json({
      message: baru.status_sesi === 'dibuka'
        ? `Pertemuan ${s.pertemuan_ke} dibuka kembali.`
        : 'Penutupan manual dicabut, tetapi waktu sesi sudah lewat. Ubah jam sesi bila ingin membukanya lagi.'
    });
  }

  res.status(409).json({ error: 'Sesi ini tidak bisa dibuka.' });
});

// POST /api/sesi/:id/tutup -> tutup sesi yang sedang dibuka
router.post('/:id/tutup', async (req, res) => {
  const s = await sesiMilik(req, res, req.params.id);
  if (!s) return;
  if (s.status_sesi !== 'dibuka') return res.status(409).json({ error: 'Hanya sesi yang sedang dibuka yang bisa ditutup.' });
  await q("UPDATE sesi_pertemuan SET mode = 'tutup' WHERE id = ?", [s.id]);
  res.json({ message: `Pertemuan ${s.pertemuan_ke} ditutup.` });
});

module.exports = router;