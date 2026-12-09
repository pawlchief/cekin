import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { api } from '../api.js';
import Icon from '../components/Icon.jsx';
import { Alert, Deco, Field, PageHead } from '../components/ui.jsx';

const HARI = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
const BULAN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
const pad = (n) => String(n).padStart(2, '0');
const hariIni = () => {
  const d = new Date();
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};
function hariTanggal(t) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(t || '');
  if (!m) return '–';
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  return `${HARI[new Date(y, mo - 1, d).getDay()]}, ${d} ${BULAN[mo - 1]} ${y}`;
}

const DAFTAR_JAM = Array.from({ length: 24 }, (_, i) => pad(i));
const DAFTAR_MENIT = Array.from({ length: 60 }, (_, i) => pad(i));

function InputJam24({ id, value, onChange }) {
  const [jam = '', menit = ''] = (value || '').split(':');

  function ubahJam(j) {
    if (!j) return onChange('');
    onChange(`${j}:${menit || '00'}`);
  }

  function ubahMenit(m) {
    if (!m && !jam) return onChange('');
    onChange(`${jam || '07'}:${m || '00'}`);
  }

  return (
    <div className="flex items-center gap-1">
      <select
        id={id}
        aria-label="Jam"
        className="input !px-2 text-center"
        value={jam}
        onChange={(e) => ubahJam(e.target.value)}
      >
        <option value="">--</option>
        {DAFTAR_JAM.map((j) => (
          <option key={j} value={j}>
            {j}
          </option>
        ))}
      </select>
      <span className="font-semibold text-muted">:</span>
      <select
        aria-label="Menit"
        className="input !px-2 text-center"
        value={menit}
        onChange={(e) => ubahMenit(e.target.value)}
      >
        <option value="">--</option>
        {DAFTAR_MENIT.map((m) => (
          <option key={m} value={m}>
            {m}
          </option>
        ))}
      </select>
    </div>
  );
}

const KOSONG = { pertemuan_ke: '', tanggal: '', jam_mulai: '', jam_selesai: '', topik: '' };

// Layar Figma "Dosen - Buat Sesi". Dipakai juga untuk mengubah sesi (rute .../sesi/:sesiId/ubah).
export default function SesiForm() {
  const { kelasId, sesiId } = useParams();
  const navigate = useNavigate();
  const ubah = Boolean(sesiId);

  const [daftarKelas, setDaftarKelas] = useState([]);
  const [kelas, setKelas] = useState(null);
  const [form, setForm] = useState(KOSONG);
  const [siap, setSiap] = useState(false);
  const [sibuk, setSibuk] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    api.get('/kelas').then((d) => setDaftarKelas(d.data || [])).catch(() => {});
  }, []);

  useEffect(() => {
    let batal = false;
    setSiap(false);
    setError('');
    (async () => {
      try {
        const info = await api.get(`/sesi/form?kelas_id=${kelasId}`);
        if (batal) return;
        setKelas(info.kelas);
        if (ubah) {
          const { sesi } = await api.get(`/sesi/${sesiId}`);
          if (batal) return;
          setForm({ pertemuan_ke: String(sesi.pertemuan_ke), tanggal: sesi.tanggal, jam_mulai: sesi.jam_mulai || '', jam_selesai: sesi.jam_selesai || '', topik: sesi.topik || '' });
        } else {
          setForm({ pertemuan_ke: String(info.pertemuan_berikutnya), tanggal: hariIni(), jam_mulai: info.jadwal?.jam_mulai || '', jam_selesai: info.jadwal?.jam_selesai || '', topik: '' });
        }
        setSiap(true);
      } catch (e) {
        if (!batal) setError(e.message);
      }
    })();
    return () => { batal = true; };
  }, [kelasId, sesiId, ubah]);

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  const namaKelas = kelas ? `${kelas.nama_mk} · Kelas ${kelas.nama_kelas}` : '';
  const kembali = `/kelas/${kelasId}`;

  async function simpan(e) {
    e.preventDefault();
    setSibuk(true);
    setError('');
    try {
      if (ubah) await api.put(`/sesi/${sesiId}`, form);
      else await api.post('/sesi', { ...form, kelas_id: Number(kelasId) });
      navigate(kembali);
    } catch (err) {
      setError(err.message);
      setSibuk(false);
    }
  }

  const aturan = [
    form.jam_mulai && form.jam_selesai ? `Presensi hanya bisa diisi antara ${form.jam_mulai} – ${form.jam_selesai}.` : 'Presensi hanya bisa diisi pada waktu sesi.',
    'Satu mahasiswa hanya satu kali presensi per sesi.',
    'Hanya peserta kelas ini yang bisa presensi.'
  ];

  return (
    <div className="flex flex-col gap-[22px]">
      <PageHead title={ubah ? 'Ubah Sesi Presensi' : 'Buat Sesi Presensi'} sub={namaKelas || 'Memuat...'} />
      {error && <Alert>{error}</Alert>}

      <div className="grid items-start gap-[18px] lg:grid-cols-[1.7fr_1fr]">
        <form onSubmit={simpan} className="card flex flex-col gap-4 !rounded-2xl !p-6">
          <h2 className="text-base font-semibold">Detail sesi</h2>

          <Field label="Kelas" id="sesi-kelas">
            <select id="sesi-kelas" className="input" value={kelasId} disabled={ubah} onChange={(e) => navigate(`/kelas/${e.target.value}/sesi/baru`, { replace: true })}>
              {!daftarKelas.some((k) => String(k.id) === String(kelasId)) && <option value={kelasId}>{namaKelas || 'Kelas'}</option>}
              {daftarKelas.map((k) => (
                <option key={k.id} value={k.id}>{k.nama_mk} · Kelas {k.nama_kelas}</option>
              ))}
            </select>
          </Field>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Pertemuan ke" id="sesi-ke">
              <input id="sesi-ke" className="input" type="number" min="1" max="99" required value={form.pertemuan_ke} onChange={set('pertemuan_ke')} />
            </Field>
            <Field label="Tanggal" id="sesi-tanggal">
              <input id="sesi-tanggal" className="input" type="date" required value={form.tanggal} onChange={set('tanggal')} />
            </Field>
            <Field label="Waktu buka" id="sesi-buka">
              <InputJam24
                id="sesi-buka"
                value={form.jam_mulai}
                onChange={(val) => setForm({ ...form, jam_mulai: val })}
              />
            </Field>
            <Field label="Waktu tutup" id="sesi-tutup">
              <InputJam24
                id="sesi-tutup"
                value={form.jam_selesai}
                onChange={(val) => setForm({ ...form, jam_selesai: val })}
              />
            </Field>
          </div>
          <p className="-mt-2 text-xs text-muted">Kosongkan waktu buka dan tutup untuk mengikuti jadwal kelas.</p>

          <Field label="Catatan (opsional)" id="sesi-topik">
            <input id="sesi-topik" className="input" maxLength={150} placeholder="Contoh: Bab 4: Normalisasi" value={form.topik} onChange={set('topik')} />
          </Field>

          <div className="flex flex-wrap justify-end gap-3 pt-1">
            <button type="button" className="btn-ghost" onClick={() => navigate(kembali)}>Batal</button>
            <button className="btn-primary" disabled={sibuk || !siap}>{sibuk ? 'Menyimpan...' : 'Simpan sesi'}</button>
          </div>
        </form>

        <div className="flex flex-col gap-[18px]">
          <section className="relative overflow-hidden rounded-2xl bg-gradient-to-b from-primary to-royal p-5 shadow-card">
            <Deco className="-right-8 -top-10 size-[150px]" />
            <p className="relative text-[11px] font-semibold tracking-[1.5px] text-mist">RINGKASAN SESI</p>
            <p className="relative mt-1.5 text-[28px] font-bold leading-tight text-white">Pertemuan {form.pertemuan_ke || '–'}</p>
            <p className="relative mt-1 text-sm text-mist">{hariTanggal(form.tanggal)}</p>
            <span className="relative mt-3 inline-block rounded-full bg-white/[0.18] px-3 py-1 text-xs font-bold text-white">
              {form.jam_mulai && form.jam_selesai ? `${form.jam_mulai} – ${form.jam_selesai}` : 'Mengikuti jadwal kelas'}
            </span>
          </section>

          <section className="card !rounded-2xl !p-5">
            <h2 className="text-sm font-bold">Aturan presensi</h2>
            <ul className="mt-3 flex flex-col gap-2">
              {aturan.map((t) => (
                <li key={t} className="flex items-start gap-2 text-[13px] text-muted">
                  <Icon name="check" size={16} className="mt-0.5 shrink-0 text-ok" /> {t}
                </li>
              ))}
            </ul>
          </section>
        </div>
      </div>
    </div>
  );
}