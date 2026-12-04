// Modul Pengisian Kehadiran (Issue #34)
//   #36 Form presensi (hadir/izin/sakit)          -> GET /kelas/:kelasId, POST /sesi/:sesiId
//   #37 Validasi satu presensi per mahasiswa/sesi -> POST /sesi/:sesiId (+ UNIQUE uq_presensi di database)
//   #38 Validasi waktu sesi                       -> POST /sesi/:sesiId (lib/sesi.js menghitung status sesi)
//   #39 Validasi mahasiswa terdaftar di kelas     -> semua endpoint mahasiswa dan koreksi
//   #40 Koreksi status oleh dosen                 -> GET /sesi/:sesiId, PUT /sesi/:sesiId/mahasiswa/:mahasiswaId
const router = require('express').Router();
const { q, one } = require('../config/db');
const { requireRole } = require('../middleware/auth');
const V = require('../lib/validate');
const { SESI_COLS, SESI_FROM, STATUS_PRESENSI } = require('../lib/sesi');

const BATAS_PERSEN = 75;
// Mahasiswa hanya boleh memilih tiga status ini. "alpa" hanya lewat koreksi dosen.
const STATUS_MAHASISWA = ['hadir', 'izin', 'sakit'];

const toId = (v) => {
  const n = Number(v);
  return Number.isInteger(n) && n > 0 ? n : null;
};

const ambilSesi = (id) => one(`SELECT ${SESI_COLS} ${SESI_FROM} WHERE s.id = ?`, [id]);

const apakahPeserta = async (kelasId, mahasiswaId) =>
  Boolean(await one('SELECT id FROM kelas_mahasiswa WHERE kelas_id = ? AND mahasiswa_id = ?', [kelasId, mahasiswaId]));

const bukanPeserta = (res) =>
  res.status(403).json({ code: 'BUKAN_PESERTA', error: 'Kamu belum terdaftar di kelas ini.' });

const pesanSesiTertutup = (res, sesi) => {
  if (sesi.status_sesi === 'belum_dibuka') {
    return res.status(409).json({
      code: 'SESI_BELUM_DIBUKA',
      error: `Pertemuan ${sesi.pertemuan_ke} belum dibuka. Presensi dibuka ${sesi.tanggal} pukul ${sesi.jam_mulai || '00:00'}.`
    });
  }
  return res.status(409).json({
    code: 'SESI_DITUTUP',
    error: `Pertemuan ${sesi.pertemuan_ke} sudah ditutup${sesi.jam_selesai ? ` pukul ${sesi.jam_selesai}` : ''}. Hubungi dosen jika perlu koreksi.`
  });
};

const bentukSesi = (s) => ({
  id: s.id,
  kelas_id: s.kelas_id,
  pertemuan_ke: s.pertemuan_ke,
  tanggal: s.tanggal,
  topik: s.topik,
  jam_mulai: s.jam_mulai,
  jam_selesai: s.jam_selesai,
  status_sesi: s.status_sesi
});

// =====================================================================
// MAHASISWA
// =====================================================================

// GET /api/presensi/kelas/:kelasId[?sesi_id=] -> data halaman "Isi Presensi" (#36)
router.get('/kelas/:kelasId', requireRole('mahasiswa'), async (req, res) => {
  const kelasId = toId(req.params.kelasId);
  if (!kelasId) return res.status(400).json({ error: 'ID kelas tidak valid.' });

  // #39: hanya peserta kelas yang boleh melihat dan mengisi presensi.
  if (!(await apakahPeserta(kelasId, req.user.id))) return bukanPeserta(res);

  const kelas = await one(
    `SELECT k.id, k.nama_kelas, k.tahun_ajaran, mk.kode_mk, mk.nama_mk
     FROM kelas k JOIN mata_kuliah mk ON mk.id = k.mata_kuliah_id
     WHERE k.id = ?`,
    [kelasId]
  );
  if (!kelas) return res.status(404).json({ error: 'Kelas tidak ditemukan.' });

  const semua = await q(
    `SELECT ${SESI_COLS}, p.status AS status_saya, p.created_at AS waktu_isi, p.dikoreksi_oleh
     ${SESI_FROM}
     LEFT JOIN presensi p ON p.sesi_id = s.id AND p.mahasiswa_id = ?
     WHERE s.kelas_id = ?
     ORDER BY s.tanggal DESC, s.pertemuan_ke DESC`,
    [req.user.id, kelasId]
  );

  // Sesi yang ditampilkan di form: sesi yang sedang dibuka; kalau tidak ada, sesi terdekat yang
  // belum dibuka; kalau tidak ada juga, sesi terakhir yang sudah ditutup.
  let sesi = null;
  if (req.query.sesi_id !== undefined) {
    const id = toId(req.query.sesi_id);
    sesi = semua.find((s) => s.id === id) || null;
    if (!sesi) return res.status(404).json({ error: 'Sesi tidak ditemukan di kelas ini.' });
  } else {
    sesi =
      semua.find((s) => s.status_sesi === 'dibuka') ||
      [...semua].reverse().find((s) => s.status_sesi === 'belum_dibuka') ||
      semua[0] ||
      null;
  }

  // Rumus sama dengan rekap/dashboard: hanya pertemuan yang tanggalnya sudah tiba yang dihitung.
  const terhitung = semua.filter((s) => s.terhitung);
  const hadir = terhitung.filter((s) => s.status_saya === 'hadir').length;
  const rekap = {
    total: terhitung.length,
    hadir,
    persen: terhitung.length > 0 ? Math.round((hadir / terhitung.length) * 1000) / 10 : null
  };

  const riwayat = semua
    .filter((s) => s.status_saya || s.status_sesi === 'ditutup')
    .map((s) => ({
      sesi_id: s.id,
      pertemuan_ke: s.pertemuan_ke,
      tanggal: s.tanggal,
      status: s.status_saya || 'alpa',
      waktu_isi: s.status_saya ? s.waktu_isi : null,
      dikoreksi: Boolean(s.dikoreksi_oleh)
    }));

  res.json({
    batas: BATAS_PERSEN,
    kelas,
    sesi: sesi
      ? {
          ...bentukSesi(sesi),
          presensi: sesi.status_saya
            ? { status: sesi.status_saya, waktu_isi: sesi.waktu_isi, dikoreksi: Boolean(sesi.dikoreksi_oleh) }
            : null
        }
      : null,
    rekap,
    riwayat
  });
});

// POST /api/presensi/sesi/:sesiId  body: { status: 'hadir' | 'izin' | 'sakit' } (#36 #37 #38 #39)
router.post('/sesi/:sesiId', requireRole('mahasiswa'), async (req, res) => {
  const sesiId = toId(req.params.sesiId);
  if (!sesiId) return res.status(400).json({ error: 'ID sesi tidak valid.' });

  const status = V.oneOf(String(req.body?.status ?? '').toLowerCase(), STATUS_MAHASISWA);
  if (!status) {
    return res.status(400).json({ code: 'STATUS_INVALID', error: 'Pilih status kehadiran: hadir, izin, atau sakit.' });
  }

  const sesi = await ambilSesi(sesiId);
  if (!sesi) return res.status(404).json({ error: 'Sesi tidak ditemukan.' });

  // #39 Mahasiswa harus terdaftar di kelas pemilik sesi.
  if (!(await apakahPeserta(sesi.kelas_id, req.user.id))) return bukanPeserta(res);

  // #38 Presensi hanya bisa diisi saat sesi dibuka.
  if (sesi.status_sesi !== 'dibuka') return pesanSesiTertutup(res, sesi);

  // #37 Satu presensi per mahasiswa per sesi.
  const sudahAda = () =>
    res.status(409).json({ code: 'SUDAH_PRESENSI', error: 'Kamu sudah mengisi presensi untuk sesi ini.' });

  if (await one('SELECT id FROM presensi WHERE sesi_id = ? AND mahasiswa_id = ?', [sesiId, req.user.id])) {
    return sudahAda();
  }

  let insertId;
  try {
    const r = await q('INSERT INTO presensi (sesi_id, mahasiswa_id, status) VALUES (?, ?, ?)', [sesiId, req.user.id, status]);
    insertId = r.insertId;
  } catch (e) {
    // Dua klik/permintaan bersamaan: UNIQUE KEY uq_presensi (sesi_id, mahasiswa_id) menahan yang kedua.
    if (e && e.code === 'ER_DUP_ENTRY') return sudahAda();
    throw e;
  }

  const baru = await one('SELECT status, created_at AS waktu_isi FROM presensi WHERE id = ?', [insertId]);
  res.status(201).json({
    message: `Presensi tercatat: ${status} pada pertemuan ${sesi.pertemuan_ke}.`,
    data: { sesi_id: sesiId, status: baru.status, waktu_isi: baru.waktu_isi }
  });
});

// =====================================================================
// DOSEN
// =====================================================================

// GET /api/presensi/kelas/:kelasId/sesi -> daftar sesi di sebuah kelas (pintu masuk ke koreksi)
router.get('/kelas/:kelasId/sesi', requireRole('dosen'), async (req, res) => {
  const kelasId = toId(req.params.kelasId);
  if (!kelasId) return res.status(400).json({ error: 'ID kelas tidak valid.' });

  const kelas = await one(
    `SELECT k.id, k.nama_kelas, k.tahun_ajaran, mk.kode_mk, mk.nama_mk, mk.dosen_id
     FROM kelas k JOIN mata_kuliah mk ON mk.id = k.mata_kuliah_id
     WHERE k.id = ?`,
    [kelasId]
  );
  if (!kelas) return res.status(404).json({ error: 'Kelas tidak ditemukan.' });
  if (kelas.dosen_id !== req.user.id) {
    return res.status(403).json({ error: 'Kamu hanya bisa melihat sesi kelas milikmu sendiri.' });
  }

  const { jumlah } = await one('SELECT COUNT(*) AS jumlah FROM kelas_mahasiswa WHERE kelas_id = ?', [kelasId]);
  const data = await q(
    `SELECT ${SESI_COLS},
            (SELECT COUNT(*) FROM presensi p
               JOIN kelas_mahasiswa km ON km.kelas_id = s.kelas_id AND km.mahasiswa_id = p.mahasiswa_id
              WHERE p.sesi_id = s.id AND p.status = 'hadir') AS jml_hadir
     ${SESI_FROM}
     WHERE s.kelas_id = ?
     ORDER BY s.tanggal DESC, s.pertemuan_ke DESC`,
    [kelasId]
  );

  const { dosen_id, ...kelasPublik } = kelas;
  res.json({
    kelas: kelasPublik,
    jumlah_mahasiswa: jumlah,
    data: data.map((s) => ({ ...bentukSesi(s), jml_hadir: s.jml_hadir }))
  });
});

// GET /api/presensi/sesi/:sesiId -> detail sesi: ringkasan + status tiap peserta (#40)
router.get('/sesi/:sesiId', requireRole('dosen'), async (req, res) => {
  const sesiId = toId(req.params.sesiId);
  if (!sesiId) return res.status(400).json({ error: 'ID sesi tidak valid.' });

  const sesi = await ambilSesi(sesiId);
  if (!sesi) return res.status(404).json({ error: 'Sesi tidak ditemukan.' });
  if (sesi.dosen_id !== req.user.id) {
    return res.status(403).json({ error: 'Kamu hanya bisa melihat sesi kelas milikmu sendiri.' });
  }

  const peserta = await q(
    `SELECT u.id, u.nama, u.nim_nip,
            p.status, p.created_at AS waktu_isi, p.dikoreksi_oleh, p.alasan_koreksi
     FROM kelas_mahasiswa km
     JOIN users u ON u.id = km.mahasiswa_id
     LEFT JOIN presensi p ON p.sesi_id = ? AND p.mahasiswa_id = km.mahasiswa_id
     WHERE km.kelas_id = ?
     ORDER BY u.nama`,
    [sesiId, sesi.kelas_id]
  );

  const ringkas = { hadir: 0, izin: 0, sakit: 0, alpa: 0, belum: 0 };
  const data = peserta.map((m) => {
    if (m.status) ringkas[m.status] += 1;
    else ringkas.belum += 1;
    return {
      id: m.id,
      nama: m.nama,
      nim_nip: m.nim_nip,
      status: m.status || null,
      waktu_isi: m.status ? m.waktu_isi : null,
      dikoreksi: Boolean(m.dikoreksi_oleh),
      alasan_koreksi: m.alasan_koreksi || null
    };
  });

  res.json({
    sesi: {
      ...bentukSesi(sesi),
      nama_kelas: sesi.nama_kelas,
      nama_mk: sesi.nama_mk,
      kode_mk: sesi.kode_mk,
      tahun_ajaran: sesi.tahun_ajaran
    },
    ringkas,
    data
  });
});

// PUT /api/presensi/sesi/:sesiId/mahasiswa/:mahasiswaId  body: { status, alasan } (#40)
router.put('/sesi/:sesiId/mahasiswa/:mahasiswaId', requireRole('dosen'), async (req, res) => {
  const sesiId = toId(req.params.sesiId);
  const mahasiswaId = toId(req.params.mahasiswaId);
  if (!sesiId || !mahasiswaId) return res.status(400).json({ error: 'ID sesi atau mahasiswa tidak valid.' });

  const status = V.oneOf(String(req.body?.status ?? '').toLowerCase(), STATUS_PRESENSI);
  if (!status) {
    return res.status(400).json({ code: 'STATUS_INVALID', error: 'Status harus hadir, izin, sakit, atau alpa.' });
  }
  const alasan = V.str(req.body?.alasan, { min: 3, max: 200 });
  if (!alasan) {
    return res.status(400).json({ code: 'ALASAN_WAJIB', error: 'Alasan koreksi wajib diisi (3 sampai 200 karakter).' });
  }

  const sesi = await ambilSesi(sesiId);
  if (!sesi) return res.status(404).json({ error: 'Sesi tidak ditemukan.' });
  if (sesi.dosen_id !== req.user.id) {
    return res.status(403).json({ error: 'Kamu hanya bisa mengoreksi presensi di kelas milikmu sendiri.' });
  }

  // #39 Yang dikoreksi harus peserta kelas ini.
  const mhs = await one(
    `SELECT u.id, u.nama
     FROM kelas_mahasiswa km JOIN users u ON u.id = km.mahasiswa_id
     WHERE km.kelas_id = ? AND km.mahasiswa_id = ?`,
    [sesi.kelas_id, mahasiswaId]
  );
  if (!mhs) {
    return res.status(404).json({ code: 'BUKAN_PESERTA', error: 'Mahasiswa ini tidak terdaftar di kelas tersebut.' });
  }

  // Sesi yang belum dimulai belum punya presensi untuk dikoreksi.
  if (sesi.status_sesi === 'belum_dibuka') return pesanSesiTertutup(res, sesi);

  const ada = await one('SELECT id FROM presensi WHERE sesi_id = ? AND mahasiswa_id = ?', [sesiId, mahasiswaId]);
  const ubah = (id) =>
    q(
      `UPDATE presensi
       SET status = ?, dikoreksi_oleh = ?, dikoreksi_at = NOW(), alasan_koreksi = ?
       WHERE id = ?`,
      [status, req.user.id, alasan, id]
    );

  if (ada) {
    await ubah(ada.id);
  } else {
    try {
      await q(
        `INSERT INTO presensi (sesi_id, mahasiswa_id, status, dikoreksi_oleh, dikoreksi_at, alasan_koreksi)
         VALUES (?, ?, ?, ?, NOW(), ?)`,
        [sesiId, mahasiswaId, status, req.user.id, alasan]
      );
    } catch (e) {
      // Mahasiswa kebetulan mengisi presensi di detik yang sama: perbarui baris yang baru terbentuk.
      if (e && e.code === 'ER_DUP_ENTRY') {
        const baru = await one('SELECT id FROM presensi WHERE sesi_id = ? AND mahasiswa_id = ?', [sesiId, mahasiswaId]);
        await ubah(baru.id);
      } else {
        throw e;
      }
    }
  }

  const hasil = await one(
    'SELECT status, created_at AS waktu_isi FROM presensi WHERE sesi_id = ? AND mahasiswa_id = ?',
    [sesiId, mahasiswaId]
  );
  res.json({
    message: `Presensi ${mhs.nama} diubah menjadi ${status}.`,
    data: { mahasiswa_id: mahasiswaId, status: hasil.status, waktu_isi: hasil.waktu_isi, dikoreksi: true, alasan_koreksi: alasan }
  });
});

module.exports = router;