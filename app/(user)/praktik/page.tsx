'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { AlertTriangle, ArrowLeft, Lightbulb, Mic, Send, Shuffle, Sparkles, Square } from 'lucide-react';
import AppNav from '@/components/muna/AppNav';
import { Alert, Button, P, Tag } from '@/components/muna/ui';

type Bahasa = 'id' | 'en' | 'ar';
type Mosi = { teks: string; jenis: string; bahasa: string };
type Fallacy = { jenis: string; kutipan: string; penjelasan: string };
type EvalData = {
  skor_AREL?: number;
  is_layak?: boolean;
  assertion_score?: number;
  reasoning_score?: number;
  evidence_score?: number;
  linkback_score?: number;
  feedback_ai?: unknown;
  kesimpulan?: string;
  fallacy_terdeteksi?: Fallacy[];
  analisis_struktur?: string;
  analisis_substansi?: string;
  klaim_perlu_verifikasi?: string[];
};

// Warna per komponen AREL
const AREL = [
  { key: 'assertion_score', label: 'Assertion', short: 'A', min: 10, color: P.orange },
  { key: 'reasoning_score', label: 'Reasoning', short: 'R', min: 15, color: P.pink },
  { key: 'evidence_score', label: 'Evidence', short: 'E', min: 15, color: P.green },
  { key: 'linkback_score', label: 'Link-back', short: 'L', min: 10, color: P.cobalt },
] as const;

const LANGS: [Bahasa, string][] = [
  ['id', 'Indonesia'],
  ['en', 'English'],
  ['ar', 'العربية'],
];

// Ubah teks umpan balik (format markdown sederhana dari LLM) menjadi kartu per komponen
function FormattedFeedback({ text }: { text: unknown }) {
  const feedbackText = typeof text === 'string' ? text : JSON.stringify(text, null, 2) || '';
  if (!feedbackText) return null;
  const blocks = feedbackText.split(/\n\s*\n/).filter((b) => b.trim() !== '');

  const styleFor = (title: string) => {
    const lower = title.toLowerCase();
    if (lower.includes('assertion') || lower.includes('1.')) return { color: P.orange, fallback: '1. Assertion (A)' };
    if (lower.includes('reasoning') || lower.includes('2.')) return { color: P.pink, fallback: '2. Reasoning (R)' };
    if (lower.includes('evidence') || lower.includes('3.')) return { color: P.green, fallback: '3. Evidence (E)' };
    if (lower.includes('link-back') || lower.includes('4.')) return { color: P.cobalt, fallback: '4. Link-back (L)' };
    return { color: P.muted, fallback: 'Catatan evaluasi' };
  };

  return (
    <div className="grid gap-3 md:grid-cols-2">
      {blocks.map((block, idx) => {
        const lines = block.split('\n').filter((l) => l.trim() !== '');
        const headerLine = lines[0] || '';

        if (headerLine.toLowerCase().includes('saran umum')) {
          return (
            <div key={idx} className="rounded-[18px] bg-quiz-cream p-5 md:col-span-2">
              <p className="flex items-center gap-2 text-sm font-extrabold text-navy"><Lightbulb size={16} /> Saran umum evaluator</p>
              <p className="mt-2 text-sm font-medium leading-6 text-muted-dark">{block.replace(/saran umum:\s*/i, '').replace(/\*\*/g, '')}</p>
            </div>
          );
        }

        const style = styleFor(headerLine);
        let mainContent = headerLine.replace(/^(\d+\.\s*\*\*.*?\*\*|\*\*.*?\*\*)/, '').replace(/\*\*/g, '').trim();
        let recommendation = '';
        lines.slice(1).forEach((line) => {
          if (line.toLowerCase().includes('rekomendasi:')) {
            recommendation += line.replace(/^\*\s*/, '').replace(/Rekomendasi:\s*/i, '').replace(/\*\*/g, '') + ' ';
          } else {
            mainContent += ' ' + line.replace(/\*\*/g, '').trim();
          }
        });
        const titleMatch = headerLine.match(/^(\d+\.\s*\*\*.*?\*\*|\*\*.*?\*\*)/);
        const title = titleMatch ? titleMatch[0].replace(/\*\*/g, '') : style.fallback;

        return (
          <div key={idx} className="rounded-[18px] border border-card-border bg-white p-5" style={{ borderTop: `5px solid ${style.color}` }}>
            <span className="text-xs font-extrabold uppercase tracking-wider" style={{ color: style.color }}>{title}</span>
            {mainContent.trim() && <p className="mt-2 text-sm font-medium leading-6 text-muted-dark">{mainContent.trim().replace(/^[:\-–]\s*/, '')}</p>}
            {recommendation.trim() && (
              <div className="mt-3 rounded-[14px] bg-sand p-3">
                <p className="text-xs font-extrabold text-orange">Rekomendasi perbaikan</p>
                <p className="mt-1 text-xs font-medium leading-5 text-muted-dark">{recommendation.trim()}</p>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

export default function RuangPraktikPage() {
  const [teksArgumen, setTeksArgumen] = useState('');
  const [loading, setLoading] = useState(false);
  const [loadingMosi, setLoadingMosi] = useState(true);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [hasilEvaluasi, setHasilEvaluasi] = useState<any>(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [warningMsg, setWarningMsg] = useState('');
  const [allMotions, setAllMotions] = useState<Mosi[]>([]);
  const [mosiAktif, setMosiAktif] = useState<Mosi | null>(null);
  const [bahasaPilihan, setBahasaPilihan] = useState<Bahasa>('id');
  const [sisiDipilih, setSisiDipilih] = useState<'pro' | 'kontra'>('pro');
  const [isListening, setIsListening] = useState(false);

  // Acak mosi sesuai bahasa
  const handleAcakMosi = useCallback(
    (bahasaTarget: Bahasa = bahasaPilihan) => {
      if (allMotions.length === 0) return;
      const mosiSesuaiBahasa = allMotions.filter((m) => m.bahasa === bahasaTarget);
      if (mosiSesuaiBahasa.length === 0) {
        setMosiAktif({
          teks: bahasaTarget === 'ar' ? 'لا توجد مواضيع مسجلة لهذه اللغة.' : bahasaTarget === 'en' ? 'No motions registered for this language.' : 'Belum ada mosi terdaftar untuk bahasa ini.',
          jenis: 'Kosong',
          bahasa: bahasaTarget,
        });
        return;
      }
      const tersedia = mosiSesuaiBahasa.filter((m) => m.teks !== mosiAktif?.teks);
      const pilihan = tersedia.length > 0 ? tersedia : mosiSesuaiBahasa;
      setMosiAktif(pilihan[Math.floor(Math.random() * pilihan.length)]);
      setTeksArgumen('');
      setHasilEvaluasi(null);
      setErrorMsg('');
    },
    [allMotions, mosiAktif, bahasaPilihan]
  );

  const handleGantiBahasa = (lang: Bahasa) => {
    setBahasaPilihan(lang);
    handleAcakMosi(lang);
  };

  // Dikte suara (Web Speech API)
  const toggleSpeechRecognition = () => {
    if (!('webkitSpeechRecognition' in window) && !('SpeechRecognition' in window)) {
      setErrorMsg('Browser kamu tidak mendukung dikte suara. Gunakan Google Chrome.');
      return;
    }
    if (isListening) {
      setIsListening(false);
      return;
    }
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    const recognition = new SpeechRecognition();
    recognition.continuous = false;
    recognition.interimResults = false;
    recognition.lang = bahasaPilihan === 'id' ? 'id-ID' : bahasaPilihan === 'en' ? 'en-US' : 'ar-SA';
    recognition.onstart = () => setIsListening(true);
    recognition.onend = () => setIsListening(false);
    recognition.onerror = () => setIsListening(false);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    recognition.onresult = (event: any) => {
      const transcript = event.results[0][0].transcript;
      setTeksArgumen((prev) => (prev ? `${prev} ${transcript}` : transcript));
    };
    recognition.start();
  };

  useEffect(() => {
    const fetchMotionsFromDb = async () => {
      try {
        setLoadingMosi(true);
        const res = await fetch('/api/motions');
        const resData = await res.json();
        if (res.ok && resData.data && resData.data.length > 0) {
          setAllMotions(resData.data);
          const mosiAwal = resData.data.filter((m: Mosi) => m.bahasa === 'id');
          setMosiAktif(mosiAwal.length > 0 ? mosiAwal[Math.floor(Math.random() * mosiAwal.length)] : resData.data[0]);
        } else {
          const fallbackMosi: Mosi[] = [
            { teks: 'Dewan ini menyesali tren budaya kerja berlebihan (hustle culture).', jenis: 'Mosi Penilaian (Value Motion)', bahasa: 'id' },
            { teks: 'This House regrets the glorification of hustle culture.', jenis: 'Value Motion', bahasa: 'en' },
            { teks: 'هذا المجلس يأسف لانتشار ثقافة العمل المفرط.', jenis: 'موقف تقييمي', bahasa: 'ar' },
          ];
          setAllMotions(fallbackMosi);
          setMosiAktif(fallbackMosi[0]);
        }
      } catch (err) {
        console.warn('Gagal mengambil mosi dari DB:', err);
      } finally {
        setLoadingMosi(false);
      }
    };
    fetchMotionsFromDb();
  }, []);

  const handleKirimArgumen = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!teksArgumen.trim()) {
      setErrorMsg('Tulis atau diktekan argumenmu terlebih dahulu.');
      return;
    }
    try {
      setLoading(true);
      setErrorMsg('');
      setHasilEvaluasi(null);
      const res = await fetch('/api/evaluate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ teks_argumen: teksArgumen, mosi: mosiAktif?.teks, sisi: sisiDipilih, bahasa: bahasaPilihan }),
      });
      const resData = await res.json();
      if (!res.ok) throw new Error(resData.error || 'Gagal memproses penilaian AI.');
      setHasilEvaluasi(resData.data);
      setWarningMsg(resData.warning || '');
      setTimeout(() => document.getElementById('hasil-evaluasi')?.scrollIntoView({ behavior: 'smooth' }), 100);
    } catch (err: unknown) {
      setWarningMsg('');
      setErrorMsg(err instanceof Error ? err.message : 'Terjadi gangguan jaringan dengan Juri AI.');
    } finally {
      setLoading(false);
    }
  };

  // Data hasil evaluasi (format baru eval_data, atau format lama feedback_ai berupa JSON)
  let evalData: EvalData = {};
  if (hasilEvaluasi) {
    if (hasilEvaluasi.eval_data) {
      evalData = hasilEvaluasi.eval_data;
    } else {
      try {
        evalData = JSON.parse(hasilEvaluasi.feedback_ai);
      } catch {
        evalData = { skor_AREL: hasilEvaluasi.skor_AREL, feedback_ai: hasilEvaluasi.feedback_ai };
      }
    }
  }
  const skor = evalData.skor_AREL || 0;
  const isLayak = typeof evalData.is_layak === 'boolean' ? evalData.is_layak : skor >= 70;
  const isArabic = bahasaPilihan === 'ar';

  return (
    <div className="min-h-screen bg-sand text-ink">
      <AppNav />
      <main className="mx-auto max-w-6xl px-5 py-10 md:px-8">
        <Link href="/dashboard" className="flex w-fit items-center gap-2 text-sm font-extrabold text-muted hover:text-primary">
          <ArrowLeft size={15} /> Kembali ke dasbor
        </Link>

        <div className="mt-7 grid gap-6 lg:grid-cols-[.8fr_1.2fr]">
          {/* ── PANEL MOSI ── */}
          <section className="h-fit rounded-[28px] bg-navy p-7 text-white">
            <span className="flex h-14 w-14 items-center justify-center rounded-[18px] bg-yellow text-navy"><Sparkles size={25} /></span>
            <span className="mt-5 inline-flex rounded-full bg-yellow/20 px-3 py-1 text-[11px] font-extrabold uppercase tracking-[0.09em] text-yellow">
              Laboratorium evaluator AI
            </span>
            <h1 className="mt-4 text-3xl font-extrabold leading-[1.05] tracking-[-0.04em] md:text-4xl">Bedah argumen sebelum masuk arena.</h1>
            <p className="mt-4 text-sm font-medium leading-6 text-white/70">
              Evaluator menilai struktur AREL berdasarkan pedoman debat UKM yang diambil melalui RAG.
            </p>

            <div className="mt-6 flex flex-wrap gap-1 rounded-full bg-white/10 p-1" role="group" aria-label="Bahasa mosi dan evaluasi">
              {LANGS.map(([lang, label]) => (
                <button
                  key={lang}
                  type="button"
                  aria-pressed={bahasaPilihan === lang}
                  onClick={() => handleGantiBahasa(lang)}
                  className={`flex-1 rounded-full px-3 py-2 text-xs font-extrabold transition ${bahasaPilihan === lang ? 'bg-white text-navy' : 'text-white/75 hover:text-white'}`}
                >
                  {label}
                </button>
              ))}
            </div>

            <div className="mt-5 rounded-[20px] bg-white/10 p-5">
              <div className="flex items-start justify-between gap-3">
                <p className="text-xs font-extrabold uppercase tracking-widest text-yellow">{mosiAktif?.jenis || 'Mosi latihan'}</p>
                <button
                  type="button"
                  onClick={() => handleAcakMosi(bahasaPilihan)}
                  className="flex shrink-0 items-center gap-1 rounded-full bg-white/15 px-3 py-1.5 text-[11px] font-extrabold text-white transition hover:bg-white/25"
                >
                  <Shuffle size={12} /> Acak mosi
                </button>
              </div>
              <p dir={isArabic ? 'rtl' : 'ltr'} className={`mt-3 text-lg font-bold leading-7 ${isArabic ? 'text-right' : ''}`}>
                {loadingMosi ? 'Memuat mosi...' : `“${mosiAktif?.teks || 'Belum ada mosi terdaftar.'}”`}
              </p>
            </div>
          </section>

          {/* ── FORM ARGUMEN ── */}
          <form onSubmit={handleKirimArgumen} className="rounded-[28px] border border-card-border bg-white p-6 md:p-8">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="text-sm font-extrabold text-navy">Sisi argumen</span>
              <div className="inline-flex rounded-full bg-neutral-soft p-1" role="group" aria-label="Pilih sisi argumen">
                {(['pro', 'kontra'] as const).map((sisi) => (
                  <button
                    key={sisi}
                    type="button"
                    aria-pressed={sisiDipilih === sisi}
                    onClick={() => setSisiDipilih(sisi)}
                    className={`rounded-full px-5 py-1.5 text-xs font-extrabold capitalize transition ${sisiDipilih === sisi ? 'bg-primary text-white' : 'text-muted hover:text-navy'}`}
                  >
                    {sisi}
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
              <label htmlFor="argumen" className="text-sm font-extrabold text-navy">Argumen kamu</label>
              <button
                type="button"
                onClick={toggleSpeechRecognition}
                className={`flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-extrabold transition ${
                  isListening ? 'animate-pulse bg-recording text-white' : 'bg-ice text-navy hover:bg-ice-hover'
                }`}
              >
                {isListening ? <Square size={13} /> : <Mic size={13} />} {isListening ? 'Mendengarkan...' : 'Dikte suara'}
              </button>
            </div>
            <textarea
              id="argumen"
              disabled={loading}
              value={teksArgumen}
              onChange={(e) => setTeksArgumen(e.target.value)}
              dir={isArabic ? 'rtl' : 'ltr'}
              placeholder="Mulai dengan posisi yang jelas (Assertion), jelaskan mekanismenya (Reasoning), sertakan bukti (Evidence), lalu hubungkan kembali ke mosi (Link-back)..."
              className="mt-3 min-h-64 w-full resize-y rounded-[18px] border border-input bg-form-cream p-5 text-sm font-medium leading-6 text-navy outline-none placeholder:text-gray-placeholder focus:border-primary focus:ring-4 focus:ring-cobalt/20 disabled:opacity-60"
            />
            <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
              <span className="text-xs font-bold text-gray-light">{teksArgumen.length} karakter</span>
              <Button type="submit" disabled={loading}>
                {loading ? 'Juri AI sedang membedah...' : 'Kirim ke evaluator'} {!loading && <Send size={15} />}
              </Button>
            </div>
            <div className="mt-4 space-y-3">
              {warningMsg && <p className="rounded-[16px] border border-warning-border bg-warning-bg px-4 py-3 text-sm font-bold text-warning-text">{warningMsg}</p>}
              {errorMsg && <Alert>{errorMsg}</Alert>}
            </div>
          </form>
        </div>

        {/* ── HASIL EVALUASI ── */}
        {hasilEvaluasi && (
          <section id="hasil-evaluasi" className="mt-8 scroll-mt-24 rounded-[28px] border border-card-border bg-white p-6 md:p-8">
            <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
              <div>
                <Tag color={isLayak ? P.green : P.orange}>{isLayak ? 'Layak · memenuhi standar' : 'Perlu perbaikan'}</Tag>
                <h2 className="mt-3 text-3xl font-extrabold tracking-[-0.03em] text-navy">Hasil analisis juri AI</h2>
                <p className="mt-1 text-sm font-bold text-muted">
                  Sesi ini memberi <span className="text-orange">+{hasilEvaluasi.xp_diperoleh || 0} XP</span>
                </p>
              </div>
              <div
                className="flex h-28 w-28 shrink-0 flex-col items-center justify-center rounded-full border-[8px] bg-white"
                style={{ borderColor: isLayak ? P.green : P.pink }}
              >
                <span className="text-3xl font-extrabold text-navy">{skor}</span>
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-gray-light">/ 100</span>
              </div>
            </div>

            {/* Rincian skor per komponen */}
            <div className="mt-7 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {AREL.map(({ key, label, short, min, color }) => {
                const value = Number(evalData[key] || 0);
                return (
                  <div key={key} className="rounded-[18px] bg-sand p-4">
                    <div className="flex items-center justify-between">
                      <span className="flex items-center gap-2 text-sm font-extrabold text-navy">
                        <span className="flex h-7 w-7 items-center justify-center rounded-full text-xs text-white" style={{ backgroundColor: color }}>{short}</span>
                        {label}
                      </span>
                      <span className="text-sm font-extrabold text-navy">{value}<span className="text-gray-light">/25</span></span>
                    </div>
                    <div className="mt-3 h-2 overflow-hidden rounded-full bg-panel">
                      <div className="h-full rounded-full" style={{ width: `${(value / 25) * 100}%`, backgroundColor: color }} />
                    </div>
                    <p className="mt-2 text-[11px] font-bold text-gray-light">Minimal {min}</p>
                  </div>
                );
              })}
            </div>

            {evalData.kesimpulan && (
              <div className="mt-6 rounded-[18px] bg-navy p-5 text-white">
                <p className="text-xs font-extrabold uppercase tracking-widest text-yellow">Kesimpulan</p>
                <p dir={isArabic ? 'rtl' : 'ltr'} className="mt-2 text-sm font-medium leading-6 text-white/85">{evalData.kesimpulan}</p>
              </div>
            )}

            {(evalData.analisis_struktur || evalData.analisis_substansi) && (
              <div className="mt-4 grid gap-3 md:grid-cols-2">
                {evalData.analisis_struktur && (
                  <div className="rounded-[18px] border border-card-border p-5">
                    <p className="text-xs font-extrabold uppercase tracking-wider text-cobalt">Analisis struktur AREL</p>
                    <p className="mt-2 text-sm font-medium leading-6 text-muted-dark">{evalData.analisis_struktur}</p>
                  </div>
                )}
                {evalData.analisis_substansi && (
                  <div className="rounded-[18px] border border-card-border p-5">
                    <p className="text-xs font-extrabold uppercase tracking-wider text-primary">Analisis substansi mosi</p>
                    <p className="mt-2 text-sm font-medium leading-6 text-muted-dark">{evalData.analisis_substansi}</p>
                  </div>
                )}
              </div>
            )}

            {Array.isArray(evalData.fallacy_terdeteksi) && evalData.fallacy_terdeteksi.length > 0 && (
              <div className="mt-4 rounded-[18px] border border-error-border bg-error-bg p-5">
                <p className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-error-text"><AlertTriangle size={14} /> Kesesatan logika terdeteksi</p>
                <ul className="mt-3 space-y-3">
                  {evalData.fallacy_terdeteksi.map((f, i) => (
                    <li key={i} className="text-sm leading-6 text-muted-dark">
                      <b className="text-navy">{f.jenis}</b>
                      {f.kutipan && <> — <i>“{f.kutipan}”</i></>}
                      {f.penjelasan && <span className="block">{f.penjelasan}</span>}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {Array.isArray(evalData.klaim_perlu_verifikasi) && evalData.klaim_perlu_verifikasi.length > 0 && (
              <div className="mt-4 rounded-[18px] border border-warning-border bg-warning-bg p-5">
                <p className="text-xs font-extrabold uppercase tracking-wider text-warning-text">Klaim yang perlu verifikasi sumber</p>
                <ul className="mt-2 list-disc space-y-1 pl-5 text-sm leading-6 text-muted-dark">
                  {evalData.klaim_perlu_verifikasi.map((claim, i) => <li key={i}>{claim}</li>)}
                </ul>
              </div>
            )}

            <h3 className="mt-8 text-xl font-extrabold text-navy">Lembar umpan balik AREL</h3>
            <div className="mt-4">
              <FormattedFeedback text={evalData.feedback_ai || ''} />
            </div>

            <div className="mt-8 flex flex-wrap gap-3">
              <Button variant="secondary" onClick={() => { setTeksArgumen(''); setHasilEvaluasi(null); window.scrollTo({ top: 0, behavior: 'smooth' }); }}>
                Tulis argumen baru
              </Button>
              <Link href="/dashboard/notes" className="inline-flex items-center gap-2 rounded-full px-6 py-3 text-sm font-extrabold text-navy hover:bg-ice">
                Simpan pelajaran ke buku catatan →
              </Link>
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
