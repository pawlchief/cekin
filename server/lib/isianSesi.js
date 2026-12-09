// Membaca dan memvalidasi isian form sesi (fungsi murni, mudah diuji).
const WAKTU = /^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/;
const TANGGAL = /^(\d{4})-(\d{2})-(\d{2})$/;

function tanggalValid(t) {
  const m = TANGGAL.exec(t);
  if (!m) return false;
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const dt = new Date(y, mo - 1, d);               // 31 Februari akan bergeser ke Maret, jadi dicek ulang
  return dt.getFullYear() === y && dt.getMonth() === mo - 1 && dt.getDate() === d;
}

// Hasil: { error } atau { data }. Jam kosong (keduanya) = ikut jadwal kelas.
function bacaIsian(body = {}) {
  const tanggal = String(body.tanggal ?? '').trim();
  if (!tanggalValid(tanggal)) return { error: 'Tanggal tidak valid.' };

  const mulai = String(body.jam_mulai ?? '').trim();
  const selesai = String(body.jam_selesai ?? '').trim();
  let jam_mulai = null;
  let jam_selesai = null;
  if (mulai || selesai) {
    if (!mulai || !selesai) return { error: 'Isi waktu buka dan tutup, atau kosongkan keduanya agar mengikuti jadwal kelas.' };
    if (!WAKTU.test(mulai) || !WAKTU.test(selesai)) return { error: 'Format waktu harus HH:MM.' };
    if (mulai.slice(0, 5) >= selesai.slice(0, 5)) return { error: 'Waktu tutup harus lebih besar dari waktu buka.' };
    jam_mulai = `${mulai.slice(0, 5)}:00`;
    jam_selesai = `${selesai.slice(0, 5)}:00`;
  }

  const topik = String(body.topik ?? '').trim();
  if (topik.length > 150) return { error: 'Catatan maksimal 150 karakter.' };

  const keRaw = String(body.pertemuan_ke ?? '').trim();
  let pertemuan_ke = null;
  if (keRaw !== '') {
    const ke = Number(keRaw);
    if (!Number.isInteger(ke) || ke < 1 || ke > 99) return { error: 'Pertemuan ke harus angka 1 sampai 99.' };
    pertemuan_ke = ke;
  }

  return { data: { tanggal, jam_mulai, jam_selesai, topik: topik || null, pertemuan_ke } };
}

module.exports = { bacaIsian, tanggalValid };