import { Link } from 'react-router-dom';
import Icon from '../components/Icon.jsx';

function Box({ code, icon, title, text }) {
  return (
    <div className="mx-auto flex max-w-md flex-col items-center text-center max-lg:min-h-[calc(100svh-152px)] max-lg:justify-center lg:py-16">
      <span className="flex size-[110px] items-center justify-center rounded-full bg-gradient-to-b from-soft to-[#dbe7ff] text-primary lg:size-[84px]"><Icon name={icon} size={44} /></span>
      <p className="mt-3 text-5xl font-bold leading-none text-primary lg:mt-4 lg:text-[72px]">{code}</p>
      <h1 className="mt-5 text-lg font-bold lg:text-2xl">{title}</h1>
      <p className="mt-2 max-w-[300px] text-[13px] leading-[18px] text-muted lg:max-w-none lg:text-sm">{text}</p>
      <Link to="/" className="btn-primary mt-6 w-full !py-3 lg:w-auto">Kembali ke beranda</Link>
    </div>
  );
}
export const Forbidden = () => <Box code="403" icon="lock" title="Kamu tidak punya akses" text="Halaman ini hanya untuk role lain. Kembali ke beranda kamu." />;
export const NotFound = () => <Box code="404" icon="search" title="Halaman tidak ditemukan" text="Alamat yang kamu buka tidak ada atau sudah dipindahkan." />;