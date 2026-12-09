import { Link } from 'react-router-dom';
import { api } from '../api.js';
import Icon from './Icon.jsx';
import { useConfirm } from './ui.jsx';
import { fmtTanggal } from '../nav.js';
import { BADGE_SESI } from '../presensi.js';

const pad = (n) => String(n).padStart(2, '0');
const hariIni = () => {
  const d = new Date();
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

// Tabel sesi per kelas (Figma "Detail Kelas > Sesi Presensi") lengkap dengan Buka/Tutup sesi, Koreksi, Ubah, dan Hapus.
export default function TabelSesi({ kelasId, data, totalMhs, onSelesai, onPesan }) {
  const [confirm, dialog] = useConfirm();
  const today = hariIni();

  async function jalankan(permintaan) {
    try {
      const r = await permintaan();
      onPesan('ok', r.message);
    } catch (e) {
      onPesan('error', e.message);
    }
    onSelesai();
  }

  async function hapus(s) {
    const ya = await confirm(`Pertemuan ${s.pertemuan_ke} beserta seluruh presensinya akan dihapus permanen.`, {
      title: 'Hapus sesi ini?',
      ok: 'Ya, hapus'
    });
    if (ya) jalankan(() => api.del(`/sesi/${s.id}`));
  }

  return (
    <section className="card !rounded-2xl !p-0 overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[760px] text-left text-sm">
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
            {data.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-5 py-12 text-center text-sm text-muted">
                  Belum ada sesi presensi. Klik <b>+ Buat Sesi</b> untuk membuat pertemuan pertama.
                </td>
              </tr>
            ) : (
              data.map((s) => {
                const [cls, label] = BADGE_SESI[s.status_sesi];
                const mulai = s.status_sesi !== 'belum_dibuka';
                return (
                  <tr key={s.id} className="even:bg-[#f8faff]">
                    <td className="px-5 py-3 font-semibold text-ink">Pertemuan {s.pertemuan_ke}</td>
                    <td className="px-3 py-3 text-muted">{fmtTanggal(s.tanggal)}</td>
                    <td className="px-3 py-3 text-muted">{s.jam_mulai && s.jam_selesai ? `${s.jam_mulai} – ${s.jam_selesai}` : '–'}</td>
                    <td className="px-3 py-3"><span className={cls}>{label}</span></td>
                    <td className="px-3 py-3 font-medium text-ink">{mulai ? `${s.jml_hadir} / ${totalMhs}` : '–'}</td>
                    <td className="px-3 py-3">
                      <div className="flex flex-wrap items-center gap-2">
                        {s.status_sesi === 'dibuka' && (
                          <button type="button" className="btn-danger btn-sm" onClick={() => jalankan(() => api.post(`/sesi/${s.id}/tutup`))}>Tutup sesi</button>
                        )}
                        {s.status_sesi === 'belum_dibuka' && s.tanggal === today && (
                          <button type="button" className="btn-ghost btn-sm" onClick={() => jalankan(() => api.post(`/sesi/${s.id}/buka`))}>Buka sesi</button>
                        )}
                        {s.status_sesi === 'ditutup' && s.mode === 'tutup' && (
                          <button type="button" className="btn-ghost btn-sm" onClick={() => jalankan(() => api.post(`/sesi/${s.id}/buka`))}>Buka lagi</button>
                        )}
                        {mulai && (
                          <Link to={`/kelas/${kelasId}/sesi/${s.id}`} className="btn-ghost btn-sm">
                            {s.status_sesi === 'dibuka' ? 'Lihat' : 'Koreksi'}
                          </Link>
                        )}
                        <Link to={`/kelas/${kelasId}/sesi/${s.id}/ubah`} aria-label={`Ubah pertemuan ${s.pertemuan_ke}`} className="flex size-8 items-center justify-center rounded-btn text-muted hover:bg-soft hover:text-primary">
                          <Icon name="edit" size={16} />
                        </Link>
                        <button type="button" aria-label={`Hapus pertemuan ${s.pertemuan_ke}`} onClick={() => hapus(s)} className="flex size-8 items-center justify-center rounded-btn text-muted hover:bg-[#fee2e2] hover:text-bad">
                          <Icon name="trash" size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
      {dialog}
    </section>
  );
}