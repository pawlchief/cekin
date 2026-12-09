import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';
import { Alert, Field, useConfirm } from '../components/ui.jsx';
import { bersihkanNamaKelas, opsiTahunAjaran, tahunAjaranSekarang } from '../kelasUtil.js';

const HARI_LABEL = {
  senin: 'Senin',
  selasa: 'Selasa',
  rabu: 'Rabu',
  kamis: 'Kamis',
  jumat: 'Jumat'
};

const BULAN = [
  'Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun',
  'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'
];

const HARI_INDO = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];

function tanggalHariIni() {
  const d = new Date();
  return `${HARI_INDO[d.getDay()]}, ${d.getDate()} ${BULAN[d.getMonth()]} ${d.getFullYear()}`;
}

// 4 warna persis seperti desain kiri: Biru, Teal, Oranye, Ungu
const TEMA_HEADER = [
  'bg-gradient-to-br from-[#2563eb] via-[#1d4ed8] to-[#1e40af]', // Biru
  'bg-gradient-to-br from-[#14b8a6] via-[#0d9488] to-[#115e59]', // Teal
  'bg-gradient-to-br from-[#f59e0b] via-[#d97706] to-[#b45309]', // Oranye
  'bg-gradient-to-br from-[#8b5cf6] via-[#7c3aed] to-[#5b21b6]'  // Ungu
];

function pilihHeaderKelas(kls) {
  const seed = `${kls.id}-${kls.kode_join || ''}`;
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  }
  return TEMA_HEADER[hash % TEMA_HEADER.length];
}

export default function KelasDosen() {
  const [listMk, setListMk] = useState([]);
  const [listKelas, setListKelas] = useState([]);
  const [jadwalMap, setJadwalMap] = useState({});
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  const [formKelas, setFormKelas] = useState({
    mata_kuliah_id: '',
    nama_kelas: '',
    tahun_ajaran: tahunAjaranSekarang()
  });
  const [modalErr, setModalErr] = useState('');
  const kelasDialog = useRef(null);
  useConfirm();

  const loadSemua = useCallback(async () => {
    try {
      const [mkRes, jadwalRes] = await Promise.all([
        api.get('/mata-kuliah'),
        api.get('/jadwal/saya').catch(() => ({ data: [] }))
      ]);

      const mks = mkRes.data || [];
      setListMk(mks);

      const jMap = {};
      for (const j of jadwalRes.data || []) {
        jMap[j.kelas_id] = j;
      }
      setJadwalMap(jMap);

      const detailList = await Promise.all(
        mks.map((mk) => api.get(`/mata-kuliah/${mk.id}`).catch(() => ({ data: { kelas: [] } })))
      );

      const gabungan = [];
      mks.forEach((mk, idx) => {
        const kelasMk = detailList[idx]?.data?.kelas || [];
        for (const kls of kelasMk) {
          gabungan.push({
            ...kls,
            kode_mk: mk.kode_mk,
            nama_mk: mk.nama_mk,
            sks: mk.sks
          });
        }
      });

      setListKelas(gabungan);
      setError('');
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSemua();
  }, [loadSemua]);

  function bukaModalBuat() {
    setModalErr('');
    setFormKelas({
      mata_kuliah_id: listMk[0]?.id ? String(listMk[0].id) : '',
      nama_kelas: '',
      tahun_ajaran: tahunAjaranSekarang()
    });
    kelasDialog.current.showModal();
  }

  async function simpanKelas(e) {
    e.preventDefault();
    setModalErr('');
    setNotice('');
    if (!formKelas.mata_kuliah_id) {
      setModalErr('Pilih mata kuliah terlebih dahulu.');
      return;
    }
    try {
      const res = await api.post('/kelas', {
        mata_kuliah_id: Number(formKelas.mata_kuliah_id),
        nama_kelas: bersihkanNamaKelas(formKelas.nama_kelas),
        tahun_ajaran: formKelas.tahun_ajaran
      });
      setNotice(res.message || 'Kelas baru berhasil dibuat.');
      kelasDialog.current.close();
      await loadSemua();
    } catch (err) {
      setModalErr(err.message);
    }
  }

  return (
    <div className="flex flex-col gap-6">
      {/* Header Atas: Judul kiri, Pill Tanggal + Tombol "+ Buat Kelas" berdampingan di kanan */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-[26px] font-extrabold tracking-tight text-ink">Kelas Saya</h1>
          <p className="mt-1 text-sm text-muted">Kelas yang kamu ampu · {tahunAjaranSekarang()}</p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="inline-flex h-[42px] items-center gap-2 rounded-xl border border-line bg-white px-3.5 text-xs font-medium text-muted shadow-card">
            <svg
              className="size-4 text-primary"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
              <line x1="16" y1="2" x2="16" y2="6" />
              <line x1="8" y1="2" x2="8" y2="6" />
              <line x1="3" y1="10" x2="21" y2="10" />
            </svg>
            <span>{tanggalHariIni()}</span>
          </div>

          <button type="button" onClick={bukaModalBuat} className="btn-primary !h-[42px] !px-4">
            + Buat Kelas
          </button>
        </div>
      </div>

      {notice && <Alert type="ok">{notice}</Alert>}
      {error && <Alert>{error}</Alert>}

      {loading ? (
        <div className="rounded-2xl border border-line bg-white p-10 text-center text-sm text-muted shadow-card">
          Memuat daftar kelas yang kamu ampu...
        </div>
      ) : (
        <div className="grid items-start gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {listKelas.map((kls) => {
            const headerGradient = pilihHeaderKelas(kls);
            const jdw = jadwalMap[kls.id];

            return (
              <div
                key={kls.id}
                className="flex flex-col overflow-hidden rounded-2xl border border-line bg-white shadow-card transition hover:-translate-y-0.5"
              >
                <div
                  className={`relative flex min-h-[120px] flex-col justify-between overflow-hidden p-5 text-white ${headerGradient}`}
                >
                  <span className="pointer-events-none absolute -bottom-8 right-12 h-28 w-28 rounded-full bg-white/15" />
                  <span className="pointer-events-none absolute -right-6 -top-6 h-24 w-24 rounded-full bg-white/10" />

                  <div className="relative">
                    <span className="inline-block rounded-full bg-white/20 px-3 py-0.5 text-[11px] font-bold tracking-wide text-white backdrop-blur-xs">
                      {kls.kode_mk} · {kls.sks} SKS
                    </span>
                  </div>

                  <h3 className="relative mt-4 text-lg font-bold leading-snug text-white">
                    {kls.nama_mk}
                  </h3>
                </div>

                <div className="flex flex-1 flex-col justify-between p-5">
                  <div>
                    <p className="text-sm font-bold text-ink">
                      Kelas {kls.nama_kelas} · {kls.tahun_ajaran || tahunAjaranSekarang()}
                    </p>
                    <p className="mt-1 text-xs text-muted">
                      {kls.jumlah_peserta ?? 0} mahasiswa
                      {jdw ? ` · ${HARI_LABEL[jdw.hari] || jdw.hari} ${jdw.jam_mulai}` : ''}
                    </p>
                  </div>

                  <div className="mt-4 flex items-center justify-between gap-2 border-t border-line pt-3.5">
                    <span className="inline-flex items-center gap-1.5 rounded-lg bg-[#f1f5f9] px-2.5 py-1 text-xs text-muted">
                      Kode{' '}
                      <strong className="font-mono font-bold tracking-wider text-primary">
                        {kls.kode_join}
                      </strong>
                    </span>

                    <Link
                      to={`/kelas/${kls.id}`}
                      className="text-xs font-bold text-primary transition hover:underline"
                    >
                      Buka →
                    </Link>
                  </div>
                </div>
              </div>
            );
          })}

          {/* Kartu Dashed: Buat kelas baru dengan tinggi proporsional sesuai desain kiri */}
          <button
            type="button"
            onClick={bukaModalBuat}
            className="flex min-h-[168px] flex-col items-center justify-center rounded-2xl border-2 border-dashed border-[#bfdbfe] bg-white/70 p-6 text-center transition hover:border-primary hover:bg-soft/40"
          >
            <span className="flex size-9 items-center justify-center rounded-full bg-soft text-base font-bold text-primary">
              +
            </span>
            <span className="mt-2.5 text-sm font-bold text-primary">Buat kelas baru</span>
            <span className="mt-1 text-xs text-muted">
              Kode join dibuat otomatis oleh sistem
            </span>
          </button>
        </div>
      )}

      {/* Modal Buat Kelas Baru */}
      <dialog
        ref={kelasDialog}
        className="w-[min(92vw,460px)] rounded-[20px] border-0 bg-white p-6 text-ink shadow-card backdrop:bg-ink/60"
      >
        <h2 className="text-lg font-bold">Buat Kelas Baru</h2>
        <p className="mt-1 text-[13px] text-muted">
          Pilih mata kuliah dan isi nama kelas, kode join dibuat otomatis.
        </p>
        {modalErr && (
          <div className="mt-3">
            <Alert>{modalErr}</Alert>
          </div>
        )}
        {listMk.length === 0 ? (
          <div className="mt-4 space-y-4">
            <p className="rounded-xl bg-soft p-3 text-xs text-primary">
              Kamu belum memiliki mata kuliah. Buat mata kuliah terlebih dahulu di menu{' '}
              <strong>Mata Kuliah</strong>.
            </p>
            <div className="flex justify-end gap-2">
              <button type="button" className="btn-ghost" onClick={() => kelasDialog.current.close()}>
                Tutup
              </button>
              <Link to="/mata-kuliah" className="btn-primary">
                Ke Mata Kuliah
              </Link>
            </div>
          </div>
        ) : (
          <form onSubmit={simpanKelas} className="mt-4 space-y-3.5">
            <Field label="Mata Kuliah" id="kls-mk">
              <select
                id="kls-mk"
                className="input"
                value={formKelas.mata_kuliah_id}
                onChange={(e) => setFormKelas({ ...formKelas, mata_kuliah_id: e.target.value })}
                required
              >
                {listMk.map((mk) => (
                  <option key={mk.id} value={mk.id}>
                    {mk.kode_mk} · {mk.nama_mk}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Nama Kelas" id="kls-nama-baru">
              <input
                id="kls-nama-baru"
                className="input"
                placeholder="Contoh: A"
                required
                maxLength={50}
                value={formKelas.nama_kelas}
                onChange={(e) => setFormKelas({ ...formKelas, nama_kelas: e.target.value })}
              />
            </Field>
            <Field label="Semester / Tahun Ajaran" id="kls-ta-baru">
              <select
                id="kls-ta-baru"
                className="input"
                value={formKelas.tahun_ajaran}
                onChange={(e) => setFormKelas({ ...formKelas, tahun_ajaran: e.target.value })}
              >
                {!formKelas.tahun_ajaran && <option value="">Pilih semester</option>}
                {opsiTahunAjaran(formKelas.tahun_ajaran).map((t) => (
                  <option key={t} value={t}>
                    {t}{t === tahunAjaranSekarang() ? ' (semester ini)' : ''}
                  </option>
                ))}
              </select>
            </Field>
            <div className="grid grid-cols-2 gap-3 pt-2">
              <button type="button" className="btn-ghost" onClick={() => kelasDialog.current.close()}>
                Batal
              </button>
              <button className="btn-primary">Simpan kelas</button>
            </div>
          </form>
        )}
      </dialog>
    </div>
  );
}