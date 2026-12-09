const MULAI = "TIMESTAMP(s.tanggal, COALESCE(s.jam_mulai, j.jam_mulai, '00:00:00'))";
const SELESAI = "TIMESTAMP(s.tanggal, COALESCE(s.jam_selesai, j.jam_selesai, '23:59:59'))";

const STATUS_SESI_SQL = `CASE
    WHEN s.mode = 'tutup' THEN 'ditutup'
    WHEN NOW() > ${SELESAI} THEN 'ditutup'
    WHEN s.mode = 'buka' THEN 'dibuka'
    WHEN NOW() < ${MULAI} THEN 'belum_dibuka'
    ELSE 'dibuka'
  END`;

const SESI_COLS = `
  s.id, s.kelas_id, s.pertemuan_ke, s.tanggal, s.topik, s.mode,
  TIME_FORMAT(COALESCE(s.jam_mulai, j.jam_mulai), '%H:%i') AS jam_mulai,
  TIME_FORMAT(COALESCE(s.jam_selesai, j.jam_selesai), '%H:%i') AS jam_selesai,
  (s.tanggal <= CURDATE()) AS terhitung,
  ${STATUS_SESI_SQL} AS status_sesi,
  k.nama_kelas, k.tahun_ajaran, mk.kode_mk, mk.nama_mk, mk.dosen_id`;

const SESI_FROM = `
  FROM sesi_pertemuan s
  JOIN kelas k ON k.id = s.kelas_id
  JOIN mata_kuliah mk ON mk.id = k.mata_kuliah_id
  LEFT JOIN (
    SELECT kelas_id, MIN(jam_mulai) AS jam_mulai, MIN(jam_selesai) AS jam_selesai
    FROM jadwal
    GROUP BY kelas_id
  ) j ON j.kelas_id = s.kelas_id`;

const STATUS_PRESENSI = ['hadir', 'izin', 'sakit', 'alpa'];

module.exports = { STATUS_SESI_SQL, SESI_COLS, SESI_FROM, STATUS_PRESENSI };