// app/(user)/modul/[id]/page.tsx
'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, ArrowRight, BookOpen, Check, ClipboardCheck } from 'lucide-react';
import AppNav from '@/components/muna/AppNav';
import { ACCENTS, Button, ButtonLink, ErrorScreen, LoadingScreen, Tag } from '@/components/muna/ui';

type Modul = {
  id_modul: number;
  judul: string;
  urutan: number | null;
  konten_materi: string;
  is_completed?: boolean;
};

// Pisahkan konten materi menjadi pengantar + sub-bab
function splitSubBab(materi: string) {
  return materi.includes('---SUBBAB---')
    ? materi.split('---SUBBAB---').map((p) => p.trim()).filter(Boolean)
    : materi.split(/\n(?=[1-4]\.\s)/).map((p) => p.trim()).filter(Boolean);
}

// Baris pertama sub-bab dipakai sebagai judul bila pendek
function splitTitle(text: string) {
  const [first, ...rest] = text.split('\n');
  if (rest.length > 0 && first.trim().length <= 90) return { title: first.trim(), body: rest.join('\n').trim() };
  return { title: '', body: text };
}

export default function DetailModulPage({ params }: { params: Promise<{ id: string }> }) {
  const { id: targetId } = React.use(params);

  const [modul, setModul] = useState<Modul | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [step, setStep] = useState(0);
  const [parts, setParts] = useState<string[]>([]);

  useEffect(() => {
    if (!targetId) return;
    const fetchDetailModul = async () => {
      try {
        setLoading(true);
        setErrorMsg('');
        const session = await (await fetch('/api/auth/session', { cache: 'no-store' })).json();
        if (!session.authenticated) {
          window.location.href = '/login';
          return;
        }

        const res = await fetch(`/api/modul/${targetId}`, { cache: 'no-store' });
        if (res.status === 403) {
          // Bab masih terkunci untuk user ini, kembalikan ke dasbor
          window.location.replace('/dashboard');
          return;
        }
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Gagal memuat materi modul.');

        setModul(data.data);
        setParts(splitSubBab(data.data.konten_materi || ''));
        setStep(0);
      } catch (err: unknown) {
        setErrorMsg(err instanceof Error ? err.message : 'Gagal memuat materi modul.');
      } finally {
        setLoading(false);
      }
    };
    fetchDetailModul();
  }, [targetId]);

  if (loading) return <LoadingScreen text="Menyiapkan materi pembelajaran..." />;
  if (errorMsg || !modul || parts.length === 0) return <ErrorScreen message={errorMsg || 'Materi tidak ditemukan.'} />;

  const urutan = modul.urutan ?? modul.id_modul;
  const babLabel = `Bab ${String(urutan).padStart(2, '0')}`;
  const subCount = parts.length - 1;
  const isLast = step === parts.length - 1;
  const goTo = (next: number) => {
    setStep(next);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const quizCta = (
    <section className="mt-6 flex flex-col items-start justify-between gap-4 rounded-[22px] bg-quiz-cream p-6 sm:flex-row sm:items-center">
      <div>
        <h3 className="text-xl font-extrabold text-navy">Selesai membaca bab ini! 🎉</h3>
        <p className="mt-1 text-sm font-bold text-muted">
          {modul.is_completed
            ? 'Kamu sudah lulus kuis bab ini. Ulangi kapan saja untuk menguji pemahaman.'
            : 'Kerjakan kuis dengan skor minimal 70 untuk membuka bab berikutnya dan mendapat 50 XP.'}
        </p>
      </div>
      <ButtonLink href={`/kuis/${modul.id_modul}`} className="w-full shrink-0 sm:w-auto">
        <ClipboardCheck size={16} /> Kerjakan kuis
      </ButtonLink>
    </section>
  );

  // ── Halaman pengantar bab ──
  if (step === 0) {
    const intro = parts[0];
    return (
      <div className="min-h-screen bg-sand text-ink">
        <AppNav />
        <main className="mx-auto max-w-4xl px-5 py-10 md:px-8">
          <Link href="/dashboard" className="flex w-fit items-center gap-2 text-sm font-extrabold text-muted hover:text-primary">
            <ArrowLeft size={15} /> Kembali ke silabus
          </Link>
          <section className="relative mt-7 overflow-hidden rounded-[30px] bg-primary p-8 text-white md:p-12">
            <div className="absolute -right-16 -top-20 h-64 w-64 rounded-full bg-yellow" />
            <div className="absolute bottom-6 right-16 h-24 w-24 rounded-full border-[18px] border-pink opacity-80 max-sm:hidden" />
            <div className="relative max-w-2xl">
              <span className="inline-flex rounded-full bg-white/25 px-3 py-1 text-[11px] font-extrabold uppercase tracking-[0.09em]">
                {babLabel}{modul.is_completed ? ' · Lulus' : ''}
              </span>
              <h1 className="mt-5 text-4xl font-extrabold leading-[1.05] tracking-[-0.04em] md:text-5xl">{modul.judul}</h1>
            </div>
          </section>

          <section className={`mt-6 grid gap-5 ${subCount > 0 ? 'md:grid-cols-[1fr_280px]' : ''}`}>
            <article className="rounded-[22px] border border-card-border bg-white p-7">
              <h2 className="text-2xl font-extrabold text-navy">Pengantar bab</h2>
              <p className="mt-4 whitespace-pre-line text-[16px] font-medium leading-8 text-muted-dark">{intro}</p>
            </article>
            {subCount > 0 && (
              <aside className="h-fit rounded-[22px] bg-quiz-cream p-6">
                <BookOpen className="text-navy" />
                <h3 className="mt-4 text-xl font-extrabold text-navy">{subCount} sub-bab</h3>
                <div className="mt-4 space-y-2">
                  {parts.slice(1).map((part, i) => (
                    <p key={i} className="flex gap-2 text-xs font-bold leading-5 text-muted-dark">
                      <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-white text-[10px] text-primary">{i + 1}</span>
                      <span className="line-clamp-2">{splitTitle(part).title || `Sub-bab ${i + 1}`}</span>
                    </p>
                  ))}
                </div>
                <Button className="mt-6 w-full" onClick={() => goTo(1)}>
                  Mulai belajar <ArrowRight size={16} />
                </Button>
              </aside>
            )}
          </section>
          {subCount === 0 && quizCta}
        </main>
      </div>
    );
  }

  // ── Halaman sub-bab ──
  const { title, body } = splitTitle(parts[step]);
  return (
    <div className="min-h-screen bg-sand text-ink">
      <AppNav />
      <div className="h-1.5 bg-line">
        <div className="h-full bg-primary transition-all" style={{ width: `${(step / subCount) * 100}%` }} />
      </div>
      <main className="mx-auto max-w-3xl px-5 py-10 md:px-8">
        <div className="flex items-center justify-between gap-3">
          <button type="button" onClick={() => goTo(0)} className="flex items-center gap-2 text-sm font-extrabold text-muted hover:text-primary">
            <ArrowLeft size={15} /> {babLabel}
          </button>
          <span className="text-xs font-extrabold text-muted">Sub-bab {step} / {subCount}</span>
        </div>
        <article className="mt-8 rounded-[28px] border border-card-border bg-white p-7 md:p-12">
          <Tag color={ACCENTS[(step - 1) % ACCENTS.length]}>{modul.judul.replace(/^BAB\s*\d+\s*:\s*/i, '')}</Tag>
          {title && <h1 className="mt-4 text-3xl font-extrabold tracking-[-0.04em] text-navy md:text-4xl">{title}</h1>}
          <p className="mt-6 whitespace-pre-line text-[17px] font-medium leading-8 text-muted-dark">{body}</p>
        </article>
        <div className="mt-6 flex justify-between gap-3">
          <Button variant="secondary" onClick={() => goTo(step - 1)}>
            <ArrowLeft size={16} /> Sebelumnya
          </Button>
          {!isLast && (
            <Button onClick={() => goTo(step + 1)}>
              Lanjut <ArrowRight size={16} />
            </Button>
          )}
          {isLast && modul.is_completed && (
            <span className="flex items-center gap-2 text-sm font-extrabold text-green"><Check size={16} /> Bab sudah lulus</span>
          )}
        </div>
        {isLast && quizCta}
      </main>
    </div>
  );
}
