import { Lockup } from './Logo.jsx';
import { Deco } from './ui.jsx';

export default function AuthShell({ children, variant = 'login', mobileTitle, pendingView = false }) {
  const login = variant === 'login';
  return (
    <div className="flex min-h-screen flex-col lg:flex-row">
      <aside aria-hidden="true" className={`relative hidden shrink-0 flex-col justify-center gap-[18px] overflow-hidden lg:flex ${login ? 'w-[53%] p-20' : 'w-[42%] p-[70px]'}`}
        style={{ backgroundImage: `linear-gradient(${login ? 130 : 124}deg, #2563eb 14%, #0b1f5c 86%)` }}>
        <Deco className="-right-[130px] -top-[140px] size-[440px]" />
        <Deco className="-bottom-[120px] -left-[120px] size-[380px]" />
        <Deco className="-right-5 bottom-[120px] size-[210px]" />
        {login && <Deco className="left-[300px] top-[300px] size-[90px]" />}
        <div className="relative flex flex-col gap-[18px]">
          <Lockup size={login ? 72 : 64} gap={login ? 'gap-4' : 'gap-3.5'} textClass={login ? 'text-[48px] text-white' : 'text-[42px] text-white'} />
          <p className="text-[17px] font-medium text-pale">Presensi kampus, tanpa ribet.</p>
          {login ? (
            <>
              <p className="mt-9 max-w-[600px] text-[46px] font-bold leading-[1.15] text-white">Sistem Presensi Perkuliahan</p>
              <p className="max-w-[540px] text-lg text-mist">Aplikasi pencatatan dan rekapitulasi kehadiran mahasiswa.</p>
              <div className="mt-3 flex flex-wrap gap-2.5">
                {['Gabung kelas pakai kode', 'Presensi sesuai waktu', 'Rekap otomatis'].map((t) => (
                  <span key={t} className="rounded-full bg-white/[0.14] px-3.5 py-2 text-[13px] font-medium text-white">{t}</span>
                ))}
              </div>
            </>
          ) : (
            <p className="mt-7 max-w-[460px] text-[34px] font-bold leading-[1.2] text-white">Gabung dan catat kehadiran kuliahmu dengan mudah.</p>
          )}
        </div>
      </aside>
      {/* Hero mobile (Figma M1 / M10 / M11): gradient di atas, lembar putih melengkung di bawah */}
      <header aria-hidden="true" className={`relative overflow-hidden bg-[linear-gradient(160deg,#2563eb_14%,#1e40af_86%)] px-7 pb-[60px] lg:hidden ${login && !pendingView ? 'pt-[141px]' : mobileTitle ? 'pt-[100px] !pb-14' : 'pt-[132px] !pb-14'}`}>
        <Deco className="-right-[60px] -top-[70px] size-[250px]" />
        <Deco className="-left-[60px] top-[150px] size-[160px]" />
        <div className="relative">
          <Lockup size={login && !pendingView ? 52 : 44} gap="gap-3" textClass={login && !pendingView ? 'text-[34px] text-white' : 'text-[28px] text-white'} />
          {login && !pendingView && (
            <>
              <p className="mt-2 text-sm text-pale">Presensi kampus, tanpa ribet.</p>
              <p className="mt-[27px] max-w-[260px] text-2xl font-bold leading-[27px] text-white">Sistem Presensi Perkuliahan</p>
            </>
          )}
          {mobileTitle && !pendingView && <p className="mt-2 text-xl font-bold leading-6 text-white">{mobileTitle}</p>}
        </div>
      </header>
      <main className={`relative -mt-8 flex flex-1 justify-center rounded-t-[32px] bg-white px-6 pb-8 pt-7 lg:mt-0 lg:items-center lg:rounded-none lg:bg-[linear-gradient(130deg,#ffffff_14%,#dbe8ff_86%)] lg:p-[50px] ${pendingView ? 'items-center' : 'items-start'}`}>
        <div className="w-full max-w-[440px]">
          {children}
        </div>
      </main>
    </div>
  );
}