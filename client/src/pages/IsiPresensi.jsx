import { useCallback, useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { api } from '../api.js';
import Icon from '../components/Icon.jsx';
import { Alert, Deco, MobileHeader, PageHead } from '../components/ui.jsx';
import { STATUS_BADGE, STATUS_LABEL, STATUS_PILIHAN, hariTanggal, hariTanggalPendek, jam, persen } from '../presensi.js';

const OPSI = ['hadir', 'izin', 'sakit'];

function KartuStatus({ icon, tint, color, badge, badgeCls, judul, teks, tombol }) {
  return (
    <section className="card flex flex-col items-center gap-3 !rounded-2xl !p-6 text-center">
      <span className="flex size-16 items-center justify-center rounded-full" style={{ background: tint, color }}>
        <Icon name={icon} size={30} />
      </span>
      <span className={badgeCls}>{badge}</span>
      <h2 className="text-lg font-bold">{judul}</h2>
      <p className="max-w-[260px] text-[13px] text-muted">{teks}</p>
      <button type="button" disabled className="btn-ghost mt-1 w-full !py-3 disabled:opacity-50">{tombol}</button>
    </section>
  );
}

function FormPresensi({ sesi, pilihan, setPilihan, kirim, sibuk }) {
  const rentang = sesi.jam_mulai && sesi.jam_selesai ? `${sesi.jam_mulai} – ${sesi.jam_selesai}` : null;
  return (
    <section className="lg:overflow-hidden lg:rounded-[20px] lg:border lg:border-line lg:bg-white lg:shadow-card">
      <div className="relative hidden flex-col gap-1.5 overflow-hidden bg-gradient-to-br from-ok to-[#0f766e] p-6 lg:flex">
        <Deco className="-top-[60px] right-0 size-[200px] sm:right-[20px]" />
        <Deco className="right-[60px] top-[30px] size-[120px]" />
        <span className="relative w-fit rounded-full bg-white/[0.22] px-2.5 py-1 text-xs font-semibold text-white">Sesi dibuka</span>
        <h2 className="relative text-[26px] font-bold text-white">Pertemuan {sesi.pertemuan_ke}</h2>
        <p className="relative text-[13px] text-[#d1fae5]">
          {[hariTanggal(sesi.tanggal), rentang, sesi.jam_selesai && `ditutup otomatis pukul ${sesi.jam_selesai}`].filter(Boolean).join(' · ')}
        </p>
      </div>

      <div className="flex flex-col gap-3.5 lg:p-6">
        <p id="lbl-status" className="mt-1.5 text-sm font-semibold lg:mt-0">Status kehadiran</p>
        <div role="radiogroup" aria-labelledby="lbl-status" className="grid gap-3.5 sm:grid-cols-3 lg:gap-3">
          {OPSI.map((st) => {
            const aktif = pilihan === st;
            const warna = STATUS_PILIHAN[st];
            return (
              <label key={st} className={`flex cursor-pointer items-center gap-2.5 rounded-xl border px-4 py-3.5 text-sm font-semibold transition focus-within:ring-2 focus-within:ring-primary/40 ${aktif ? warna.box : 'border-line bg-white text-ink hover:bg-field'}`}>
                <input type="radio" name="status" value={st} checked={aktif} onChange={() => setPilihan(st)} className="sr-only" />
                <span aria-hidden="true" className={`size-[18px] shrink-0 rounded-full border ${aktif ? warna.dot : 'border-line bg-white'}`} />
                {STATUS_LABEL[st]}
              </label>
            );
          })}
        </div>
        <button type="button" className="btn-primary w-full !py-3.5" onClick={kirim} disabled={sibuk || !pilihan}>
          {sibuk ? 'Mengirim...' : 'Kirim Presensi'}
        </button>
      </div>
    </section>
  );
}

function KartuSesi({ sesi, pilihan, setPilihan, kirim, sibuk }) {
  if (!sesi) {
    return <KartuStatus icon="clock" tint="#eef2f9" color="#64748b" badge="Belum dibuka" badgeCls={STATUS_BADGE.belum}
      judul="Belum ada sesi presensi" teks="Dosen belum membuat pertemuan untuk kelas ini." tombol="Isi presensi" />;
  }

  const p = sesi.presensi;
  if (p) {
    const teks = p.dikoreksi
      ? `Presensi pertemuan ${sesi.pertemuan_ke} dikoreksi dosen menjadi ${p.status}.`
      : `Kamu ${p.status} pada pertemuan ${sesi.pertemuan_ke}, pukul ${jam(p.waktu_isi)}.`;
    return <KartuStatus icon="check" tint="#dcfce7" color="#16a34a" badge="Sudah presensi" badgeCls={STATUS_BADGE.hadir}
      judul="Presensi tercatat" teks={teks} tombol="Sudah diisi" />;
  }

  if (sesi.status_sesi === 'belum_dibuka') {
    return <KartuStatus icon="clock" tint="#eef2f9" color="#64748b" badge="Belum dibuka" badgeCls={STATUS_BADGE.belum}
      judul="Sesi belum dibuka"
      teks={`Pertemuan ${sesi.pertemuan_ke} dibuka ${hariTanggalPendek(sesi.tanggal)}${sesi.jam_mulai ? ` pukul ${sesi.jam_mulai}` : ''}.`}
      tombol="Isi presensi" />;
  }

  if (sesi.status_sesi === 'ditutup') {
    return <KartuStatus icon="lock" tint="#fee2e2" color="#dc2626" badge="Ditutup" badgeCls={STATUS_BADGE.alpa}
      judul="Sesi sudah ditutup"
      teks={`Pertemuan ${sesi.pertemuan_ke} ditutup${sesi.jam_selesai ? ` pukul ${sesi.jam_selesai}` : ''}. Hubungi dosen jika perlu koreksi.`}
      tombol="Isi presensi" />;
  }

  return <FormPresensi sesi={sesi} pilihan={pilihan} setPilihan={setPilihan} kirim={kirim} sibuk={sibuk} />;
}

function KartuRekap({ rekap, batas }) {
  const nilai = rekap.persen;
  const rendah = nilai != null && nilai < batas;
  return (
    <section className="relative flex flex-col gap-2.5 overflow-hidden rounded-[20px] bg-gradient-to-br from-primary to-royal p-6 text-white shadow-card">
      <Deco className="-top-[60px] right-[-40px] size-[200px]" />
      <Deco className="-bottom-[50px] -left-[50px] size-[140px]" />
      <p className="relative text-sm font-medium text-mist">Rekap Kehadiran</p>
      <p className="relative text-[54px] font-bold leading-none tracking-[-2px]">{persen(nilai)}</p>
      <div className="relative h-2.5 overflow-hidden rounded-full bg-white/[0.22]" role="img" aria-label={`Kehadiran ${persen(nilai)}`}>
        <div className="h-full rounded-full bg-accent" style={{ width: `${nilai ?? 0}%` }} />
      </div>
      <p className="relative text-[13px] text-mist">
        {rekap.total > 0 ? `${rekap.hadir} dari ${rekap.total} pertemuan hadir` : 'Belum ada pertemuan tercatat'}
      </p>
      {rendah && <p className="relative text-xs font-semibold text-accent">Di bawah batas aman {batas}%</p>}
    </section>
  );
}

export default function IsiPresensi() {
  const { kelasId } = useParams();
  const [params] = useSearchParams();
  const sesiId = params.get('sesi_id');

  const [res, setRes] = useState(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [fatal, setFatal] = useState(false);
  const [pilihan, setPilihan] = useState('hadir');
  const [sibuk, setSibuk] = useState(false);

  const muat = useCallback(async () => {
    try {
      const qs = sesiId ? `?sesi_id=${encodeURIComponent(sesiId)}` : '';
      setRes(await api.get(`/presensi/kelas/${kelasId}${qs}`));
      setFatal(false);
    } catch (e) {
      setFatal(true);
      setError(e.message);
    }
  }, [kelasId, sesiId]);

  useEffect(() => {
    setRes(null);
    setFatal(false);
    setError('');
    muat();
  }, [muat]);

  useEffect(() => {
    const t = setInterval(() => { muat(); }, 60000);
    return () => clearInterval(t);
  }, [muat]);

  async function kirim() {
    setSibuk(true);
    setError('');
    setNotice('');
    try {
      const r = await api.post(`/presensi/sesi/${res.sesi.id}`, { status: pilihan });
      setNotice(r.message);
    } catch (e) {
      setError(e.message);
    } finally {
      await muat();
      setSibuk(false);
    }
  }

  const sub = res ? `${res.kelas.nama_mk} · Kelas ${res.kelas.nama_kelas}` : 'Memuat...';
  const terbuka = !!res?.sesi && !res.sesi.presensi && !['belum_dibuka', 'ditutup'].includes(res.sesi.status_sesi);

  return (
    <div className="flex flex-col gap-3.5 lg:gap-[22px]">
      <MobileHeader tone="hijau" back="/kelas-saya" title="Isi Presensi" titleClass="text-lg leading-[22px]" className="!rounded-b-[28px] !pb-[34px]">
        {res && (
          <div className="mt-3.5 flex flex-col items-start gap-1.5">
            {terbuka && <span className="rounded-full bg-white/[0.22] px-2.5 py-1 text-xs font-semibold leading-4 text-white">Sesi dibuka</span>}
            <p className="text-[22px] font-bold leading-7 text-white">{sub}</p>
            {res.sesi && (
              <p className="text-[13px] leading-4 text-[#d1fae5]">
                Pertemuan {res.sesi.pertemuan_ke}{terbuka && res.sesi.jam_selesai ? ` · ditutup otomatis pukul ${res.sesi.jam_selesai}` : ''}
              </p>
            )}
          </div>
        )}
      </MobileHeader>
      <div className="hidden lg:block"><PageHead title="Isi Presensi" sub={sub} /></div>
      {notice && <Alert type="ok">{notice}</Alert>}
      {error && <Alert>{error}</Alert>}

      {fatal && !res && <Link to="/kelas-saya" className="btn-ghost w-fit">Kembali ke Kelas Saya</Link>}
      {!res && !fatal && <p className="text-sm text-muted">Memuat...</p>}

      {res && (
        <>
          <div className="grid items-start gap-[18px] lg:grid-cols-[1fr_360px]">
            <KartuSesi sesi={res.sesi} pilihan={pilihan} setPilihan={setPilihan} kirim={kirim} sibuk={sibuk} />
            <KartuRekap rekap={res.rekap} batas={res.batas} />
          </div>

          <h2 className="text-base font-semibold">Riwayat presensi</h2>
          <section className="card !rounded-2xl !p-0 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[480px] text-left text-sm">
                <thead>
                  <tr className="bg-soft text-xs font-semibold tracking-[0.5px] text-primary">
                    <th className="px-5 py-[13px]">PERTEMUAN</th>
                    <th className="px-3 py-[13px]">TANGGAL</th>
                    <th className="px-3 py-[13px]">STATUS</th>
                    <th className="px-3 py-[13px]">WAKTU ISI</th>
                  </tr>
                </thead>
                <tbody>
                  {res.riwayat.length === 0 ? (
                    <tr><td colSpan={4} className="px-5 py-10 text-center text-sm text-muted">Belum ada riwayat presensi di kelas ini.</td></tr>
                  ) : res.riwayat.map((r) => (
                    <tr key={r.sesi_id} className="even:bg-[#f8faff]">
                      <td className="px-5 py-3 font-semibold">Pertemuan {r.pertemuan_ke}</td>
                      <td className="px-3 py-3">{new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(`${r.tanggal}T00:00:00`))}</td>
                      <td className="px-3 py-3">
                        <span className={STATUS_BADGE[r.status]}>{STATUS_LABEL[r.status]}</span>
                        {r.dikoreksi && <span className="ml-2 text-[11px] text-muted">dikoreksi dosen</span>}
                      </td>
                      <td className="px-3 py-3">{jam(r.waktu_isi)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section className="card !rounded-2xl !p-5">
            <h2 className="text-sm font-bold">Aturan presensi</h2>
            <ul className="mt-3 flex flex-col gap-2">
              {[
                'Satu presensi per mahasiswa per sesi.',
                'Presensi harus sesuai waktu sesi.',
                'Kamu hanya bisa presensi di kelas yang kamu ikuti.'
              ].map((t) => (
                <li key={t} className="flex items-center gap-2 text-[13px] text-muted">
                  <Icon name="check" size={16} className="shrink-0 text-primary" /> {t}
                </li>
              ))}
            </ul>
          </section>
        </>
      )}
    </div>
  );
}