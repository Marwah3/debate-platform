'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, ArrowRight, BookOpen, RotateCcw, Sparkles, Trophy } from 'lucide-react';
import AppNav from '@/components/muna/AppNav';
import { Alert, Button, ButtonLink, ErrorScreen, LoadingScreen, P, Tag } from '@/components/muna/ui';

type Soal = { id_quiz: number; pertanyaan: string };
type HasilKuis = {
  score: number;
  is_lulus: boolean;
  xp_diperoleh: number;
  is_repeat: boolean;
  results: { kuisId: number; isCorrect: boolean; correctAnswer: string }[];
};
type ModulRingkas = { id_modul: number; urutan: number; judul: string };

const PASS_SCORE = 70;

export default function LembarKuisPage({ params }: { params: Promise<{ id_modul: string }> }) {
  const { id_modul: idModulUrl } = React.use(params);

  const [questions, setQuestions] = useState<Soal[]>([]);
  const [modulInfo, setModulInfo] = useState<ModulRingkas | null>(null);
  const [nextModul, setNextModul] = useState<ModulRingkas | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [submitError, setSubmitError] = useState('');
  const [jawaban, setJawaban] = useState<Record<number, string>>({});
  const [hasil, setHasil] = useState<HasilKuis | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!idModulUrl) return;
    const fetchKuisData = async () => {
      try {
        const session = await (await fetch('/api/auth/session', { cache: 'no-store' })).json();
        if (!session.authenticated) {
          window.location.href = '/login';
          return;
        }

        setLoading(true);
        setErrorMsg('');
        const res = await fetch(`/api/kuis/${idModulUrl}`, { cache: 'no-store' });
        if (res.status === 403) {
          // Kuis bab ini masih terkunci untuk user ini, kembalikan ke dasbor
          window.location.replace('/dashboard');
          return;
        }
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Gagal memuat bank soal kuis.');
        if (!data.data || data.data.length === 0) throw new Error('Bank soal untuk bab ini masih kosong.');
        setQuestions(data.data);

        // Info bab ini & bab berikutnya (untuk judul dan tombol lanjut)
        const modulRes = await fetch('/api/modul', { cache: 'no-store' });
        const modulData = await modulRes.json();
        if (modulRes.ok && Array.isArray(modulData.data)) {
          const sorted: ModulRingkas[] = [...modulData.data].sort((a, b) => a.urutan - b.urutan);
          const current = sorted.find((m) => m.id_modul === Number(idModulUrl)) ?? null;
          setModulInfo(current);
          if (current) setNextModul(sorted.find((m) => m.urutan > current.urutan) ?? null);
        }
      } catch (err: unknown) {
        setErrorMsg(err instanceof Error ? err.message : 'Terjadi kesalahan koneksi database.');
      } finally {
        setLoading(false);
      }
    };
    fetchKuisData();
  }, [idModulUrl]);

  const answeredCount = Object.keys(jawaban).length;
  const allAnswered = answeredCount === questions.length;

  const kirimJawaban = async () => {
    if (isSubmitting || !allAnswered) return;
    try {
      setIsSubmitting(true);
      setSubmitError('');
      const response = await fetch(`/api/kuis/${idModulUrl}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          jawaban: questions.map((q) => ({ kuisId: q.id_quiz, jawabanUser: jawaban[q.id_quiz] })),
        }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Gagal mengirim jawaban kuis.');
      setHasil(result);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Gagal mengirim jawaban kuis.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const ulangi = () => {
    setJawaban({});
    setHasil(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  if (loading) return <LoadingScreen text="Menyiapkan lembar soal..." />;
  if (errorMsg || questions.length === 0) return <ErrorScreen message={errorMsg || 'Belum ada soal kuis untuk bab ini.'} />;

  const babLabel = `Bab ${String(modulInfo?.urutan ?? idModulUrl).padStart(2, '0')}`;
  const correctMap = new Map(hasil?.results.map((r) => [r.kuisId, r]) ?? []);
  const benar = hasil?.results.filter((r) => r.isCorrect).length ?? 0;

  return (
    <div className="min-h-screen bg-cream text-ink">
      <AppNav />
      <main className="mx-auto max-w-3xl px-5 py-10 md:px-8">
        <Link href={`/modul/${idModulUrl}`} className="flex w-fit items-center gap-2 text-sm font-extrabold text-muted hover:text-primary">
          <ArrowLeft size={15} /> Kembali ke materi {babLabel}
        </Link>

        {/* ── HASIL ── */}
        {hasil && (
          <section className={`mt-7 rounded-[30px] px-6 py-10 text-center ${hasil.is_lulus ? 'bg-ice' : 'bg-error-bg'}`}>
            <div className={`mx-auto flex h-24 w-24 items-center justify-center rounded-full ${hasil.is_lulus ? 'bg-yellow shadow-button-yellow' : 'bg-white shadow-error'}`}>
              {hasil.is_lulus ? <Trophy size={42} className="text-navy" /> : <BookOpen size={40} className="text-error-text" />}
            </div>
            <div className="mt-6">
              <Tag color={hasil.is_lulus ? P.green : P.orange}>{hasil.is_lulus ? `${babLabel} lulus` : 'Belum lulus'}</Tag>
            </div>
            <h1 className="mt-4 text-4xl font-extrabold tracking-[-0.05em] text-navy md:text-5xl">
              {hasil.is_lulus ? 'Kerja bagus!' : 'Sedikit lagi!'}
            </h1>
            <p className="mx-auto mt-3 max-w-md font-medium leading-7 text-muted">
              {hasil.is_lulus
                ? nextModul
                  ? `${nextModul.judul.replace(/^BAB\s*\d+\s*:\s*/i, '')} sekarang terbuka untukmu.`
                  : 'Kamu sudah menuntaskan seluruh silabus debat.'
                : `Skor minimal kelulusan adalah ${PASS_SCORE}. Baca ulang materinya, lalu coba lagi.`}
            </p>
            <div className="mt-8 grid gap-3 sm:grid-cols-3">
              {[
                [`${benar} / ${questions.length}`, 'Jawaban benar', P.green],
                [`${hasil.score}`, 'Skor kuis', P.primary],
                [`+${hasil.xp_diperoleh} XP`, hasil.is_repeat ? 'XP hanya untuk lulus pertama' : 'Poin didapat', P.orange],
              ].map(([value, label, color]) => (
                <div key={label} className="rounded-[20px] bg-white p-5">
                  <strong className="text-2xl" style={{ color }}>{value}</strong>
                  <p className="mt-1 text-xs font-extrabold text-muted">{label}</p>
                </div>
              ))}
            </div>
            <div className="mt-8 flex flex-wrap justify-center gap-3">
              {hasil.is_lulus ? (
                <>
                  {nextModul ? (
                    <ButtonLink href={`/modul/${nextModul.id_modul}`}>
                      Lanjut ke bab berikutnya <ArrowRight size={16} />
                    </ButtonLink>
                  ) : (
                    <ButtonLink href="/praktik">
                      Latihan di lab AI <Sparkles size={16} />
                    </ButtonLink>
                  )}
                  <ButtonLink href="/dashboard" variant="secondary">Kembali ke dasbor</ButtonLink>
                </>
              ) : (
                <>
                  <ButtonLink href={`/modul/${idModulUrl}`}>
                    <BookOpen size={16} /> Baca ulang materi
                  </ButtonLink>
                  <Button variant="secondary" onClick={ulangi}>
                    <RotateCcw size={16} /> Ulangi kuis
                  </Button>
                </>
              )}
            </div>
            <p className="mt-6 text-xs font-bold text-muted">Lihat pembahasan jawabanmu di bawah.</p>
          </section>
        )}

        {/* ── SOAL ── */}
        {!hasil && (
          <div className="mt-7">
            <Tag color={P.pink}>Kuis {babLabel}</Tag>
            <h1 className="mt-4 text-4xl font-extrabold tracking-[-0.04em] text-navy">Cek pemahamanmu.</h1>
            <p className="mt-2 font-medium text-muted">
              {modulInfo?.judul ? `${modulInfo.judul}. ` : ''}Pilih jawaban yang paling tepat. Lulus dengan skor minimal {PASS_SCORE}.
            </p>
          </div>
        )}

        <div className="mt-8 space-y-5">
          {questions.map((soal, qi) => {
            const [teks, ...opsi] = soal.pertanyaan.split('|');
            const koreksi = correctMap.get(soal.id_quiz);
            return (
              <section key={soal.id_quiz} className="rounded-[22px] border border-card-border bg-white p-6">
                <div className="flex gap-3">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-extrabold text-white">{qi + 1}</span>
                  <h2 className="pt-1 text-lg font-extrabold leading-6 text-navy">{teks}</h2>
                </div>
                <div className="mt-5 grid gap-2">
                  {opsi.map((opsiTeks) => {
                    const huruf = opsiTeks.trim().charAt(0);
                    const selected = jawaban[soal.id_quiz] === huruf;
                    let cls = selected
                      ? 'border-primary bg-primary/10 text-navy ring-2 ring-primary/15'
                      : 'border-card-border text-muted-dark hover:border-cobalt';
                    if (koreksi) {
                      if (koreksi.correctAnswer === huruf) cls = 'border-green bg-success-bg text-success-strong';
                      else if (selected) cls = 'border-pink bg-error-bg text-error-text';
                      else cls = 'border-card-border text-gray-light';
                    }
                    return (
                      <button
                        key={opsiTeks}
                        type="button"
                        disabled={!!hasil}
                        aria-pressed={selected}
                        onClick={() => setJawaban({ ...jawaban, [soal.id_quiz]: huruf })}
                        className={`rounded-[14px] border px-4 py-3 text-left text-sm font-bold transition disabled:cursor-default ${cls}`}
                      >
                        {opsiTeks.trim()}
                      </button>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>

        {!hasil && (
          <>
            {submitError && <div className="mt-6"><Alert>{submitError}</Alert></div>}
            <Button className="mt-7 w-full" onClick={kirimJawaban} disabled={!allAnswered || isSubmitting}>
              {isSubmitting ? 'Memeriksa jawaban...' : 'Kirim jawaban'} {!isSubmitting && <ArrowRight size={16} />}
            </Button>
            {!allAnswered && (
              <p className="mt-3 text-center text-xs font-bold text-gray-light">
                Terjawab {answeredCount} dari {questions.length} soal. Jawab semua soal untuk mengirim.
              </p>
            )}
          </>
        )}
      </main>
    </div>
  );
}
