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

function geser({ jenis, awal }, n) {
  let j = jenis;
  let a = awal;
  for (let i = 0; i < Math.abs(n); i++) {
    if (n > 0) {
      if (j === 'Ganjil') j = 'Genap';
      else { j = 'Ganjil'; a += 1; }
    } else if (j === 'Genap') j = 'Ganjil';
    else { j = 'Genap'; a -= 1; }
  }
  return { jenis: j, awal: a };
}

// Contoh: "Ganjil 2026/2027". Mengikuti tanggal hari ini, bukan angka tetap.
export const tahunAjaranSekarang = (now = new Date()) => teks(semesterSekarang(now));

// Pilihan dropdown: 1 semester sebelumnya sampai 2 semester ke depan.
// Nilai lama (misalnya saat mengedit kelas lama) tetap ikut ditampilkan.
export function opsiTahunAjaran(nilaiSaatIni = '', now = new Date()) {
  const dasar = semesterSekarang(now);
  const daftar = [-1, 0, 1, 2].map((n) => teks(geser(dasar, n)));
  return nilaiSaatIni && !daftar.includes(nilaiSaatIni) ? [nilaiSaatIni, ...daftar] : daftar;
}