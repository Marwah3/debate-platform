'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowRight, BookOpen, Check, Lock, NotebookPen, Sparkles, Trophy, Zap } from 'lucide-react';
import AppNav from '@/components/muna/AppNav';
import { ACCENTS, ButtonLink, P, Tag } from '@/components/muna/ui';
import { getLevelProgress, LOMBA_LEVEL, MAX_LEVEL, SPARRING_LEVEL } from '@/lib/level';

type UserData = {
  nama?: string;
  total_xp?: number | null;
};

type Modul = {
  id_modul: number;
  judul: string;
  urutan: number;
  is_completed: boolean;
  is_unlocked: boolean;
};

const LAB_PHOTO = 'https://images.unsplash.com/photo-1660796046943-ae52067e019f?fit=max&fm=jpg&q=80&w=1080';

export default function DashboardPage() {
  const router = useRouter();
  const [userData, setUserData] = useState<UserData | null>(null);
  const [modules, setModules] = useState<Modul[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    const fetchDataDasbor = async () => {
      try {
        setLoading(true);
        const session = await (await fetch('/api/auth/session', { cache: 'no-store' })).json();
        if (!session.authenticated) {
          router.replace('/login');
          return;
        }

        const resUserData = await (await fetch('/api/user', { cache: 'no-store' })).json();
        if (resUserData.success) setUserData(resUserData.data);

        const resModulData = await (await fetch('/api/modul', { cache: 'no-store' })).json();
        if (!resModulData.success) throw new Error(resModulData.error || 'Gagal mengambil data modul.');
        setModules([...resModulData.data].sort((a: Modul, b: Modul) => a.urutan - b.urutan));
      } catch (err: unknown) {
        console.error('Gagal memuat data dasbor:', err);
        setErrorMsg(err instanceof Error ? err.message : 'Terjadi kesalahan jaringan.');
      } finally {
        setLoading(false);
      }
    };
    fetchDataDasbor();
  }, [router]);

  const userXp = userData?.total_xp || 0;
  const levelInfo = getLevelProgress(userXp);
  const completedCount = modules.filter((m) => m.is_completed).length;
  // Bab yang disarankan: bab terbuka pertama yang kuisnya belum lulus
  const nextModul = useMemo(
    () => modules.find((m) => m.is_unlocked && !m.is_completed) ?? modules.find((m) => m.is_unlocked),
    [modules]
  );
  const today = new Date().toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long' });

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-sand">
        <p className="animate-pulse text-lg font-extrabold text-navy">Memuat dasbor...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-sand text-ink">
      <AppNav showHome={false} />
      <main className="mx-auto max-w-6xl px-5 py-8 md:px-8">
        {/* ── SAPAAN ── */}
        <section className="relative overflow-hidden rounded-[28px] bg-primary p-7 text-white md:p-10">
          <div className="absolute -right-10 -top-24 h-72 w-72 rounded-full bg-yellow" />
          <div className="absolute right-24 top-12 h-36 w-36 rounded-full border-[24px] border-pink opacity-80 max-sm:hidden" />
          <div className="relative max-w-xl">
            <span className="inline-flex rounded-full bg-white/25 px-3 py-1 text-[11px] font-extrabold uppercase tracking-[0.09em]">{today}</span>
            <h1 className="mt-5 text-4xl font-extrabold tracking-[-0.04em] md:text-5xl">Ahlan, {userData?.nama || 'Debater'}! 👋</h1>
            <p className="mt-3 font-medium text-white/85">Siap mengasah argumen AREL kamu hari ini?</p>
            {nextModul && (
              <ButtonLink href={`/modul/${nextModul.id_modul}`} variant="yellow" className="mt-6">
                {completedCount === 0 ? 'Mulai belajar' : 'Lanjutkan belajar'} <ArrowRight size={16} />
              </ButtonLink>
            )}
          </div>
        </section>

        {/* ── STATUS GAMIFIKASI ── */}
        <section className="mt-5 grid gap-4 sm:grid-cols-3">
          {[
            { icon: <Trophy size={21} />, value: `Level ${levelInfo.level}`, label: levelInfo.badge, color: P.pink },
            { icon: <Zap size={21} />, value: `${userXp} XP`, label: 'Total pengalaman', color: P.orange },
            { icon: <BookOpen size={21} />, value: `${completedCount} / ${modules.length}`, label: 'Bab selesai', color: P.green },
          ].map(({ icon, value, label, color }) => (
            <div key={value} className="flex items-center gap-4 rounded-[20px] border border-card-border bg-white p-5">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[15px] text-white" style={{ backgroundColor: color }}>
                {icon}
              </span>
              <div className="min-w-0">
                <strong className="text-xl text-navy">{value}</strong>
                <p className="truncate text-xs font-bold text-muted">{label}</p>
              </div>
            </div>
          ))}
        </section>

        {/* ── PROGRES LEVEL ── */}
        <section className="mt-4 rounded-[20px] border border-card-border bg-white p-5">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <p className="text-sm font-extrabold text-navy">
              {levelInfo.isMax
                ? `Selamat! Kamu sudah mencapai Level ${MAX_LEVEL}.`
                : `${levelInfo.nextTarget - userXp} XP lagi menuju Level ${levelInfo.level + 1}`}
            </p>
            <span className="text-xs font-extrabold text-muted">
              {userXp} / {levelInfo.nextTarget} XP · {levelInfo.percent}%
            </span>
          </div>
          <div className="mt-3 h-3 overflow-hidden rounded-full bg-neutral-soft">
            <div className="h-full rounded-full bg-primary transition-all duration-500" style={{ width: `${levelInfo.percent}%` }} />
          </div>
          <p className="mt-3 text-xs font-medium text-muted">
            XP didapat dari kelulusan kuis dan evaluasi argumen. Level {SPARRING_LEVEL} membuka <b>sparring offline</b>, Level {LOMBA_LEVEL} kualifikasi <b>lomba offline</b>.
          </p>
        </section>

        {/* ── SILABUS ── */}
        <div className="mt-10 flex items-end justify-between">
          <div>
            <Tag>Learning path</Tag>
            <h2 className="mt-2 text-3xl font-extrabold tracking-[-0.04em] text-navy">Silabus debat.</h2>
          </div>
          <span className="text-xs font-extrabold text-muted">{completedCount} dari {modules.length} bab</span>
        </div>

        {errorMsg && (
          <p role="alert" className="mt-5 rounded-[16px] border border-error-border bg-error-bg px-4 py-3 text-sm font-bold text-error-text">
            {errorMsg}
          </p>
        )}

        <section className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {modules.map((modul, i) => {
            const open = modul.is_unlocked;
            const color = ACCENTS[i % ACCENTS.length];
            const card = (
              <article
                className={`relative flex h-full min-h-[220px] flex-col rounded-[22px] border p-5 transition ${
                  open ? 'border-primary bg-white shadow-card-active hover:-translate-y-1' : 'border-card-border bg-neutral-soft'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span
                    className="flex h-10 w-10 items-center justify-center rounded-[13px] text-sm font-extrabold text-white"
                    style={{ backgroundColor: open ? color : P.grayIcon }}
                  >
                    {String(modul.urutan).padStart(2, '0')}
                  </span>
                  {modul.is_completed ? (
                    <Tag color={P.green}><Check size={12} className="mr-1" /> Lulus</Tag>
                  ) : open ? (
                    <Tag color={P.orange}>Aktif</Tag>
                  ) : (
                    <Lock size={16} className="text-gray-icon" />
                  )}
                </div>
                <h3 className={`mt-5 line-clamp-3 text-lg font-extrabold leading-snug ${open ? 'text-navy' : 'text-disabled'}`}>
                  {modul.judul}
                </h3>
                <div className="mt-auto flex items-center justify-between pt-5">
                  <span className="text-[11px] font-bold text-subtle">
                    {open ? (modul.is_completed ? 'Bisa diulang kapan saja' : 'Siap dipelajari') : `Selesaikan Kuis Bab ${modul.urutan - 1}`}
                  </span>
                  {open && (
                    <span className="flex h-9 w-9 items-center justify-center rounded-full bg-primary text-white transition group-hover:scale-110">
                      <ArrowRight size={15} />
                    </span>
                  )}
                </div>
              </article>
            );
            return open ? (
              <Link key={modul.id_modul} href={`/modul/${modul.id_modul}`} className="group block" aria-label={`Buka ${modul.judul}`}>
                {card}
              </Link>
            ) : (
              <div key={modul.id_modul} aria-disabled="true" title="Modul terkunci">
                {card}
              </div>
            );
          })}
        </section>

        {/* ── LAB AI & CATATAN ── */}
        <section className="mt-8 grid overflow-hidden rounded-[26px] bg-navy text-white md:grid-cols-[1fr_.75fr]">
          <div className="p-8">
            <span className="inline-flex rounded-full bg-yellow/20 px-3 py-1 text-[11px] font-extrabold uppercase tracking-[0.09em] text-yellow">Laboratorium evaluator AI</span>
            <h2 className="mt-4 text-3xl font-extrabold">Punya argumen? Ayo kita bedah.</h2>
            <p className="mt-2 max-w-lg text-sm font-medium leading-6 text-white/70">
              Dapatkan skor dan umpan balik per komponen AREL berdasarkan pedoman debat UKM.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <ButtonLink href="/praktik" variant="yellow">
                Buka lab AI <Sparkles size={16} />
              </ButtonLink>
              <Link
                href="/dashboard/notes"
                className="inline-flex items-center gap-2 rounded-full border border-white/25 px-6 py-3 text-sm font-extrabold text-white transition hover:bg-white/10"
              >
                <NotebookPen size={16} /> Buku catatan
              </Link>
            </div>
          </div>
          <div className="relative min-h-56">
            <img src={LAB_PHOTO} alt="" className="absolute inset-0 h-full w-full object-cover opacity-70" />
            <div className="absolute inset-0 bg-gradient-to-r from-navy to-transparent" />
          </div>
        </section>
      </main>
    </div>
  );
}
