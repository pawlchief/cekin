import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';
import Icon from '../components/Icon.jsx';
import { Alert, MobileHeader, PageHead, badgePersen, barKelas, useConfirm } from '../components/ui.jsx';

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
    <div className="flex flex-col gap-3.5 lg:gap-6">
      <MobileHeader title="Kelas Saya" sub={listKelas.length ? `${listKelas.length} kelas diikuti` : '0 kelas'}
        right={listKelas.length === 0 && !loading ? null : <Link to="/gabung-kelas" aria-label="Gabung kelas baru" className="flex size-[34px] shrink-0 items-center justify-center rounded-[10px] bg-white/20 text-white"><Icon name="plus" size={16} /></Link>} />
      <div className="hidden lg:block"><PageHead title="Kelas Saya" sub="Kelas yang kamu ikuti" /></div>

      {notice && <Alert type="ok">{notice}</Alert>}
      {error && <Alert>{error}</Alert>}

      {/* Banner Biru Horizontal: Gabung kelas baru (sesuai mockup) */}
      <div className="relative hidden overflow-hidden rounded-2xl bg-gradient-to-r from-[#1d4ed8] via-[#1e40af] to-[#173696] px-6 py-5 text-white shadow-card">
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

      {/* ===== Mobile (Figma M5): banner gabung + baris kelas ===== */}
      <div className="flex flex-col gap-3.5 lg:hidden">
        <Link to="/gabung-kelas" className={`items-center gap-2.5 rounded-[14px] border border-primary bg-soft p-3 ${!loading && listKelas.length === 0 ? 'hidden' : 'flex'}`}>
          <Icon name="plus" size={20} className="text-primary" />
          <span className="min-w-0 flex-1 leading-tight">
            <span className="block text-sm font-semibold text-primary">Gabung kelas baru</span>
            <span className="block text-xs text-muted">Masukkan kode dari dosen</span>
          </span>
          <Icon name="right" size={16} className="text-primary" />
        </Link>
        {loading ? (
          <p className="py-6 text-center text-sm text-muted">Memuat daftar kelas yang diikuti...</p>
        ) : listKelas.length === 0 ? (
          <div className="flex flex-col items-center px-2 pt-[188px] text-center">
            <span className="flex size-[100px] items-center justify-center rounded-full bg-gradient-to-br from-soft to-[#dbe7ff] text-primary"><Icon name="book" size={40} /></span>
            <h2 className="mt-4 text-lg font-bold">Belum ada kelas</h2>
            <p className="mt-2 max-w-[260px] text-[13px] leading-[18px] text-muted">Gabung kelas pakai kode dari dosenmu untuk mulai presensi.</p>
            <Link to="/gabung-kelas" className="btn-primary mt-3.5 w-full !py-3"><Icon name="plus" size={16} /> Gabung kelas</Link>
          </div>
        ) : listKelas.map((kls) => (
          <Link key={kls.id} to={`/kelas/${kls.id}/presensi`} className="flex items-center gap-3 rounded-[14px] border border-line bg-white p-3">
            <span className={`h-[38px] w-1.5 shrink-0 rounded-full ${barKelas(kls.id)}`} />
            <span className="min-w-0 flex-1 leading-tight">
              <span className="block truncate text-sm font-semibold">{kls.nama_mk}</span>
              <span className="mt-0.5 block truncate text-xs text-muted">Kelas {kls.nama_kelas} · {kls.nama_dosen}</span>
            </span>
            <span className={badgePersen(kls.persen)}>{kls.persen == null ? '—' : `${kls.persen}%`}</span>
          </Link>
        ))}
      </div>

      {/* Bagian Bawah: Kelas diikuti */}
      <div className="hidden space-y-4 lg:block">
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