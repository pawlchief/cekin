import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../api.js';
import { Alert, PageHead } from '../components/ui.jsx';
import TabelSesi from '../components/TabelSesi.jsx';

export default function SesiKelas() {
  const { kelasId } = useParams();
  const [res, setRes] = useState(null);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  const muat = useCallback(
    () => api.get(`/presensi/kelas/${kelasId}/sesi`).then(setRes).catch((e) => setError(e.message)),
    [kelasId]
  );
  useEffect(() => { muat(); }, [muat]);

  const pesan = (tipe, teks) => {
    setNotice(tipe === 'ok' ? teks : '');
    setError(tipe === 'ok' ? '' : teks);
  };

  const k = res?.kelas;
  return (
    <div className="flex flex-col gap-[22px]">
      <Link to="/mata-kuliah" className="text-sm font-semibold text-primary">← Mata Kuliah</Link>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <PageHead
            title={k ? `${k.nama_mk} · Kelas ${k.nama_kelas}` : 'Sesi Presensi'}
            sub={k ? `${k.kode_mk}${k.tahun_ajaran ? ` · ${k.tahun_ajaran}` : ''} · ${res.jumlah_mahasiswa} mahasiswa` : 'Memuat...'}
          />
        </div>
        <Link to={`/kelas/${kelasId}/sesi/baru`} className="btn-primary">+ Buat Sesi</Link>
      </div>
      {notice && <Alert type="ok">{notice}</Alert>}
      {error && <Alert>{error}</Alert>}

      {res && <TabelSesi kelasId={kelasId} data={res.data} totalMhs={res.jumlah_mahasiswa} onSelesai={muat} onPesan={pesan} />}
    </div>
  );
}