export const bersihkanNamaKelas = (v) => String(v ?? '').trim().replace(/^kelas\s+/i, '').trim();

// Kalender akademik: Ganjil Agustus sampai Januari, Genap Februari sampai Juli.
export function semesterSekarang(now = new Date()) {
  const bulan = now.getMonth() + 1;
  const tahun = now.getFullYear();
  if (bulan >= 8) return { jenis: 'Ganjil', awal: tahun };
  if (bulan === 1) return { jenis: 'Ganjil', awal: tahun - 1 };
  return { jenis: 'Genap', awal: tahun - 1 };
}

const teks = ({ jenis, awal }) => `${jenis} ${awal}/${awal + 1}`;

// Contoh: "Ganjil 2026/2027". Mengikuti tanggal hari ini, bukan angka tetap.
export const tahunAjaranSekarang = (now = new Date()) => teks(semesterSekarang(now));

// Pilihan dropdown: hanya semester yang sedang berjalan, mengikuti tanggal hari ini.
// Nilai lama (misalnya saat mengedit kelas lama) tetap ikut ditampilkan.
export function opsiTahunAjaran(nilaiSaatIni = '', now = new Date()) {
  const daftar = [teks(semesterSekarang(now))];
  return nilaiSaatIni && !daftar.includes(nilaiSaatIni) ? [nilaiSaatIni, ...daftar] : daftar;
}