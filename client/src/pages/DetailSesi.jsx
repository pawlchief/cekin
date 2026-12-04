import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../api.js';
import Icon from '../components/Icon.jsx';
import { Alert, Avatar, PageHead } from '../components/ui.jsx';
import { BADGE_SESI, STATUS_BADGE, STATUS_LABEL, STATUS_PILIHAN, hariTanggal, jam } from '../presensi.js';

// Figma hanya Hadir/Izin/Sakit. 'alpa' ditambah agar dosen bisa membatalkan presensi yang salah.
// Hapus 'alpa' dari daftar ini kalau ingin persis seperti desain.
const OPSI_KOREKSI = ['hadir', 'izin', 'sakit', 'alpa'];

const FILTER = [['semua', 'Semua status'], ['hadir', 'Hadir'], ['izin', 'Izin'], ['sakit', 'Sakit'], ['alpa', 'Alpa'], ['belum', 'Belum presensi']];

function Stat({ label, nilai, icon, tint, color, note }) {
  return (
    <div className="card flex flex-col gap-2.5 !rounded-2xl !p-5">
      <div className="flex items-center justify-between">
        <p className="text-[13px] font-medium text-muted">{label}</p>
        <span className="flex size-9 items-center justify-center rounded-[10px]" style={{ background: tint, color }}>
          <Icon name={icon} />
        </span>
      </div>
      <p className="text-[30px] font-bold leading-none">{nilai}</p>
      {note && <p className="text-xs text-muted">{note}</p>}
    </div>
  );
}

export default function DetailSesi() {
  const { kelasId, sesiId } = useParams();
  const [res, setRes] = useState(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [cari, setCari] = useState('');
  const [filter, setFilter] = useState('semua');
  const [terpilih, setTerpilih] = useState(null);
  const [status, setStatus] = useState('hadir');
  const [alasan, setAlasan] = useState('');
  const [sibuk, setSibuk] = useState(false);

  const muat = useCallback(async () => {
    try {
      setRes(await api.get(`/presensi/sesi/${sesiId}`));
    } catch (e) {
      setError(e.message);
    }
  }, [sesiId]);

  useEffect(() => {
    setRes(null);
    muat();
  }, [muat]);

  useEffect(() => {
    const t = setInterval(() => { muat(); }, 30000);
    return () => clearInterval(t);
  }, [muat]);

  const data = res?.data || [];
  const mhs = data.find((m) => m.id === terpilih) || null;

  const rows = useMemo(() => {
    const kata = cari.trim().toLowerCase();
    return data.filter((m) =>
      (filter === 'semua' || (filter === 'belum' ? !m.status : m.status === filter)) &&
      (!kata || `${m.nama} ${m.nim_nip || ''}`.toLowerCase().includes(kata))
    );
  }, [data, cari, filter]);

  function pilih(m) {
    setTerpilih(m.id);
    setStatus(m.status || 'hadir');
    setAlasan('');
    setError('');
    setNotice('');
  }

  async function simpan() {
    setSibuk(true);
    setError('');
    setNotice('');
    try {
      const r = await api.put(`/presensi/sesi/${sesiId}/mahasiswa/${terpilih}`, { status, alasan });
      setNotice(r.message);
      setAlasan('');
      await muat();
    } catch (e) {
      setError(e.message);
    } finally {
      setSibuk(false);
    }
  }

  const s = res?.sesi;
  const r = res?.ringkas;
  const [badgeCls, badgeLabel] = s ? BADGE_SESI[s.status_sesi] : [];

  return (
    <div className="flex flex-col gap-5">
      <Link to={`/kelas/${kelasId}/sesi`} className="text-sm font-semibold text-primary">← Daftar sesi</Link>
      <PageHead
        title={s ? `Pertemuan ${s.pertemuan_ke} · ${s.nama_mk} ${s.nama_kelas}` : 'Detail Sesi'}
        sub={s ? `${hariTanggal(s.tanggal)}${s.jam_mulai && s.jam_selesai ? ` · ${s.jam_mulai} – ${s.jam_selesai}` : ''}` : 'Memuat...'}
      />
      {!s && error && <Alert>{error}</Alert>}

      {s && (
        <>
          <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
            <Stat label="Hadir" nilai={r.hadir} icon="check" tint="#dcfce7" color="#16a34a" />
            <Stat label="Izin" nilai={r.izin} icon="user" tint="#fef3c7" color="#d97706" />
            <Stat label="Sakit" nilai={r.sakit} icon="warn" tint="#e0f2fe" color="#0284c7" />
            <Stat label="Belum presensi" nilai={r.belum} icon="clock" tint="#eef2f9" color="#64748b" note={r.alpa > 0 ? `+ ${r.alpa} alpa` : undefined} />
          </div>

          <div className="grid items-start gap-[18px] lg:grid-cols-[1fr_310px]">
            <div className="flex min-w-0 flex-col gap-3">
              <div className="flex flex-wrap gap-3">
                <label className="relative min-w-[200px] flex-1">
                  <span className="sr-only">Cari nama atau NIM</span>
                  <Icon name="search" className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" />
                  <input className="input !h-[42px] !bg-white !pl-10" placeholder="Cari nama atau NIM..." value={cari} onChange={(e) => setCari(e.target.value)} />
                </label>
                <select className="input !h-[42px] !w-auto !bg-white font-medium" aria-label="Filter status" value={filter} onChange={(e) => setFilter(e.target.value)}>
                  {FILTER.map(([k, nama]) => <option key={k} value={k}>{nama}</option>)}
                </select>
                <span className={`${badgeCls} self-center`}>Sesi {badgeLabel.toLowerCase()}</span>
              </div>

              <section className="card !rounded-2xl !p-0 overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[520px] text-left text-sm">
                    <thead>
                      <tr className="bg-soft text-xs font-semibold tracking-[0.5px] text-primary">
                        <th className="px-5 py-[13px]">NAMA</th>
                        <th className="px-3 py-[13px]">WAKTU ISI</th>
                        <th className="px-3 py-[13px]">STATUS</th>
                        <th className="px-3 py-[13px]">AKSI</th>
                      </tr>
                    </thead>
                    <tbody>
                      {rows.length === 0 ? (
                        <tr><td colSpan={4} className="px-5 py-10 text-center text-sm text-muted">{data.length === 0 ? 'Belum ada peserta di kelas ini.' : 'Tidak ada mahasiswa yang cocok dengan filter.'}</td></tr>
                      ) : rows.map((m) => (
                        <tr key={m.id} className="even:bg-[#f8faff]">
                          <td className="px-5 py-2.5">
                            <div className="flex items-center gap-2.5">
                              <Avatar nama={m.nama} id={m.id} />
                              <div className="min-w-0">
                                <p className="truncate font-semibold">{m.nama}</p>
                                {m.nim_nip && <p className="text-[11px] text-muted">{m.nim_nip}</p>}
                              </div>
                            </div>
                          </td>
                          <td className="px-3 py-2.5">{jam(m.waktu_isi)}</td>
                          <td className="px-3 py-2.5">
                            <span className={STATUS_BADGE[m.status || 'belum']}>{STATUS_LABEL[m.status || 'belum']}</span>
                            {m.dikoreksi && <span className="ml-2 text-[11px] text-muted" title={m.alasan_koreksi || ''}>dikoreksi</span>}
                          </td>
                          <td className="px-3 py-2.5">
                            <button type="button" onClick={() => pilih(m)} aria-pressed={terpilih === m.id}
                              className={terpilih === m.id ? 'btn-primary btn-sm' : 'btn-ghost btn-sm'}>
                              Koreksi
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            </div>

            <aside className="card flex flex-col gap-3 !rounded-2xl !p-5 lg:sticky lg:top-6" aria-label="Koreksi kehadiran">
              <h2 className="text-base font-semibold">Koreksi kehadiran</h2>
              {notice && <Alert type="ok">{notice}</Alert>}
              {error && <Alert>{error}</Alert>}

              {!mhs ? (
                <p className="rounded-btn bg-field px-3 py-4 text-[13px] text-muted">Pilih mahasiswa pada tabel lalu klik Koreksi.</p>
              ) : (
                <>
                  <div className="flex items-center gap-2.5 rounded-btn bg-field p-2.5">
                    <Avatar nama={mhs.nama} id={mhs.id} size={34} />
                    <div className="min-w-0">
                      <p className="truncate text-[13px] font-semibold">{mhs.nama}</p>
                      <p className="text-[11px] text-muted">{mhs.nim_nip}</p>
                    </div>
                  </div>

                  <p id="lbl-ubah" className="text-xs font-medium">Ubah status menjadi</p>
                  <div role="radiogroup" aria-labelledby="lbl-ubah" className="grid grid-cols-4 gap-2">
                    {OPSI_KOREKSI.map((st) => {
                      const aktif = status === st;
                      return (
                        <label key={st} className={`flex cursor-pointer items-center justify-center rounded-btn border py-2.5 text-[13px] font-semibold transition focus-within:ring-2 focus-within:ring-primary/40 ${aktif ? STATUS_PILIHAN[st].box : 'border-line bg-white text-muted hover:bg-field'}`}>
                          <input type="radio" name="koreksi" value={st} checked={aktif} onChange={() => setStatus(st)} className="sr-only" />
                          {STATUS_LABEL[st]}
                        </label>
                      );
                    })}
                  </div>

                  <div>
                    <label htmlFor="alasan" className="mb-1.5 block text-xs font-medium">Alasan koreksi</label>
                    <input id="alasan" className="input" maxLength={200} placeholder="Contoh: Datang terlambat, sudah konfirmasi" value={alasan} onChange={(e) => setAlasan(e.target.value)} />
                  </div>

                  <button type="button" className="btn-primary w-full" onClick={simpan} disabled={sibuk || alasan.trim().length < 3}>
                    {sibuk ? 'Menyimpan...' : 'Simpan koreksi'}
                  </button>
                </>
              )}
            </aside>
          </div>
        </>
      )}
    </div>
  );
}