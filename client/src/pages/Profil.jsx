
import { useEffect, useRef, useState } from 'react';
import { api } from '../api.js';
import { useAuth } from '../auth.jsx';
import Icon from '../components/Icon.jsx';
import { Alert, AvatarUser, Deco, ErrorList, Field, MobileHeader, PageHead, PasswordInput, useConfirm } from '../components/ui.jsx';
import { ID_LABEL, ROLE_LABEL, fmtWaktu } from '../nav.js';

// Username bisa diedit sendiri oleh semua peran.
// Username admin disimpan di kolom nim_nip.
// Username mahasiswa/dosen disimpan di kolom username.
const FIELDS = {
  mahasiswa: [
    ['nama', 'Nama lengkap'],
    ['_id'],
    ['username', 'Username'],
    ['email', 'Email'],
    ['no_hp', 'No. HP'],
    ['program_studi', 'Program studi'],
    ['angkatan', 'Angkatan']
  ],
  dosen: [
    ['nama', 'Nama lengkap'],
    ['_id'],
    ['username', 'Username'],
    ['email', 'Email'],
    ['no_hp', 'No. HP'],
    ['departemen', 'Departemen'],
    ['jabatan', 'Jabatan']
  ],
  admin: [
    ['nama', 'Nama lengkap'],
    ['username', 'Username'],
    ['email', 'Email'],
    ['no_hp', 'No. HP'],
    ['_akses'],
    ['_login']
  ]
};

const fixedFields = (user) => ({
  _id: [ID_LABEL[user.role], user.nim_nip],
  _akses: ['Hak akses', ROLE_LABEL[user.role]],
  _login: ['Login terakhir', fmtWaktu(user.last_login_at)]
});

const Tile = ({ label, value }) => (
  <div className="flex min-h-[62px] min-w-0 flex-col justify-center gap-[3px] rounded-btn border border-line bg-field px-3.5 py-2.5">
    <span className="text-[11px] font-medium text-muted">{label}</span>
    <span className="text-sm font-semibold [overflow-wrap:anywhere]">{value || '—'}</span>
  </div>
);

// ---------- Foto profil ----------
// Foto dari galeri dipotong persegi di tengah, dikecilkan ke 320 px, lalu dikirim sebagai JPEG.
async function kecilkanFoto(file, sisi = 320) {
  if (!file.type.startsWith('image/')) {
    throw new Error('File harus berupa gambar (JPG, PNG, atau WebP).');
  }

  if (file.size > 15 * 1024 * 1024) {
    throw new Error('Foto terlalu besar (maksimal 15 MB).');
  }

  const dataUrl = await new Promise((ok, no) => {
    const r = new FileReader();
    r.onload = () => ok(r.result);
    r.onerror = () => no(new Error('Gagal membaca file.'));
    r.readAsDataURL(file);
  });

  const img = await new Promise((ok, no) => {
    const i = new Image();
    i.onload = () => ok(i);
    i.onerror = () => no(new Error('File tidak bisa dibuka sebagai gambar. Coba foto lain (JPG atau PNG).'));
    i.src = dataUrl;
  });

  const min = Math.min(img.width, img.height);
  const canvas = document.createElement('canvas');
  canvas.width = sisi;
  canvas.height = sisi;

  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, sisi, sisi);

  ctx.drawImage(
    img,
    (img.width - min) / 2,
    (img.height - min) / 2,
    min,
    min,
    0,
    0,
    sisi,
    sisi
  );

  const bin = atob(canvas.toDataURL('image/jpeg', 0.85).split(',')[1]);
  const bytes = new Uint8Array(bin.length);

  for (let i = 0; i < bin.length; i++) {
    bytes[i] = bin.charCodeAt(i);
  }

  return bytes;
}

function useFoto() {
  const { setUser } = useAuth();
  const [info, setInfo] = useState({ error: '', ok: '' });
  const [busy, setBusy] = useState(false);
  const input = useRef(null);
  const [confirm, dialog] = useConfirm();

  const buka = () => input.current?.click();

  async function dipilih(e) {
    const file = e.target.files?.[0];
    e.target.value = '';

    if (!file) return;

    setInfo({ error: '', ok: '' });
    setBusy(true);

    try {
      const bytes = await kecilkanFoto(file);
      const d = await api.upload('/profil/foto', bytes, 'image/jpeg');

      setUser(d.user);
      setInfo({ error: '', ok: d.message });
    } catch (err) {
      setInfo({ error: err.errors?.[0] || err.message, ok: '' });
    }

    setBusy(false);
  }

  async function hapus() {
    if (!(await confirm('Foto profil akan dihapus dan diganti inisial namamu.', {
      title: 'Hapus foto profil?',
      ok: 'Hapus'
    }))) return;

    setInfo({ error: '', ok: '' });
    setBusy(true);

    try {
      const d = await api.del('/profil/foto');
      setUser(d.user);
      setInfo({ error: '', ok: d.message });
    } catch (err) {
      setInfo({ error: err.errors?.[0] || err.message, ok: '' });
    }

    setBusy(false);
  }

  return { info, busy, input, buka, dipilih, hapus, dialog };
}

const FotoInfo = ({ foto }) => (
  <>
    {foto.info.error && <Alert>{foto.info.error}</Alert>}
    {foto.info.ok && <Alert type="ok">{foto.info.ok}</Alert>}
  </>
);

// Avatar + tombol kamera di pojok kanan bawah.
function FotoProfil({ foto, className, textClass }) {
  const { user } = useAuth();

  return (
    <div className="relative shrink-0">
      <AvatarUser user={user} className={className} textClass={textClass} />
      <button
        type="button"
        onClick={foto.buka}
        disabled={foto.busy}
        aria-label="Ganti foto profil"
        className="absolute -bottom-0.5 -right-0.5 flex size-8 items-center justify-center rounded-full border-2 border-white bg-primary text-white shadow-lift disabled:opacity-60"
      >
        <Icon name="camera" size={15} />
      </button>
    </div>
  );
}

// ---------- Edit profil ----------
// Status edit dipakai bersama oleh tampilan desktop dan mobile.
function useEditProfil() {
  const { user, setUser } = useAuth();
  const [edit, setEdit] = useState(false);
  const [form, setForm] = useState({});
  const [info, setInfo] = useState({ errors: [], ok: '' });
  const [busy, setBusy] = useState(false);

  function mulai() {
    setForm({
      ...user,
      angkatan: user.angkatan ?? '',
      username: user.username ?? (user.role === 'admin' ? user.nim_nip : ''),
      password_saat_ini: ''
    });

    setInfo({ errors: [], ok: '' });
    setEdit(true);
  }

  async function simpan(e) {
    e.preventDefault();
    setBusy(true);
    setInfo({ errors: [], ok: '' });

    try {
      const d = await api.put('/profil', form);
      setUser(d.user);
      setEdit(false);
      setInfo({ errors: [], ok: d.message });
    } catch (err) {
      setInfo({ errors: err.errors, ok: '' });
    }

    setBusy(false);
  }

  return { edit, setEdit, form, setForm, info, busy, mulai, simpan };
}

// Semua kolom memakai bentuk yang sama.
// Kolom hanya-baca ditampilkan abu-abu dan tidak bisa diketik.
function FieldsEdit({ ed, prefix }) {
  const { user } = useAuth();
  const { form, setForm } = ed;
  const fixed = fixedFields(user);

  const emailBerubah =
    String(form.email ?? '').trim().toLowerCase() !==
    String(user.email).toLowerCase();

  const usernameSaatIni =
    user.username ?? (user.role === 'admin' ? user.nim_nip : '');

  const usernameBerubah =
    String(form.username ?? '').trim() !== usernameSaatIni;

  return (
    <>
      {FIELDS[user.role].map(([key, label]) =>
        key.startsWith('_') ? (
          <Field key={key} label={fixed[key][0]} id={`${prefix}-${key}`}>
            <input
              id={`${prefix}-${key}`}
              className="input !h-10 cursor-not-allowed !bg-line/40 text-muted"
              value={fixed[key][1] || '—'}
              readOnly
            />
          </Field>
        ) : (
          <Field
            key={key}
            label={label}
            id={`${prefix}-${key}`}
            hint={
              key === 'username'
                ? 'Bisa dipakai untuk masuk. 3-30 karakter, diawali huruf.'
                : undefined
            }
          >
            <input
              id={`${prefix}-${key}`}
              className="input !h-10"
              value={form[key] ?? ''}
              maxLength={key === 'email' ? 150 : key === 'username' ? 30 : 100}
              type={key === 'email' ? 'email' : 'text'}
              autoComplete={key === 'email' ? 'email' : undefined}
              autoCapitalize={key === 'username' ? 'none' : undefined}
              spellCheck={key === 'username' ? false : undefined}
              placeholder={key === 'username' ? 'Belum diatur' : undefined}
              inputMode={key === 'angkatan' ? 'numeric' : undefined}
              onChange={(e) =>
                setForm({ ...form, [key]: e.target.value })
              }
            />
          </Field>
        )
      )}

      {(emailBerubah || usernameBerubah) && (
        <div className="flex flex-col gap-1.5 rounded-btn border border-line bg-soft p-3 sm:col-span-2">
          <Field label="Kata sandi saat ini" id={`${prefix}-pwemail`}>
            <PasswordInput
              id={`${prefix}-pwemail`}
              value={form.password_saat_ini ?? ''}
              autoComplete="current-password"
              placeholder="••••••••"
              onChange={(e) =>
                setForm({ ...form, password_saat_ini: e.target.value })
              }
            />
          </Field>

          <p className="text-xs text-muted">
            Diperlukan untuk mengganti email atau username. Setelah diganti,
            perangkat lain akan keluar otomatis.
          </p>
        </div>
      )}
    </>
  );
}

// Kartu informasi akun versi mobile.
function InfoMobile({ ed }) {
  const { user } = useAuth();
  const { edit, setEdit, info, busy, simpan } = ed;
  const fixed = fixedFields(user);

  const fields = FIELDS[user.role].filter(
    ([k]) => k !== 'nama' && k !== '_id'
  );

  return (
    <form
      onSubmit={simpan}
      className="rounded-2xl border border-line bg-white p-4 shadow-card lg:hidden"
    >
      <div className="space-y-3 empty:hidden">
        <ErrorList errors={info.errors} />
        {info.ok && <Alert type="ok">{info.ok}</Alert>}
      </div>

      {edit ? (
        <div className="flex flex-col gap-3">
          <FieldsEdit ed={ed} prefix="m" />

          <div className="grid grid-cols-2 gap-2.5 pt-1">
            <button
              type="button"
              className="btn-ghost"
              onClick={() => setEdit(false)}
            >
              Batal
            </button>

            <button className="btn-primary" disabled={busy}>
              {busy ? 'Menyimpan...' : 'Simpan'}
            </button>
          </div>
        </div>
      ) : (
        <dl className="divide-y divide-line">
          {fields.map(([key, label]) => {
            const [l, v] = key.startsWith('_')
              ? fixed[key]
              : [label, user[key]];

            return (
              <div key={key} className="py-2.5 first:pt-0 last:pb-0">
                <dt className="text-xs leading-[14px] text-muted">{l}</dt>
                <dd className="mt-0.5 break-words text-[15px] font-semibold leading-5">
                  {v || '—'}
                </dd>
              </div>
            );
          })}
        </dl>
      )}
    </form>
  );
}

function InfoCard({ ed }) {
  const { user } = useAuth();
  const { edit, setEdit, info, busy, mulai, simpan } = ed;
  const fixed = fixedFields(user);

  return (
    <form
      onSubmit={simpan}
      className="card hidden min-w-0 flex-1 !rounded-2xl !p-5 lg:block"
    >
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-base font-semibold">Informasi akun</h2>

        {!edit ? (
          <button
            type="button"
            className="btn-ghost btn-sm"
            onClick={mulai}
          >
            <Icon name="edit" className="text-primary" />
            Edit profil
          </button>
        ) : (
          <div className="flex gap-2">
            <button
              type="button"
              className="btn-ghost btn-sm"
              onClick={() => setEdit(false)}
            >
              Batal
            </button>

            <button className="btn-primary btn-sm" disabled={busy}>
              {busy ? 'Menyimpan...' : 'Simpan'}
            </button>
          </div>
        )}
      </div>

      <div className="mt-3.5 space-y-3 empty:hidden">
        <ErrorList errors={info.errors} />
        {info.ok && <Alert type="ok">{info.ok}</Alert>}
      </div>

      <div className={`mt-3.5 grid gap-3.5 sm:grid-cols-2 ${edit ? 'items-start' : ''}`}>
        {edit ? (
          <FieldsEdit ed={ed} prefix="f" />
        ) : (
          FIELDS[user.role].map(([key, label]) =>
            key.startsWith('_') ? (
              <Tile
                key={key}
                label={fixed[key][0]}
                value={fixed[key][1]}
              />
            ) : (
              <Tile
                key={key}
                label={label}
                value={user[key]}
              />
            )
          )
        )}
      </div>

      <p className="mt-3.5 text-xs text-muted">
        {user.role === 'admin'
          ? 'Username dan email bisa kamu ganti sendiri dengan konfirmasi kata sandi saat ini. Peran tetap hanya bisa diubah administrator lain.'
          : `${ID_LABEL[user.role]} dan peran hanya bisa diubah administrator. Username bisa kamu ganti sendiri. Mengganti email atau username butuh kata sandi saat ini.`}
      </p>
    </form>
  );
}

function PasswordCard({ openMobile }) {
  const { logout } = useAuth();
  const kosong = { lama: '', baru: '', konfirmasi: '' };

  const [pw, setPw] = useState(kosong);
  const [info, setInfo] = useState({ errors: [], ok: '' });
  const [busy, setBusy] = useState(false);

  const set = (k) => (e) =>
    setPw({ ...pw, [k]: e.target.value });

  async function ganti(e) {
    e.preventDefault();
    setInfo({ errors: [], ok: '' });
    setBusy(true);

    try {
      const d = await api.post('/profil/password', pw);
      setPw(kosong);
      setInfo({ errors: [], ok: d.message });
    } catch (err) {
      setInfo({ errors: err.errors, ok: '' });
    }

    setBusy(false);
  }

  return (
    <form
      onSubmit={ganti}
      className={`card w-full flex-col gap-3 !rounded-2xl !p-5 lg:flex lg:w-[380px] lg:shrink-0 ${openMobile ? 'flex' : 'hidden'}`}
    >
      <div className="flex items-center gap-2.5">
        <span className="flex size-[34px] items-center justify-center rounded-btn bg-soft text-primary">
          <Icon name="lock" />
        </span>
        <h2 className="text-base font-semibold">Ganti password</h2>
      </div>

      <ErrorList errors={info.errors} />
      {info.ok && <Alert type="ok">{info.ok}</Alert>}

      <Field label="Password lama" id="lama">
        <PasswordInput
          id="lama"
          value={pw.lama}
          onChange={set('lama')}
          autoComplete="current-password"
          placeholder="••••••••"
        />
      </Field>

      <Field label="Password baru" id="baru">
        <PasswordInput
          id="baru"
          value={pw.baru}
          onChange={set('baru')}
          autoComplete="new-password"
          placeholder="••••••••"
        />
      </Field>

      <Field label="Konfirmasi password baru" id="konfirmasi">
        <PasswordInput
          id="konfirmasi"
          value={pw.konfirmasi}
          onChange={set('konfirmasi')}
          autoComplete="new-password"
          placeholder="••••••••"
        />
      </Field>

      <p className="text-xs text-muted">
        Minimal 8 karakter, kombinasi huruf dan angka.
      </p>

      <button className="btn-primary" disabled={busy}>
        {busy ? 'Menyimpan...' : 'Simpan password'}
      </button>

      <button
        type="button"
        className="btn-danger hidden lg:inline-flex"
        onClick={logout}
      >
        <Icon name="logout" />
        Keluar dari akun
      </button>
    </form>
  );
}

// Header profil mobile + ringkasan untuk mahasiswa.
function ProfilMobile({ ed, foto }) {
  const { user } = useAuth();
  const [ringkas, setRingkas] = useState(null);

  useEffect(() => {
    if (user.role === 'mahasiswa') {
      api.get('/dashboard')
        .then((d) => setRingkas(d.ringkas))
        .catch(() => {});
    }
  }, [user.role]);

  return (
    <div className="flex flex-col gap-3.5 lg:hidden">
      <MobileHeader
        title="Profil Saya"
        titleClass="text-[17px] leading-[22px]"
        className="!rounded-b-[32px] !pb-[38px]"
        right={
          <button
            type="button"
            aria-label="Edit profil"
            onClick={ed.edit ? () => ed.setEdit(false) : ed.mulai}
            className="flex size-[34px] shrink-0 items-center justify-center rounded-[10px] bg-white/20 text-white"
          >
            <Icon name="edit" size={16} />
          </button>
        }
      >
        <div className="mt-1 flex flex-col items-center text-center">
          <FotoProfil
            foto={foto}
            className="size-[88px] border-4 border-white"
            textClass="text-[32px]"
          />

          <p className="mt-2.5 max-w-full break-words text-[22px] font-bold leading-7 text-white">
            {user.nama}
          </p>

          <span className="mt-2 rounded-full bg-white/[0.22] px-3 py-1 text-xs font-semibold leading-4 text-white">
            {ROLE_LABEL[user.role]}
            {user.role !== 'admin' && ` · ${ID_LABEL[user.role]} ${user.nim_nip}`}
          </span>

          {user.foto && (
            <button
              type="button"
              onClick={foto.hapus}
              disabled={foto.busy}
              className="mt-2 text-xs font-medium text-white/80 underline"
            >
              Hapus foto
            </button>
          )}
        </div>
      </MobileHeader>

      <FotoInfo foto={foto} />

      {user.role === 'mahasiswa' && (
        <div className="grid grid-cols-3 gap-3">
          {[
            ['Kelas', ringkas ? ringkas.kelas : '–'],
            ['Hadir', ringkas
              ? (ringkas.rata_hadir == null
                ? '–'
                : `${String(ringkas.rata_hadir).replace('.', ',')}%`)
              : '–'],
            ['Izin/Sakit', ringkas ? ringkas.izin_sakit : '–']
          ].map(([l, v]) => (
            <div
              key={l}
              className="rounded-[14px] border border-line bg-white py-2.5 text-center shadow-lift"
            >
              <p className="text-[22px] font-bold leading-tight text-primary">
                {v}
              </p>
              <p className="text-xs text-muted">{l}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function AksiMobile({ openPw, setOpenPw }) {
  const { logout } = useAuth();

  return (
    <div className="flex flex-col gap-3 lg:hidden">
      <button
        type="button"
        onClick={() => setOpenPw(!openPw)}
        aria-expanded={openPw}
        className="flex items-center justify-center gap-2 rounded-[14px] border border-line bg-white py-3 text-sm font-semibold"
      >
        <Icon name="lock" size={16} />
        Ganti password
      </button>

      <button
        type="button"
        onClick={logout}
        className="flex items-center justify-center gap-2 rounded-[14px] bg-[#fee2e2] py-3 text-sm font-semibold text-bad"
      >
        <Icon name="logout" size={16} />
        Keluar dari akun
      </button>
    </div>
  );
}

export default function Profil() {
  const { user } = useAuth();
  const ed = useEditProfil();
  const foto = useFoto();
  const [openPw, setOpenPw] = useState(false);

  return (
    <div className="flex flex-col gap-3.5 lg:gap-[22px]">
      <input
        ref={foto.input}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={foto.dipilih}
      />

      {foto.dialog}

      <ProfilMobile ed={ed} foto={foto} />
      <InfoMobile ed={ed} />
      <AksiMobile openPw={openPw} setOpenPw={setOpenPw} />

      <div className="hidden lg:block">
        <PageHead
          title="Profil Saya"
          sub="Kelola informasi akun dan keamanan"
        />
      </div>

      <section className="hidden overflow-hidden rounded-[20px] border border-line bg-white shadow-card lg:block">
        <div className="relative flex min-h-[150px] items-center gap-5 overflow-hidden bg-gradient-to-b from-primary to-royal px-7 py-6">
          <Deco className="-right-[60px] -top-[90px] size-[300px]" />
          <Deco className="right-10 top-10 size-[200px]" />
          <Deco className="-left-[50px] top-20 size-[140px]" />

          <FotoProfil
            foto={foto}
            className="size-[96px] border-4 border-white"
            textClass="text-[34px]"
          />

          <div className="relative min-w-0 flex-1">
            <p className="truncate text-[26px] font-bold leading-8 text-white">
              {user.nama}
            </p>

            <div className="mt-1.5 flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-white/[0.22] px-2.5 py-1 text-xs font-semibold text-white">
                {ROLE_LABEL[user.role]}
              </span>
            </div>
          </div>

          <div className="relative flex shrink-0 gap-2.5">
            <button
              type="button"
              onClick={foto.buka}
              disabled={foto.busy}
              className="btn-white btn-sm disabled:opacity-60"
            >
              <Icon name="camera" size={16} />
              {foto.busy ? 'Memproses...' : 'Ganti foto'}
            </button>

            {user.foto && (
              <button
                type="button"
                onClick={foto.hapus}
                disabled={foto.busy}
                className="rounded-btn bg-white/[0.18] px-3.5 py-2 text-[13px] font-semibold text-white hover:bg-white/25 disabled:opacity-60"
              >
                Hapus foto
              </button>
            )}
          </div>
        </div>
      </section>

      <div className="hidden space-y-3 empty:hidden lg:block">
        <FotoInfo foto={foto} />
      </div>

      <div className="flex flex-col items-start gap-3.5 lg:flex-row lg:gap-[18px]">
        <InfoCard ed={ed} />
        <PasswordCard openMobile={openPw} />
      </div>
    </div>
  );
}
