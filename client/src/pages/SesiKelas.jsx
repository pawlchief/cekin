import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../api.js';
import { Alert, PageHead } from '../components/ui.jsx';
import { BADGE_SESI } from '../presensi.js';
import { fmtTanggal } from '../nav.js';

export default function SesiKelas() {
  const { kelasId } = useParams();
  const [res, setRes] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api.get(`/presensi/kelas/${kelasId}/sesi`).then(setRes).catch((e) => setError(e.message));
  }, [kelasId]);

  const k = res?.kelas;
  return (
    <div className="flex flex-col gap-[22px]">
      <Link to="/mata-kuliah" className="text-sm font-semibold text-primary">← Mata Kuliah</Link>
      <PageHead
        title={k ? `${k.nama_mk} · Kelas ${k.nama_kelas}` : 'Sesi Presensi'}
        sub={k ? `${k.kode_mk}${k.tahun_ajaran ? ` · ${k.tahun_ajaran}` : ''} · ${res.jumlah_mahasiswa} mahasiswa` : 'Memuat...'}
      />
      {error && <Alert>{error}</Alert>}

      {res && (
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
                {res.data.length === 0 ? (
                  <tr><td colSpan={6} className="px-5 py-12 text-center text-sm text-muted">Belum ada sesi presensi untuk kelas ini.</td></tr>
                ) : res.data.map((s) => {
                  const [cls, label] = BADGE_SESI[s.status_sesi];
                  const mulai = s.status_sesi !== 'belum_dibuka';
                  return (
                    <tr key={s.id} className="even:bg-[#f8faff]">
                      <td className="px-5 py-3 font-semibold">Pertemuan {s.pertemuan_ke}</td>
                      <td className="px-3 py-3">{fmtTanggal(s.tanggal)}</td>
                      <td className="px-3 py-3">{s.jam_mulai && s.jam_selesai ? `${s.jam_mulai} – ${s.jam_selesai}` : '–'}</td>
                      <td className="px-3 py-3"><span className={cls}>{label}</span></td>
                      <td className="px-3 py-3">{mulai ? `${s.jml_hadir} / ${res.jumlah_mahasiswa}` : '–'}</td>
                      <td className="px-3 py-3">
                        {mulai ? (
                          <Link to={`/kelas/${kelasId}/sesi/${s.id}`} className="btn-ghost btn-sm">
                            {s.status_sesi === 'dibuka' ? 'Lihat' : 'Koreksi'}
                          </Link>
                        ) : <span className="text-muted">–</span>}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}