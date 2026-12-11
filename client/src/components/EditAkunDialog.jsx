import { useEffect, useRef, useState } from 'react';
import { api } from '../api.js';
import { ErrorList, Field } from './ui.jsx';
import { ROLE_LABEL } from '../nav.js';

// Dialog admin untuk memperbaiki NIM/NIP (atau username admin) dan peran sebuah akun.
// Terbuka saat `row` terisi; `onClose` dipanggil saat ditutup; `onSaved(pesan)` setelah berhasil disimpan.
// Dipakai di halaman Kelola Akun (AdminAkun.jsx).
export default function EditAkunDialog({ row, me, onClose, onSaved }) {
  const ref = useRef(null);
  const [form, setForm] = useState({ nim_nip: '', role: 'mahasiswa' });
  const [errors, setErrors] = useState([]);
  const [busy, setBusy] = useState(false);
  const diriSendiri = Boolean(row && row.id === me.id);

  useEffect(() => {
    if (!row) return;
    setForm({ nim_nip: row.nim_nip || '', role: row.role });
    setErrors([]);
    if (!ref.current.open) ref.current.showModal();
  }, [row]);

  async function simpan(e) {
    e.preventDefault();
    setErrors([]);
    setBusy(true);
    try {
      const d = await api.put(`/admin/akun/${row.id}`, form);
      ref.current.close();
      onSaved(d.message);
    } catch (err) { setErrors(err.errors || [err.message]); }
    setBusy(false);
  }

  return (
    <dialog ref={ref} onClose={onClose} className="w-[min(92vw,480px)] rounded-[20px] border-0 p-6 text-ink shadow-card backdrop:bg-ink/60">
      <h2 className="text-lg font-bold">Edit data akun</h2>
      <p className="mt-1 text-[13px] text-muted">{row ? `${row.nama} · ${row.email}` : ''}</p>
      <div className="mt-4"><ErrorList errors={errors} /></div>
      <form onSubmit={simpan} className="mt-4 space-y-3.5">
        <Field label="NIM / NIP / Username admin" id="e-nim" hint="Dipakai untuk masuk. Username pilihan mahasiswa/dosen diganti pemiliknya sendiri di halaman Profil.">
          <input id="e-nim" className="input" required maxLength={30} value={form.nim_nip} onChange={(e) => setForm({ ...form, nim_nip: e.target.value })} />
        </Field>
        <Field label="Peran" id="e-role" hint={diriSendiri ? 'Kamu tidak bisa mengubah peranmu sendiri.' : 'Peran tidak bisa diubah jika akun sudah punya data (mata kuliah, kelas, atau presensi).'}>
          <select id="e-role" className="input" value={form.role} disabled={diriSendiri} onChange={(e) => setForm({ ...form, role: e.target.value })}>
            {['mahasiswa', 'dosen', 'admin'].map((r) => <option key={r} value={r}>{ROLE_LABEL[r]}</option>)}
          </select>
        </Field>
        {!diriSendiri && <p className="rounded-btn bg-[#fef3c7] px-3.5 py-2.5 text-xs text-[#78350f]">Setelah disimpan, akun ini otomatis keluar dari semua perangkat dan perlu masuk lagi.</p>}
        <div className="grid grid-cols-2 gap-3 pt-1">
          <button type="button" className="btn-ghost" onClick={() => ref.current.close()}>Batal</button>
          <button className="btn-primary" disabled={busy}>{busy ? 'Menyimpan...' : 'Simpan perubahan'}</button>
        </div>
      </form>
    </dialog>
  );
}