import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../api.js';
import Icon from '../components/Icon.jsx';
import { Alert, PageHead, useConfirm } from '../components/ui.jsx';
import { fmtTanggal } from '../nav.js';
import { BADGE_SESI } from '../presensi.js';

const HARI_LABEL = {
  senin: 'Senin',
  selasa: 'Selasa',
  rabu: 'Rabu',
  kamis: 'Kamis',
  jumat: 'Jumat'
};

export default function DetailKelasDosen() {
  const { kelasId } = useParams();
  const [sesiRes, setSesiRes] = useState(null);
  const [kelasInfo, setKelasInfo] = useState(null);
  const [jadwalInfo, setJadwalInfo] = useState(null);
  const [peserta, setPeserta] = useState([]);
  const [tab, setTab] = useState('sesi');
  const [copied, setCopied] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [confirm, dialog] = useConfirm();

  const loadData = useCallback(async () => {
    try {
      const [sRes, pRes, jRes, mkRes] = await Promise.all([
        api.get(`/presensi/kelas/${kelasId}/sesi`),
        api.get(`/kelas/${kelasId}/peserta`).catch(() => ({ data: [] })),
        api.get(`/jadwal?kelas_id=${kelasId}`).catch(() => ({ data: [] })),
        api.get('/mata-kuliah').catch(() => ({ data: [] }))
      ]);

      setSesiRes(sRes);
      setPeserta(pRes.data || []);
      setJadwalInfo((jRes.data || [])[0] || null);

      // Cari detail kode_join & tahun_ajaran kelas dari daftar mata kuliah
      for (const mk of mkRes.data || []) {
        const det = await api.get(`/mata-kuliah/${mk.id}`).catch(() => null);
        const found = det?.data?.kelas?.find((k) => String(k.id) === String(kelasId));
        if (found) {
          setKelasInfo({ ...found, kode_mk: mk.kode_mk, nama_mk: mk.nama_mk, sks: mk.sks });
          break;
        }
      }
      setError('');
    } catch (e) {
      setError(e.message);
    }
  }, [kelasId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  function salinKode() {
    if (!kelasInfo?.kode_join) return;
    navigator.clipboard?.writeText(kelasInfo.kode_join);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  async function regenerateKode() {
    if (!kelasInfo) return;
    const ok = await confirm(
      `Kode join lama (${kelasInfo.kode_join}) tidak akan berlaku lagi dan diganti dengan kode acak baru.`,
      { title: 'Generate ulang kode join?', ok: 'Ya, perbarui' }
    );
    if (!ok) return;

    setNotice('');
    try {
      const res = await api.patch(`/kelas/${kelasId}/regenerate-kode`);
      setNotice(`${res.message} Kode baru: ${res.kode_join}`);
      await loadData();
    } catch (e) {
      setError(e.message);
    }
  }

  const k = sesiRes?.kelas;
  const totalMhs = sesiRes?.jumlah_mahasiswa ?? peserta.length;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <Link to="/kelas-saya" className="mb-1 inline-block text-xs font-semibold text-primary">
            ← Kembali ke Kelas Saya
          </Link>
          <PageHead
            title={k ? `${k.nama_mk} · Kelas ${k.nama_kelas}` : 'Detail Kelas'}
            sub={
              k
                ? `${k.kode_mk}${kelasInfo?.sks ? ` · ${kelasInfo.sks} SKS` : ''}${
                    k.tahun_ajaran ? ` · ${k.tahun_ajaran}` : ''
                  }`
                : 'Memuat...'
            }
          />
        </div>
      </div>

      {notice && <Alert type="ok">{notice}</Alert>}
      {error && <Alert>{error}</Alert>}

      {/* 3 Kartu Atas (sesuai desain): Kode Join Biru, Jadwal, dan Jumlah Mahasiswa */}
      <div className="grid gap-4 lg:grid-cols-[1.25fr_1fr_1fr]">
        {/* Kartu Biru: KODE JOIN */}
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#2563eb] via-[#1d4ed8] to-[#1e40af] p-5 text-white shadow-card">
          <span className="pointer-events-none absolute -bottom-10 right-8 h-32 w-32 rounded-full bg-white/10" />
          <span className="pointer-events-none absolute -right-6 -top-6 h-24 w-24 rounded-full bg-white/5" />

          <span className="relative block text-[11px] font-bold tracking-wider text-blue-100">
            KODE JOIN
          </span>
          <p className="relative mt-1 font-mono text-3xl font-extrabold tracking-widest text-white">
            {kelasInfo?.kode_join || '------'}
          </p>

          <div className="relative mt-3.5 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={salinKode}
              className="rounded-lg bg-white px-3.5 py-1.5 text-xs font-bold text-[#1d4ed8] transition hover:bg-blue-50"
            >
              {copied ? 'Tersalin!' : 'Salin kode'}
            </button>
            <button
              type="button"
              onClick={regenerateKode}
              className="rounded-lg bg-white/20 px-3.5 py-1.5 text-xs font-semibold text-white backdrop-blur-xs transition hover:bg-white/30"
            >
              Generate ulang
            </button>
          </div>
        </div>

        {/* Kartu Tengah: Jadwal & Ruang */}
        <div className="flex flex-col justify-between rounded-2xl border border-line bg-white p-5 shadow-card">
          <span className="flex size-9 items-center justify-center rounded-xl bg-soft text-primary">
            <Icon name="cal" size={18} />
          </span>
          <div className="mt-3">
            <p className="text-base font-bold text-ink">
              {jadwalInfo
                ? `${HARI_LABEL[jadwalInfo.hari] || jadwalInfo.hari}, ${jadwalInfo.jam_mulai} – ${jadwalInfo.jam_selesai}`
                : 'Jadwal belum diatur'}
            </p>
            <p className="mt-0.5 text-xs text-muted">
              {jadwalInfo ? `Ruang ${jadwalInfo.ruang}` : 'Atur jadwal melalui menu Jadwal'}
            </p>
          </div>
        </div>

        {/* Kartu Kanan: Jumlah Mahasiswa */}
        <div className="flex flex-col justify-between rounded-2xl border border-line bg-white p-5 shadow-card">
          <span className="flex size-9 items-center justify-center rounded-xl bg-[#dcfce7] text-[#15803d]">
            <Icon name="users" size={18} />
          </span>
          <div className="mt-3">
            <p className="text-base font-bold text-ink">{totalMhs} mahasiswa</p>
            <p className="mt-0.5 text-xs text-muted">terdaftar di kelas ini</p>
          </div>
        </div>
      </div>

      {/* Tab Navigasi sesuai desain */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setTab('sesi')}
          className={
            tab === 'sesi'
              ? 'rounded-xl bg-primary px-4 py-2 text-xs font-bold text-white shadow-sm'
              : 'rounded-xl border border-line bg-white px-4 py-2 text-xs font-semibold text-muted hover:text-ink'
          }
        >
          Sesi Presensi
        </button>
        <button
          type="button"
          onClick={() => setTab('peserta')}
          className={
            tab === 'peserta'
              ? 'rounded-xl bg-primary px-4 py-2 text-xs font-bold text-white shadow-sm'
              : 'rounded-xl border border-line bg-white px-4 py-2 text-xs font-semibold text-muted hover:text-ink'
          }
        >
          Peserta ({peserta.length})
        </button>
        <Link
          to="/rekap"
          className="rounded-xl border border-line bg-white px-4 py-2 text-xs font-semibold text-muted hover:text-ink"
        >
          Rekap
        </Link>
        <Link
          to="/rekap/laporan"
          className="rounded-xl border border-line bg-white px-4 py-2 text-xs font-semibold text-muted hover:text-ink"
        >
          Laporan
        </Link>
      </div>

      {/* Konten Tab: Tabel Sesi Presensi */}
      {tab === 'sesi' && sesiRes && (
        <section className="card !rounded-2xl !p-0 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead>
                <tr className="bg-soft text-xs font-semibold tracking-[0.5px] text-primary">
                  <th className="px-5 py-[13px]">PERTEMUAN</th>
                  <th className="px-3 py-[13px]">TANGGAL</th>
                  <th className="px-3 py-[13px]">WAKTU</th>
                  <th className="px-3 py-[13px]">STATUS</th>
                  <th className="px-3 py-[13px]">HADIR</th>
                  <th className="px-3 py-[13px]">AKSI</th>
                </tr>
              </thead>
              <tbody>
                {sesiRes.data.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-5 py-12 text-center text-sm text-muted">
                      Belum ada sesi presensi untuk kelas ini.
                    </td>
                  </tr>
                ) : (
                  sesiRes.data.map((s) => {
                    const [cls, label] = BADGE_SESI[s.status_sesi];
                    const mulai = s.status_sesi !== 'belum_dibuka';
                    return (
                      <tr key={s.id} className="even:bg-[#f8faff]">
                        <td className="px-5 py-3 font-semibold text-ink">
                          Pertemuan {s.pertemuan_ke}
                        </td>
                        <td className="px-3 py-3 text-muted">{fmtTanggal(s.tanggal)}</td>
                        <td className="px-3 py-3 text-muted">
                          {s.jam_mulai && s.jam_selesai ? `${s.jam_mulai} – ${s.jam_selesai}` : '–'}
                        </td>
                        <td className="px-3 py-3">
                          <span className={cls}>{label}</span>
                        </td>
                        <td className="px-3 py-3 font-medium text-ink">
                          {mulai ? `${s.jml_hadir} / ${totalMhs}` : '–'}
                        </td>
                        <td className="px-3 py-3">
                          {mulai ? (
                            <Link to={`/kelas/${kelasId}/sesi/${s.id}`} className="btn-ghost btn-sm">
                              {s.status_sesi === 'dibuka' ? 'Lihat' : 'Koreksi'}
                            </Link>
                          ) : (
                            <span className="text-muted">–</span>
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Konten Tab: Daftar Peserta */}
      {tab === 'peserta' && (
        <section className="card !rounded-2xl !p-0 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[600px] text-left text-sm">
              <thead>
                <tr className="bg-soft text-xs font-semibold tracking-[0.5px] text-primary">
                  <th className="w-14 px-5 py-[13px]">NO</th>
                  <th className="w-36 px-3 py-[13px]">NIM</th>
                  <th className="px-3 py-[13px]">NAMA MAHASISWA</th>
                  <th className="px-3 py-[13px]">EMAIL</th>
                </tr>
              </thead>
              <tbody>
                {peserta.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="px-5 py-12 text-center text-sm text-muted">
                      Belum ada mahasiswa yang bergabung ke kelas ini.
                    </td>
                  </tr>
                ) : (
                  peserta.map((mhs, idx) => (
                    <tr key={mhs.id} className="even:bg-[#f8faff]">
                      <td className="px-5 py-3 text-muted">{idx + 1}</td>
                      <td className="px-3 py-3 font-mono text-xs font-semibold text-ink">
                        {mhs.nim_nip || '-'}
                      </td>
                      <td className="px-3 py-3 font-medium text-ink">{mhs.nama}</td>
                      <td className="px-3 py-3 text-xs text-muted">{mhs.email}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {dialog}
    </div>
  );
}