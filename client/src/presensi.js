// Helper bersama untuk modul Pengisian Kehadiran (#34).

export const STATUS_LABEL = { hadir: 'Hadir', izin: 'Izin', sakit: 'Sakit', alpa: 'Alpa', belum: 'Belum presensi' };

// Warna badge mengikuti Figma: hadir hijau, izin kuning, sakit biru muda, alpa merah, belum abu-abu.
export const STATUS_BADGE = {
  hadir: 'badge bg-[#dcfce7] text-ok',
  izin: 'badge bg-[#fef3c7] text-[#b45309]',
  sakit: 'badge bg-[#e0f2fe] text-[#0284c7]',
  alpa: 'badge bg-[#fee2e2] text-bad',
  belum: 'badge bg-[#eef2f9] text-muted'
};

// Warna tombol pilihan status saat terpilih.
export const STATUS_PILIHAN = {
  hadir: { box: 'border-ok bg-[#dcfce7] text-ok', dot: 'border-ok bg-ok' },
  izin: { box: 'border-warn bg-[#fef3c7] text-[#b45309]', dot: 'border-warn bg-warn' },
  sakit: { box: 'border-[#0284c7] bg-[#e0f2fe] text-[#0284c7]', dot: 'border-[#0284c7] bg-[#0284c7]' },
  alpa: { box: 'border-bad bg-[#fee2e2] text-bad', dot: 'border-bad bg-bad' }
};

export const BADGE_SESI = {
  dibuka: ['badge bg-[#dcfce7] text-ok', 'Dibuka'],
  belum_dibuka: ['badge bg-[#eef2f9] text-muted', 'Belum dibuka'],
  ditutup: ['badge bg-[#eef2f9] text-muted', 'Ditutup']
};

// '2026-11-23 08:04:11' -> '08:04'
export const jam = (waktu) => (typeof waktu === 'string' && waktu.length >= 16 ? waktu.slice(11, 16) : '–');

const tgl = (s, opsi) => (s ? new Intl.DateTimeFormat('id-ID', opsi).format(new Date(`${s}T00:00:00`)) : '–');
// 'Senin, 23 Nov 2026'
export const hariTanggal = (s) => tgl(s, { weekday: 'long', day: 'numeric', month: 'short', year: 'numeric' });
// 'Senin, 30 Nov'
export const hariTanggalPendek = (s) => tgl(s, { weekday: 'long', day: 'numeric', month: 'short' });
// '88' -> '88%', '33.3' -> '33,3%'
export const persen = (n) => (n == null ? '–' : `${String(n).replace('.', ',')}%`);