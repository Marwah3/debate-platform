import Link from 'next/link';
import type { ReactNode } from 'react';
import { ArrowLeft } from 'lucide-react';
import { BrandWord, P, Tag } from '@/components/muna/ui';

const PHOTO = {
  login: 'https://images.unsplash.com/photo-1660796046943-ae52067e019f?fit=max&fm=jpg&q=80&w=1400',
  register: 'https://images.unsplash.com/photo-1569617084133-26942bb441f2?fit=max&fm=jpg&q=80&w=1400',
};

// Kerangka halaman masuk & daftar: panel foto di kiri, formulir di kanan
export default function AuthShell({
  mode,
  children,
}: {
  mode: 'login' | 'register';
  children: ReactNode;
}) {
  const register = mode === 'register';
  return (
    <div className="grid min-h-screen bg-cream lg:grid-cols-[1.05fr_.95fr]">
      <div className="relative hidden min-h-screen overflow-hidden bg-primary lg:block">
        <img
          src={register ? PHOTO.register : PHOTO.login}
          alt=""
          className="absolute inset-0 h-full w-full object-cover opacity-50 mix-blend-luminosity"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-navy via-primary/55 to-transparent" />
        <div className="absolute left-12 top-10 rounded-full bg-white/90 px-4 py-2">
          <BrandWord />
        </div>
        <div className="absolute bottom-14 left-12 right-12 text-white">
          <div className="mb-5 h-2 w-16 rounded-full bg-yellow" />
          <p className="max-w-xl text-4xl font-extrabold leading-tight tracking-[-0.035em]">
            {register
              ? 'Setiap suara hebat dimulai dari keberanian untuk mencoba.'
              : 'Selamat datang kembali di ruang tumbuh para pemikir.'}
          </p>
          <p className="mt-4 text-sm font-bold text-white/75">MUNA Debate · UKM Debat UNIDA Gontor</p>
        </div>
      </div>

      <div className="flex items-center justify-center px-5 py-12">
        <div className="w-full max-w-md">
          <Link href="/" className="mb-10 flex w-fit items-center gap-2 text-sm font-extrabold text-muted hover:text-primary">
            <ArrowLeft size={16} /> Kembali ke beranda
          </Link>
          <Tag color={register ? P.pink : P.orange}>{register ? 'Akun baru' : 'Welcome back'}</Tag>
          <h1 className="mt-4 text-4xl font-extrabold tracking-[-0.04em] text-navy">
            {register ? 'Mulai perjalananmu.' : 'Siap latihan lagi?'}
          </h1>
          <p className="mt-2 text-sm font-medium text-muted">
            {register ? 'Daftar dan buka materi debat pertamamu.' : 'Masuk untuk melanjutkan progres belajarmu.'}
          </p>
          {children}
        </div>
      </div>
    </div>
  );
}
