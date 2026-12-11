import { useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../api.js';
import Icon from '../components/Icon.jsx';
import { Deco, MobileHeader, PageHead } from '../components/ui.jsx';

const HARI_LABEL = {
  senin: 'Senin',
  selasa: 'Selasa',
  rabu: 'Rabu',
  kamis: 'Kamis',
  jumat: 'Jumat'
};

const HASIL_CARDS = [
  {
    key: 'JOINED',
    title: 'Berhasil bergabung',
    defaultDesc: 'Kamu akan terdaftar sebagai peserta kelas yang dicari.',
    bg: 'bg-[#dcfce7] border-[#bbf7d0]',
    iconBg: 'border border-[#16a34a] text-[#16a34a]',
    titleCls: 'text-[#15803d]',
    icon: 'check'
  },
  {
    key: 'INVALID',
    title: 'Kode tidak valid',
    defaultDesc: 'Periksa lagi kode dari dosenmu.',
    bg: 'bg-[#fee2e2] border-[#fecaca]',
    iconBg: 'border border-[#dc2626] text-[#dc2626]',
    titleCls: 'text-[#b91c1c]',
    icon: 'warn'
  },
  {
    key: 'CLOSED',
    title: 'Pendaftaran ditutup',
    defaultDesc: 'Dosen sedang menutup pendaftaran kelas ini.',
    bg: 'bg-[#fef3c7] border-[#fde68a]',
    iconBg: 'border border-[#d97706] text-[#d97706]',
    titleCls: 'text-[#b45309]',
    icon: 'lock'
  },
  {
    key: 'ALREADY_JOINED',
    title: 'Sudah terdaftar',
    defaultDesc: 'Kamu sudah menjadi peserta kelas ini.',
    bg: 'bg-[#e0f2fe] border-[#bae6fd]',
    iconBg: 'border border-[#0284c7] text-[#0284c7]',
    titleCls: 'text-[#0369a1]',
    icon: 'user'
  }
];

export default function GabungKelas() {
  const navigate = useNavigate();
  const [chars, setChars] = useState(['', '', '', '', '', '']);
  const [searching, setSearching] = useState(false);
  const [joining, setJoining] = useState(false);
  const [kelasDitemukan, setKelasDitemukan] = useState(null);
  const [activeStatus, setActiveStatus] = useState(null);
  const [statusMessage, setStatusMessage] = useState('');

  const inputRefs = useRef([]);
  const kodeGabungan = chars.join('');

  async function jalankanPencarian(kodeTarget) {
    if (kodeTarget.length < 6) {
      setKelasDitemukan(null);
      setActiveStatus('INVALID');
      setStatusMessage('Masukkan lengkap 6 karakter kode kelas dari dosenmu.');
      return;
    }

    setSearching(true);
    setActiveStatus(null);
    setStatusMessage('');
    try {
      const res = await api.get(`/kelas/cari/${kodeTarget}`);
      setKelasDitemukan(res.data);

      if (res.status_kode === 'ALREADY_JOINED') {
        setActiveStatus('ALREADY_JOINED');
        setStatusMessage('Kamu sudah menjadi peserta kelas ini.');
      } else if (res.status_kode === 'CLOSED') {
        setActiveStatus('CLOSED');
        setStatusMessage('Dosen sedang menutup pendaftaran kelas ini.');
      }
    } catch (err) {
      setKelasDitemukan(null);
      setActiveStatus(err.data?.status_kode || 'INVALID');
      setStatusMessage(err.message);
    } finally {
      setSearching(false);
    }
  }

  function handleChange(index, rawValue) {
    const clean = rawValue.toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (!clean) {
      const next = [...chars];
      next[index] = '';
      setChars(next);
      return;
    }

    const next = [...chars];
    for (let i = 0; i < clean.length && index + i < 6; i++) {
      next[index + i] = clean[i];
    }
    setChars(next);

    const nextFocus = Math.min(index + clean.length, 5);
    inputRefs.current[nextFocus]?.focus();

    const kodeLengkap = next.join('');
    if (kodeLengkap.length === 6 && window.innerWidth < 1024) {
      jalankanPencarian(kodeLengkap);
    }
  }

  function handleKeyDown(index, e) {
    if (e.key === 'Backspace' && !chars[index] && index > 0) {
      const next = [...chars];
      next[index - 1] = '';
      setChars(next);
      inputRefs.current[index - 1]?.focus();
    } else if (e.key === 'ArrowLeft' && index > 0) {
      inputRefs.current[index - 1]?.focus();
    } else if (e.key === 'ArrowRight' && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }
  }

  function handlePaste(e) {
    e.preventDefault();
    const pasted = (e.clipboardData.getData('text') || '')
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, '')
      .slice(0, 6);
    if (!pasted) return;
    const next = ['', '', '', '', '', ''];
    for (let i = 0; i < pasted.length; i++) {
      next[i] = pasted[i];
    }
    setChars(next);
    inputRefs.current[Math.min(pasted.length, 5)]?.focus();

    if (pasted.length === 6 && window.innerWidth < 1024) {
      jalankanPencarian(pasted);
    }
  }

  function handleSubmitCari(e) {
    e.preventDefault();
    jalankanPencarian(kodeGabungan);
  }

  async function gabungKelas() {
    if (!kelasDitemukan) return;
    setJoining(true);
    try {
      await api.post('/kelas/gabung', { kode_join: kelasDitemukan.kode_join });
      setActiveStatus('JOINED');
      setStatusMessage(
        `Kamu terdaftar di ${kelasDitemukan.nama_mk} · Kelas ${kelasDitemukan.nama_kelas}.`
      );
      setKelasDitemukan((prev) =>
        prev
          ? {
              ...prev,
              sudah_terdaftar: true,
              jumlah_peserta: Number(prev.jumlah_peserta || 0) + 1
            }
          : null
      );
    } catch (err) {
      setActiveStatus(err.data?.status_kode || 'INVALID');
      setStatusMessage(err.message);
    } finally {
      setJoining(false);
    }
  }

  function resetForm() {
    setChars(['', '', '', '', '', '']);
    setKelasDitemukan(null);
    setActiveStatus(null);
    setStatusMessage('');
    inputRefs.current[0]?.focus();
  }

  const infoStatus = HASIL_CARDS.find((h) => h.key === activeStatus);

  return (
    <div className="flex flex-col gap-3.5 lg:gap-[22px]">
      {/* ================= HEADER MOBILE (Figma M7) ================= */}
      <MobileHeader title="Gabung Kelas" titleClass="text-lg leading-[22px]" back="/kelas-saya" sub="Masukkan kode dari dosenmu" />

      {/* ================= HEADER DESKTOP (Figma 20) ================= */}
      <div className="hidden lg:block">
        <PageHead title="Gabung Kelas" sub="Masukkan kode kelas dari dosenmu" />
      </div>

      <div className="grid items-start gap-3.5 lg:grid-cols-[1fr_360px] lg:gap-6">
        <div className="flex flex-col gap-3.5 lg:rounded-2xl lg:border lg:border-line lg:bg-white lg:p-6 lg:shadow-card">
          <form onSubmit={handleSubmitCari} className="rounded-[20px] border border-line bg-white p-[18px] shadow-card lg:rounded-none lg:border-0 lg:bg-transparent lg:p-0 lg:shadow-none">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-ink lg:text-base">Kode kelas</h2>
              {(kodeGabungan.length > 0 || kelasDitemukan) && (
                <button type="button" onClick={resetForm} className="text-xs font-semibold text-primary lg:hidden">Reset</button>
              )}
            </div>
            <p className="mt-1 hidden text-xs text-muted lg:block">Kode terdiri dari 6 karakter huruf dan angka.</p>

            <div className="mt-3 grid grid-cols-6 gap-2 lg:mt-4 lg:flex lg:flex-wrap lg:items-center lg:gap-3" onPaste={handlePaste}>
              {chars.map((char, idx) => (
                <input
                  key={idx}
                  ref={(el) => (inputRefs.current[idx] = el)}
                  type="text"
                  inputMode="text"
                  autoCapitalize="characters"
                  maxLength={6}
                  value={char}
                  onChange={(e) => handleChange(idx, e.target.value)}
                  onKeyDown={(e) => handleKeyDown(idx, e)}
                  aria-label={`Karakter kode ke-${idx + 1}`}
                  className="h-[50px] w-full min-w-0 rounded-[10px] border border-primary bg-soft text-center font-mono text-xl font-bold uppercase text-primary transition focus:outline-none focus:ring-2 focus:ring-primary/25 lg:size-14 lg:rounded-xl lg:border-2 lg:border-[#bfdbfe] lg:bg-white lg:text-2xl"
                />
              ))}
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-2.5 lg:mt-5">
              <button type="submit" disabled={searching || kodeGabungan.length < 6} className="btn-primary w-full !py-3 lg:w-auto lg:!px-5">
                <Icon name="search" />
                {searching ? 'Mencari...' : 'Cari kelas'}
              </button>
              {(kodeGabungan.length > 0 || kelasDitemukan) && (
                <button type="button" onClick={resetForm} className="btn-ghost hidden !py-2.5 lg:inline-flex">Reset</button>
              )}
            </div>
          </form>

          {/* ================= KELAS DITEMUKAN (mobile + desktop) ================= */}
          {kelasDitemukan && (
            <div className="lg:border-t lg:border-line lg:pt-5">
              <p className="mb-2.5 hidden text-xs font-semibold text-muted lg:block">Kelas ditemukan</p>
              <div className="relative flex flex-col gap-3.5 overflow-hidden rounded-2xl bg-gradient-to-br from-primary to-royal p-4 text-white shadow-card lg:flex-row lg:items-center lg:justify-between lg:gap-4 lg:p-5">
                <Deco className="-right-[55px] -top-[50px] size-[150px]" />
                <div className="relative">
                  <p className="text-[11px] font-semibold tracking-wide text-pale">{kelasDitemukan.kode_mk} · {kelasDitemukan.sks} SKS</p>
                  <h3 className="mt-1 text-lg font-bold">{kelasDitemukan.nama_mk} · Kelas {kelasDitemukan.nama_kelas}</h3>
                  <p className="mt-1 text-xs text-mist">
                    {kelasDitemukan.nama_dosen} · {kelasDitemukan.jumlah_peserta} peserta
                    {kelasDitemukan.hari ? ` · ${HARI_LABEL[kelasDitemukan.hari] || kelasDitemukan.hari} ${kelasDitemukan.jam_mulai}` : ''}
                  </p>
                </div>
                <div className="relative shrink-0">
                  {kelasDitemukan.sudah_terdaftar ? (
                    <Link to="/kelas-saya" className="btn-white w-full !py-3 lg:w-auto lg:!py-2.5">Lihat di Kelas Saya</Link>
                  ) : !kelasDitemukan.is_pendaftaran_buka ? (
                    <button type="button" disabled className="btn-white w-full !py-3 opacity-70 lg:w-auto lg:!py-2.5">Pendaftaran Ditutup</button>
                  ) : (
                    <button type="button" disabled={joining} onClick={gabungKelas} className="btn-white w-full !py-3 font-bold lg:w-auto lg:!py-2.5">
                      {joining ? 'Memproses...' : 'Gabung kelas ini'}
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Pesan status (mobile): satu baris berwarna seperti Figma */}
          {infoStatus && statusMessage && (
            <div className={`flex items-center gap-2.5 rounded-xl p-3.5 text-[13px] font-medium lg:hidden ${infoStatus.bg} ${infoStatus.titleCls}`} role={activeStatus === 'JOINED' ? 'status' : 'alert'}>
              <Icon name={infoStatus.icon} size={16} />
              <span>{statusMessage}</span>
            </div>
          )}
        </div>

        {/* ================= PANEL KANAN: KEMUNGKINAN HASIL (Desktop) ================= */}
        <div className="hidden rounded-2xl border border-line bg-white p-6 shadow-card lg:block">
          <h2 className="text-base font-bold text-ink">Kemungkinan hasil</h2>
          <div className="mt-4 space-y-3">
            {HASIL_CARDS.map((item) => {
              const isCurrent = activeStatus === item.key;
              const isDimmed = activeStatus && !isCurrent;
              return (
                <div key={item.key} className={`flex items-start gap-3 rounded-xl border p-3.5 transition-all ${item.bg} ${isCurrent ? 'ring-2 ring-primary ring-offset-1' : isDimmed ? 'opacity-45' : 'opacity-95'}`}>
                  <span className={`mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full ${item.iconBg}`}>
                    <Icon name={item.icon} size={13} />
                  </span>
                  <div className="min-w-0">
                    <p className={`text-xs font-bold ${item.titleCls}`}>{item.title}</p>
                    <p className="mt-0.5 text-xs leading-relaxed text-ink/80">{isCurrent && statusMessage ? statusMessage : item.defaultDesc}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}