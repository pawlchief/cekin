import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';
import { Alert, PageHead, useConfirm } from '../components/ui.jsx';

const HARI_LABEL = {
  senin: 'Senin',
  selasa: 'Selasa',
  rabu: 'Rabu',
  kamis: 'Kamis',
  jumat: 'Jumat'
};

// Palet header gradient kartu per kelas sesuai mockup desain
const TEMA_HEADER = [
  'bg-gradient-to-br from-[#2563eb] via-[#1d4ed8] to-[#1e40af]', // Biru (seperti Basis Data)
  'bg-gradient-to-br from-[#14b8a6] via-[#0d9488] to-[#115e59]', // Teal (seperti Pemrograman Web)
  'bg-gradient-to-br from-[#f59e0b] via-[#d97706] to-[#b45309]', // Oranye/Amber (seperti Jaringan Komputer)
  'bg-gradient-to-br from-[#8b5cf6] via-[#7c3aed] to-[#5b21b6]', // Ungu
  'bg-gradient-to-br from-[#f43f5e] via-[#e11d48] to-[#9f1239]', // Rose
  'bg-gradient-to-br from-[#0ea5e9] via-[#0284c7] to-[#075985]'  // Cyan/Sky
];

function pilihHeaderKelas(kls) {
  const seed = `${kls.id}-${kls.kode_join || ''}`;
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  }
  return TEMA_HEADER[hash % TEMA_HEADER.length];
}

export default function KelasSaya() {
  const [listKelas, setListKelas] = useState([]);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [confirm, dialog] = useConfirm();

  const [kodeJoin, setKodeJoin] = useState('');
  const [joining, setJoining] = useState(false);

  const loadKelas = useCallback(async () => {
    try {
      const res = await api.get('/kelas/diikuti');
      setListKelas(res.data || []);
      setError('');
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadKelas();
  }, [loadKelas]);

  async function handleGabung(e) {
    e.preventDefault();
    const kode = kodeJoin.trim().toUpperCase();
    if (!kode) return;

    setJoining(true);
    setNotice('');
    setError('');
    try {
      const res = await api.post('/kelas/gabung', { kode_join: kode });
      setNotice(res.message || 'Berhasil bergabung ke kelas.');
      setKodeJoin('');
      await loadKelas();
    } catch (err) {
      setError(err.message);
    } finally {
      setJoining(false);
    }
  }

  async function keluarKelas(kls) {
    const ok = await confirm(
      `Kamu akan keluar dari ${kls.nama_mk} · Kelas ${kls.nama_kelas}. Untuk masuk kembali, kamu perlu memasukkan kode join lagi.`,
      { title: 'Keluar dari kelas ini?', ok: 'Ya, keluar kelas' }
    );
    if (!ok) return;

    setNotice('');
    setError('');
    try {
      const res = await api.del(`/kelas/${kls.id}/keluar`);
      setNotice(res.message);
      await loadKelas();
    } catch (e) {
      setError(e.message);
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHead title="Kelas Saya" sub="Kelas yang kamu ikuti" />

      {notice && <Alert type="ok">{notice}</Alert>}
      {error && <Alert>{error}</Alert>}

      {/* Banner Biru Horizontal: Gabung kelas baru (sesuai mockup) */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-[#1d4ed8] via-[#1e40af] to-[#173696] px-6 py-5 text-white shadow-card">
        {/* Dekorasi lingkaran transparan lembut */}
        <span className="pointer-events-none absolute -bottom-14 right-32 h-40 w-40 rounded-full bg-white/10" />
        <span className="pointer-events-none absolute -top-12 right-12 h-32 w-32 rounded-full bg-white/5" />

        <div className="relative flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div>
            <h2 className="text-lg font-bold tracking-tight text-white">Gabung kelas baru</h2>
            <p className="mt-0.5 text-xs text-blue-100">
              Masukkan kode 6 karakter dari dosenmu
            </p>
          </div>

          <form
            onSubmit={handleGabung}
            className="flex w-full flex-col gap-2.5 sm:flex-row sm:items-center lg:w-auto"
          >
            <input
              type="text"
              maxLength={6}
              value={kodeJoin}
              onChange={(e) => setKodeJoin(e.target.value.toUpperCase())}
              placeholder="Contoh: X7K2M9"
              aria-label="Kode join kelas"
              className="w-full rounded-xl bg-white px-4 py-2.5 text-sm font-medium text-ink placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-300 sm:w-64"
              required
            />
            <button
              type="submit"
              disabled={joining || kodeJoin.trim().length < 4}
              className="rounded-xl bg-white px-5 py-2.5 text-sm font-bold text-[#1d4ed8] shadow-sm transition hover:bg-blue-50 disabled:cursor-not-allowed disabled:opacity-70"
            >
              {joining ? 'Memproses...' : 'Gabung'}
            </button>
          </form>
        </div>
      </div>

      {/* Bagian Bawah: Kelas diikuti */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-ink">Kelas diikuti</h2>
          <span className="text-xs font-medium text-muted">
            Total: <strong className="text-ink">{listKelas.length} kelas</strong>
          </span>
        </div>

        {loading ? (
          <div className="rounded-2xl border border-line bg-white p-10 text-center text-sm text-muted shadow-card">
            Memuat daftar kelas yang diikuti...
          </div>
        ) : listKelas.length === 0 ? (
          <div className="rounded-2xl border border-line bg-white p-10 text-center shadow-card">
            <p className="text-base font-bold text-ink">Kamu belum bergabung ke kelas mana pun</p>
            <p className="mt-1 text-sm text-muted">
              Masukkan kode kelas 6 karakter dari dosenmu pada banner di atas.
            </p>
          </div>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {listKelas.map((kls) => {
              const headerGradient = pilihHeaderKelas(kls);

              return (
                <div
                  key={kls.id}
                  className="flex flex-col overflow-hidden rounded-2xl border border-line bg-white shadow-card transition hover:-translate-y-0.5"
                >
                  {/* Header Berwarna Gradient + Lingkaran Dekorasi */}
                  <div
                    className={`relative flex min-h-[124px] flex-col justify-between overflow-hidden p-5 text-white ${headerGradient}`}
                  >
                    <span className="pointer-events-none absolute -bottom-8 right-12 h-28 w-28 rounded-full bg-white/15" />
                    <span className="pointer-events-none absolute -right-6 -top-6 h-24 w-24 rounded-full bg-white/10" />

                    <div className="relative flex items-center justify-between gap-2">
                      <span className="inline-block rounded-full bg-white/20 px-3 py-0.5 text-[11px] font-bold tracking-wide text-white backdrop-blur-xs">
                        {kls.kode_mk} · {kls.sks} SKS
                      </span>
                      <span className="font-mono text-[11px] font-semibold text-white/80">
                        {kls.kode_join}
                      </span>
                    </div>

                    <h3 className="relative mt-4 text-lg font-bold leading-snug text-white">
                      {kls.nama_mk}
                    </h3>
                  </div>

                  {/* Body Putih Kartu */}
                  <div className="flex flex-1 flex-col justify-between p-5">
                    <div>
                      <p className="text-sm font-bold text-ink">
                        Kelas {kls.nama_kelas} · {kls.nama_dosen}
                      </p>
                      <p className="mt-1 text-xs text-muted">
                        {kls.hari
                          ? `${HARI_LABEL[kls.hari] || kls.hari} ${kls.jam_mulai} – ${kls.jam_selesai} · ${kls.ruang}`
                          : 'Jadwal belum diatur'}
                      </p>
                    </div>

                    <div className="mt-4 flex items-center justify-between gap-2 border-t border-line pt-3.5">
                      <Link to={`/kelas/${kls.id}/presensi`} className="btn-primary btn-sm">
                        Isi presensi
                      </Link>
                      <button
                        type="button"
                        onClick={() => keluarKelas(kls)}
                        className="rounded-full bg-[#fef2f2] px-3 py-1 text-xs font-semibold text-[#dc2626] transition hover:bg-[#fee2e2]"
                      >
                        Keluar kelas
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {dialog}
    </div>
  );
}