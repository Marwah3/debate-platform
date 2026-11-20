'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  BookOpen,
  Check,
  ClipboardCheck,
  MapPin,
  Menu,
  Mic2,
  Sparkles,
  Swords,
  Trophy,
  X,
} from 'lucide-react';
import { ACCENTS, BrandWord, ButtonLink, OrganicEdge, P, Tag } from '@/components/muna/ui';
import { LOMBA_LEVEL, SPARRING_LEVEL } from '@/lib/level';

// ── Tipe data dari /api/landing ──
interface StatData {
  total_anggota: string;
  total_prestasi: string;
  total_lomba: string;
  hero_img?: string | null;
  about_img?: string | null;
  group_img?: string | null;
  cta_img?: string | null;
  about_content?: string | null;
}

interface AboutContent {
  title: string;
  paragraph1: string;
  paragraph2: string;
  vision: string;
  mission: string;
  established: string;
}

interface AnggotaItem {
  id_anggota: number;
  nama: string;
  posisi: string;
  inisial: string;
}

interface PrestasiItem {
  id_prestasi: number;
  juara: string;
  lomba: string;
  tahun: string;
  penyelenggara: string;
  img_url?: string | null;
}

interface BeritaItem {
  id_berita: number;
  title: string;
  date: string;
  tag: string;
  desc?: string | null;
  img_url?: string | null;
}

interface LombaItem {
  id_lomba: number;
  nama: string;
  level: string;
  kota: string;
  img_url?: string | null;
}

const initialAboutContent: AboutContent = {
  title: 'Membangun Debater Berkarakter & Berprestasi',
  paragraph1:
    'UKM Debat UNIDA Gontor adalah unit kegiatan mahasiswa yang berfokus pada pengembangan kemampuan debat parlementer, berpikir kritis, dan komunikasi publik.',
  paragraph2:
    'Dengan kurikulum berbasis format Asian Parliamentary, British Parliamentary, dan World Schools Debate, kami mempersiapkan anggota untuk bersaing di panggung debat tertinggi.',
  vision: 'Mencetak debater nasional yang berintegritas',
  mission: 'Latihan rutin, kompetisi aktif, pembinaan karakter',
  established: '2018',
};

function parseAboutContent(value: unknown): AboutContent {
  if (typeof value !== 'string') return initialAboutContent;
  try {
    const parsed: unknown = JSON.parse(value);
    if (parsed && typeof parsed === 'object') {
      return { ...initialAboutContent, ...(parsed as Partial<AboutContent>) };
    }
  } catch {
    return initialAboutContent;
  }
  return initialAboutContent;
}

// Kolom img_url berita bisa berisi satu URL atau array JSON berisi beberapa URL
function getBeritaImages(value?: string | null) {
  if (!value) return [];
  try {
    const parsed: unknown = JSON.parse(value);
    if (Array.isArray(parsed) && parsed.every((image) => typeof image === 'string')) return parsed as string[];
  } catch {
    // Data lama menyimpan satu URL sebagai teks biasa.
  }
  return [value];
}

// Gambar cadangan bila admin belum mengunggah foto
const IMG = {
  hero: 'https://images.unsplash.com/photo-1660795308754-4c6422baf2f6?fit=max&fm=jpg&q=80&w=1400',
  about: 'https://images.unsplash.com/photo-1517486808906-6ca8b3f04846?fit=max&fm=jpg&q=80&w=1080',
  group: 'https://images.unsplash.com/photo-1569617084133-26942bb441f2?fit=max&fm=jpg&q=80&w=1080',
  speaking: 'https://images.unsplash.com/photo-1660796046943-ae52067e019f?fit=max&fm=jpg&q=80&w=1080',
  mic: 'https://images.unsplash.com/photo-1660795939433-c1964528c485?fit=max&fm=jpg&q=80&w=1080',
  trophy: 'https://images.unsplash.com/photo-1578269174936-2709b6aeb913?fit=max&fm=jpg&q=80&w=1080',
  lecture: 'https://images.unsplash.com/photo-1778876088510-84d7d8defaaa?fit=max&fm=jpg&q=80&w=1080',
};

const NAV = [
  ['Tentang', '#tentang'],
  ['Program', '#program'],
  ['Prestasi', '#prestasi'],
  ['Agenda', '#agenda'],
] as const;

// Program = fitur platform yang benar-benar tersedia
const PROGRAMS = [
  { num: '01', title: 'Materi Bertahap', body: 'Silabus debat berbahasa Indonesia yang terbuka bab demi bab.', icon: BookOpen, img: IMG.lecture, color: P.pink },
  { num: '02', title: 'Kuis per Bab', body: 'Lulus dengan skor minimal 70 untuk membuka bab berikutnya.', icon: ClipboardCheck, img: IMG.about, color: P.orange },
  { num: '03', title: 'Evaluator AI', body: 'Umpan balik struktur AREL berbasis pedoman debat (RAG).', icon: Sparkles, img: IMG.speaking, color: P.green },
  { num: '04', title: 'Sparring & Lomba', body: `Level ${SPARRING_LEVEL} membuka sparring offline, Level ${LOMBA_LEVEL} kualifikasi lomba.`, icon: Swords, img: IMG.mic, color: P.orange },
];

export default function LandingPage() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [stats, setStats] = useState<StatData>({ total_anggota: '-', total_prestasi: '-', total_lomba: '-' });
  const [about, setAbout] = useState<AboutContent>(initialAboutContent);
  const [anggota, setAnggota] = useState<AnggotaItem[]>([]);
  const [prestasi, setPrestasi] = useState<PrestasiItem[]>([]);
  const [berita, setBerita] = useState<BeritaItem[]>([]);
  const [lomba, setLomba] = useState<LombaItem[]>([]);
  const [selectedBerita, setSelectedBerita] = useState<BeritaItem | null>(null);

  useEffect(() => {
    async function loadLandingData() {
      try {
        const res = await fetch('/api/landing', { cache: 'no-store' });
        if (!res.ok) throw new Error('Gagal load API landing');
        const result = await res.json();
        if (result?.success && result?.data) {
          if (result.data.stats) {
            setStats(result.data.stats);
            setAbout(parseAboutContent(result.data.stats.about_content));
          }
          if (Array.isArray(result.data.anggota)) setAnggota(result.data.anggota);
          if (Array.isArray(result.data.prestasi)) setPrestasi(result.data.prestasi);
          if (Array.isArray(result.data.berita)) setBerita(result.data.berita);
          if (Array.isArray(result.data.lomba)) setLomba(result.data.lomba);
        }
      } catch (err) {
        console.error('Gagal memuat data landing page:', err);
      } finally {
        setLoaded(true);
      }
    }
    loadLandingData();
  }, []);

  // Tutup modal berita dengan tombol Escape & kunci scroll halaman
  useEffect(() => {
    if (!selectedBerita) return;
    const previousOverflow = document.body.style.overflow;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setSelectedBerita(null);
    };
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [selectedBerita]);

  const statStrip = [
    [stats.total_anggota, 'Anggota aktif', P.primary],
    [stats.total_prestasi, 'Prestasi', P.pink],
    [stats.total_lomba, 'Lomba diikuti', P.green],
    [about.established, 'Tahun berdiri', P.section],
  ];

  const emptyNote = (text: string) => (
    <p className="rounded-[20px] border border-dashed border-input bg-white/70 p-8 text-center text-sm font-bold text-muted">
      {loaded ? text : 'Memuat data...'}
    </p>
  );

  return (
    <div className="overflow-hidden bg-cream text-ink">
      {/* ── NAVIGASI ── */}
      <header className="sticky top-0 z-40 border-b border-navy/10 bg-cream/95 backdrop-blur">
        <div className="mx-auto flex h-[72px] max-w-6xl items-center justify-between px-5 md:px-8">
          <BrandWord />
          <div className="hidden items-center gap-8 md:flex">
            {NAV.map(([label, href]) => (
              <a key={label} href={href} className="text-sm font-bold text-muted-nav transition hover:text-primary">
                {label}
              </a>
            ))}
          </div>
          <div className="hidden items-center gap-2 md:flex">
            <ButtonLink href="/login" variant="secondary">Masuk</ButtonLink>
            <ButtonLink href="/register">Gabung MUNA</ButtonLink>
          </div>
          <button
            type="button"
            className="rounded-full bg-white p-3 md:hidden"
            onClick={() => setMenuOpen(!menuOpen)}
            aria-label={menuOpen ? 'Tutup menu' : 'Buka menu'}
            aria-expanded={menuOpen}
          >
            {menuOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
        {menuOpen && (
          <div className="border-t border-line bg-white p-5 md:hidden">
            <div className="grid gap-3">
              {NAV.map(([label, href]) => (
                <a key={label} href={href} onClick={() => setMenuOpen(false)} className="font-bold text-navy">
                  {label}
                </a>
              ))}
              <ButtonLink href="/login" className="mt-2">Masuk platform</ButtonLink>
              <ButtonLink href="/register" variant="secondary">Daftar akun</ButtonLink>
            </div>
          </div>
        )}
      </header>

      <main>
        {/* ── HERO ── */}
        <section className="relative mx-auto grid min-h-[620px] max-w-6xl items-center gap-12 px-5 py-16 md:grid-cols-[1.03fr_.97fr] md:px-8 md:py-20">
          <div className="relative z-10">
            <Tag color={P.green}>UKM Debat UNIDA Gontor</Tag>
            <h1 className="mt-5 max-w-[680px] text-[clamp(3rem,7vw,6.4rem)] font-extrabold leading-[0.92] tracking-[-0.06em] text-navy">
              Argumen kuat.
              <br />
              Dimulai dari <span className="text-primary">sini.</span>
            </h1>
            <p className="mt-7 max-w-xl text-base font-medium leading-7 text-muted md:text-lg">
              Platform latihan mandiri UKM Debat UNIDA Gontor: pelajari teori debat bab demi bab, uji pemahaman lewat kuis, dan dapatkan umpan balik AI untuk struktur argumenmu, kapan saja.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <ButtonLink href="/login">
                Masuk platform latihan <ArrowRight size={17} />
              </ButtonLink>
              <ButtonLink href="/register" variant="secondary">Daftar akun baru</ButtonLink>
            </div>
            <div className="mt-8 flex flex-wrap gap-5 text-xs font-extrabold text-muted">
              <span className="flex items-center gap-2"><Check className="rounded-full bg-green p-1 text-white" size={18} /> Materi bertahap</span>
              <span className="flex items-center gap-2"><Check className="rounded-full bg-orange p-1 text-white" size={18} /> Evaluator argumen AREL</span>
            </div>
          </div>

          <div className="relative mx-auto h-[480px] w-full max-w-[500px] max-sm:h-[400px]">
            <div
              className="absolute left-5 top-6 h-[410px] w-[410px] rotate-3 border-[14px] border-orange bg-yellow max-sm:h-[330px] max-sm:w-[330px]"
              style={{ borderRadius: '48% 52% 44% 56% / 58% 42% 58% 42%' }}
            />
            <div
              className="absolute left-12 top-11 h-[365px] w-[365px] -rotate-2 overflow-hidden border-[8px] border-white shadow-xl max-sm:h-[285px] max-sm:w-[285px]"
              style={{ borderRadius: '54% 46% 58% 42% / 43% 55% 45% 57%' }}
            >
              <img src={stats.hero_img || IMG.hero} alt="Kegiatan UKM Debat UNIDA Gontor" className="h-full w-full object-cover" />
            </div>
            <div className="absolute right-0 top-0 rotate-6 animate-bounce rounded-[24px] bg-yellow px-5 py-4 font-extrabold text-navy shadow-lg [animation-duration:3s]">
              Susun. Uji. Perbaiki. <Sparkles className="ml-1 inline" size={18} />
            </div>
            <div className="absolute bottom-10 right-0 rounded-[22px] border border-input bg-white p-4 shadow-xl max-sm:bottom-0">
              <div className="flex items-center gap-3">
                <span className="flex h-11 w-11 items-center justify-center rounded-full bg-ice text-orange"><Trophy size={21} /></span>
                <div>
                  <strong className="block text-xl text-navy">{stats.total_prestasi}</strong>
                  <span className="text-xs font-bold text-muted">prestasi tercatat</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ── STRIP STATISTIK ── */}
        <section className="mx-auto -mb-8 grid max-w-6xl gap-3 px-5 pb-16 sm:grid-cols-2 md:grid-cols-4 md:px-8">
          {statStrip.map(([value, label, color]) => (
            <div key={label} className="rounded-[20px] p-5 text-white shadow-sm" style={{ backgroundColor: color }}>
              <strong className="text-3xl">{value}</strong>
              <span className="ml-2 text-sm font-bold opacity-90">{label}</span>
            </div>
          ))}
        </section>

        {/* ── PROGRAM (fitur platform) ── */}
        <OrganicEdge top={P.cream} bottom={P.section} />
        <section id="program" className="relative scroll-mt-20 bg-section px-5 py-20 md:px-8">
          <div className="absolute left-[7%] top-10 h-5 w-5 rounded-full border-[5px] border-white/30" />
          <div className="absolute right-[9%] top-24 h-10 w-10 rotate-12 rounded-[14px] border-[5px] border-yellow/60" />
          <div className="mx-auto max-w-6xl">
            <div className="text-center">
              <span className="inline-flex items-center rounded-full bg-white/25 px-3 py-1 text-[11px] font-extrabold uppercase tracking-[0.09em] text-white">Platform latihan</span>
              <h2 className="mt-4 text-4xl font-extrabold tracking-[-0.04em] text-white md:text-5xl">
                Tumbuh, satu <span className="underline decoration-yellow decoration-[5px] underline-offset-[10px]">argumen</span> setiap kali.
              </h2>
              <p className="mx-auto mt-3 max-w-xl text-sm font-medium text-white">
                Latihan mandiri yang tetap berjalan walau sesi tatap muka batal.
              </p>
            </div>
            <div className="mt-12 grid gap-5 sm:grid-cols-2 md:grid-cols-4">
              {PROGRAMS.map(({ num, title, body, icon: Icon, img, color }) => (
                <article key={title} className="group overflow-hidden rounded-[22px] border border-line bg-white shadow-card transition hover:-translate-y-2">
                  <div className="relative h-40 overflow-hidden">
                    <img src={img} alt="" className="h-full w-full object-cover transition duration-500 group-hover:scale-105" />
                    <span className="absolute left-3 top-3 rounded-full px-3 py-1 text-xs font-extrabold text-white" style={{ backgroundColor: color }}>{num}</span>
                    <span className="absolute bottom-3 right-3 flex h-10 w-10 items-center justify-center rounded-full bg-white text-navy shadow"><Icon size={18} /></span>
                  </div>
                  <div className="p-5">
                    <h3 className="text-xl font-extrabold text-navy">{title}</h3>
                    <p className="mt-2 text-sm font-medium leading-6 text-muted">{body}</p>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>
        <OrganicEdge top={P.section} bottom={P.white} />

        {/* ── TENTANG ── */}
        <section id="tentang" className="scroll-mt-20 bg-white px-5 py-20 md:px-8">
          <div className="mx-auto grid max-w-6xl items-center gap-14 md:grid-cols-2">
            <div>
              <Tag color={P.pink}>Tentang kami</Tag>
              <h2 className="mt-4 text-4xl font-extrabold leading-[1.05] tracking-[-0.04em] text-navy md:text-5xl">{about.title}</h2>
              <p className="mt-6 text-base font-medium leading-7 text-muted">{about.paragraph1}</p>
              <p className="mt-4 text-base font-medium leading-7 text-muted">{about.paragraph2}</p>
              <div className="mt-8 grid grid-cols-2 gap-3">
                {[
                  ['Visi', about.vision, P.yellow],
                  ['Misi', about.mission, P.pinkSoft],
                ].map(([title, body, color]) => (
                  <div key={title} className="rounded-[18px] border border-panel-border bg-white p-4 shadow-sm">
                    <span className="mb-3 block h-3 w-10 rounded-full" style={{ backgroundColor: color }} />
                    <strong className="text-sm text-navy">{title}</strong>
                    <p className="mt-1 text-xs font-medium leading-5 text-muted">{body}</p>
                  </div>
                ))}
              </div>
            </div>
            <div className="relative min-h-[520px] max-sm:min-h-[420px]">
              <img
                src={stats.about_img || IMG.about}
                alt="Kegiatan UKM Debat"
                className="absolute right-0 top-0 h-[340px] w-[82%] object-cover shadow-xl max-sm:h-[260px]"
                style={{ borderRadius: '42% 58% 48% 52% / 54% 42% 58% 46%' }}
              />
              <img
                src={stats.group_img || IMG.group}
                alt="Foto bersama anggota UKM Debat"
                className="absolute bottom-0 left-0 h-[270px] w-[62%] border-8 border-white object-cover shadow-xl max-sm:h-[210px]"
                style={{ borderRadius: '58% 42% 55% 45% / 45% 54% 46% 55%' }}
              />
              <div className="absolute bottom-12 right-2 rounded-[20px] bg-white p-4 shadow-xl">
                <strong className="block text-2xl text-navy">Est. {about.established}</strong>
                <span className="text-xs font-bold text-muted">berdiri sejak {about.established}</span>
              </div>
            </div>
          </div>
        </section>

        {/* ── REKAP ANGGOTA ── */}
        <section id="anggota" className="scroll-mt-20 bg-ice px-5 py-20 md:px-8">
          <div className="mx-auto max-w-6xl">
            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
              <div>
                <Tag color={P.green}>Rekap anggota</Tag>
                <h2 className="mt-3 text-4xl font-extrabold tracking-[-0.04em] text-navy">Tim UKM Debat 2025/2026.</h2>
              </div>
              <p className="text-sm font-bold text-muted">{stats.total_anggota} anggota aktif terdaftar</p>
            </div>
            <div className="mt-8">
              {anggota.length > 0 ? (
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  {anggota.map((m, index) => (
                    <article key={m.id_anggota} className="flex items-center gap-4 rounded-[20px] border border-white bg-white/75 p-4 shadow-sm">
                      <span
                        className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full text-sm font-black text-white"
                        style={{ backgroundColor: [P.orange, P.green, P.cobalt, P.pink][index % 4] }}
                      >
                        {m.inisial}
                      </span>
                      <div className="min-w-0">
                        <h3 className="truncate font-extrabold text-navy">{m.nama}</h3>
                        <p className="text-xs font-bold text-muted">{m.posisi}</p>
                      </div>
                    </article>
                  ))}
                </div>
              ) : (
                emptyNote('Daftar pengurus belum ditambahkan.')
              )}
            </div>
          </div>
        </section>

        {/* ── PRESTASI ── */}
        <section id="prestasi" className="scroll-mt-20 bg-white px-5 py-20 md:px-8">
          <div className="mx-auto max-w-6xl">
            <Tag color={P.orange}>Prestasi</Tag>
            <h2 className="mt-3 text-4xl font-extrabold tracking-[-0.04em] text-navy">Capaian membanggakan.</h2>
            <div className="mt-9">
              {prestasi.length > 0 ? (
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  {prestasi.map((p, index) => (
                    <article key={p.id_prestasi} className="overflow-hidden rounded-[22px] border border-line bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-lg">
                      <div className="relative flex h-40 items-center justify-center bg-cobalt">
                        <div className="absolute inset-0 opacity-30">
                          <img src={p.img_url || IMG.trophy} alt="" className="h-full w-full object-cover" />
                        </div>
                        <Trophy size={58} className="relative text-yellow" />
                        <span className="absolute right-3 top-3 rounded-full bg-white px-3 py-1 text-xs font-extrabold" style={{ color: ACCENTS[index % 4] }}>
                          {p.juara}
                        </span>
                      </div>
                      <div className="p-5">
                        <h3 className="text-sm font-extrabold leading-5 text-navy">{p.lomba}</h3>
                        <p className="mt-2 text-xs font-bold text-muted">{p.penyelenggara} · {p.tahun}</p>
                      </div>
                    </article>
                  ))}
                </div>
              ) : (
                emptyNote('Belum ada prestasi yang ditambahkan.')
              )}
            </div>
          </div>
        </section>

        {/* ── AGENDA / BERITA ACARA ── */}
        <section id="agenda" className="scroll-mt-20 bg-white px-5 pb-24 pt-4 md:px-8">
          <div className="mx-auto max-w-6xl">
            <div className="mb-10">
              <Tag color={P.orange}>Berita acara</Tag>
              <h2 className="mt-3 text-4xl font-extrabold tracking-[-0.04em] text-navy">Kegiatan terkini.</h2>
            </div>
            {berita.length > 0 ? (
              <div className="grid gap-4 md:grid-cols-3">
                {berita.map((b, index) => {
                  const cover = getBeritaImages(b.img_url)[0];
                  return (
                    <button
                      key={b.id_berita}
                      type="button"
                      onClick={() => setSelectedBerita(b)}
                      aria-haspopup="dialog"
                      aria-label={`Buka berita ${b.title}`}
                      className="flex gap-4 rounded-[20px] border border-line p-3 text-left transition hover:shadow-lg focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary"
                    >
                      {cover ? (
                        <img src={cover} alt="" className="h-24 w-24 shrink-0 rounded-[14px] object-cover" />
                      ) : (
                        <span className="flex h-24 w-24 shrink-0 items-center justify-center rounded-[14px] bg-ice text-cobalt"><Mic2 /></span>
                      )}
                      <div className="min-w-0 py-1">
                        <span className="rounded-lg px-2 py-1 text-xs font-extrabold text-white" style={{ backgroundColor: [P.pink, P.green, P.orange][index % 3] }}>
                          {b.date}
                        </span>
                        <h3 className="mt-3 line-clamp-2 font-extrabold leading-snug text-navy">{b.title}</h3>
                        <p className="mt-1 text-xs font-bold text-muted">{b.tag}</p>
                      </div>
                    </button>
                  );
                })}
              </div>
            ) : (
              emptyNote('Belum ada kegiatan terbaru.')
            )}
          </div>
        </section>

        {/* ── KOMPETISI ── */}
        <section id="lomba" className="scroll-mt-20 bg-sand px-5 py-20 md:px-8">
          <div className="mx-auto max-w-6xl">
            <Tag color={P.cobalt}>Kompetisi</Tag>
            <h2 className="mt-3 text-4xl font-extrabold tracking-[-0.04em] text-navy">Lomba yang pernah diikuti.</h2>
            <div className="mt-9">
              {lomba.length > 0 ? (
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                  {lomba.map((l) => (
                    <article key={l.id_lomba} className="group relative h-64 overflow-hidden rounded-[24px]">
                      <img src={l.img_url || IMG.mic} alt={l.nama} className="h-full w-full object-cover transition duration-500 group-hover:scale-105" />
                      <div className="absolute inset-0 bg-gradient-to-t from-navy via-navy/35 to-transparent" />
                      <div className="absolute inset-x-0 bottom-0 p-5 text-white">
                        <span className="rounded-full bg-orange px-3 py-1 text-[10px] font-extrabold uppercase tracking-wider">{l.level}</span>
                        <h3 className="mt-3 text-xl font-extrabold">{l.nama}</h3>
                        {l.kota && (
                          <p className="mt-1 flex items-center gap-1 text-xs font-bold text-white/75"><MapPin size={12} /> {l.kota}</p>
                        )}
                      </div>
                    </article>
                  ))}
                </div>
              ) : (
                emptyNote('Belum ada data lomba.')
              )}
            </div>
          </div>
        </section>

        {/* ── AJAKAN ── */}
        <OrganicEdge top={P.sand} bottom={P.cream} />
        <section className="relative bg-cream px-5 py-20 md:px-8">
          <div className="absolute -left-8 top-20 h-28 w-28 rounded-full border-[22px] border-cobalt/15" />
          <div className="mx-auto grid max-w-6xl items-center gap-10 md:grid-cols-[1.25fr_.75fr]">
            <div>
              <Tag color={P.green}>Siap berlatih?</Tag>
              <h2 className="mt-4 max-w-2xl text-4xl font-extrabold leading-[1.04] tracking-[-0.04em] text-navy md:text-6xl">
                Latih logikamu sebelum naik ke <span className="text-green">podium.</span>
              </h2>
              <p className="mt-5 max-w-xl font-medium leading-7 text-muted">
                Mulai dari dasar, belajar sesuai ritmemu, lalu bawa argumen yang sudah matang ke sesi sparring bersama UKM.
              </p>
            </div>
            <div className="rounded-[26px] bg-primary p-7 text-white shadow-cta">
              <h3 className="text-2xl font-extrabold">Siap mulai berlatih?</h3>
              <p className="mt-2 text-sm font-medium text-white">Buat akun dan buka materi debat pertamamu hari ini.</p>
              <ButtonLink href="/register" variant="yellow" className="mt-6 w-full">
                Daftar sekarang <ArrowRight size={16} />
              </ButtonLink>
              <Link href="/login" className="mt-4 block text-center text-sm font-extrabold text-white underline-offset-4 hover:underline">
                Sudah punya akun? Masuk
              </Link>
            </div>
          </div>
        </section>
      </main>

      <footer className="bg-navy px-5 py-12 text-white md:px-8">
        <div className="mx-auto flex max-w-6xl flex-col justify-between gap-8 md:flex-row">
          <div>
            <div className="text-xl font-extrabold">MUNA Debate</div>
            <p className="mt-2 max-w-sm text-sm font-medium text-white/60">UKM Debat Universitas Darussalam Gontor. Berpikir jernih, berargumen bermakna.</p>
            <p className="mt-3 max-w-sm text-xs font-medium leading-5 text-white/45">
              MUNA, dari munāẓarah (<span lang="ar" dir="rtl">مناظرة</span>), artinya debat, sekaligus munā (<span lang="ar" dir="rtl">مُنى</span>), harapan, agar setiap anggota tumbuh menjadi debater yang dicita-citakan.
            </p>
          </div>
          <div className="grid grid-cols-2 gap-12 text-sm">
            <div>
              <strong>Eksplorasi</strong>
              <p className="mt-3 grid gap-1 text-white/60">
                <a href="#program" className="hover:text-white">Program</a>
                <a href="#prestasi" className="hover:text-white">Prestasi</a>
                <a href="#agenda" className="hover:text-white">Agenda</a>
              </p>
            </div>
            <div>
              <strong>Kunjungi</strong>
              <p className="mt-3 text-white/60">Kampus UNIDA Gontor<br />Ponorogo, Jawa Timur</p>
            </div>
          </div>
        </div>
        <div className="mx-auto mt-10 max-w-6xl border-t border-white/10 pt-5 text-xs font-bold text-white/40">
          © {new Date().getFullYear()} MUNA Debate · UKM Debat UNIDA Gontor
        </div>
      </footer>

      {/* ── MODAL DETAIL BERITA ── */}
      {selectedBerita && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-6">
          <button
            type="button"
            aria-label="Tutup detail berita"
            className="absolute inset-0 cursor-default bg-navy/60 backdrop-blur-sm"
            onClick={() => setSelectedBerita(null)}
          />
          <article
            role="dialog"
            aria-modal="true"
            aria-labelledby="berita-detail-title"
            className="relative z-10 max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-[26px] bg-white shadow-2xl"
          >
            <div className="sticky top-0 z-10 flex justify-end border-b border-line bg-white/95 p-3 backdrop-blur-sm">
              <button
                type="button"
                onClick={() => setSelectedBerita(null)}
                aria-label="Tutup detail berita"
                className="inline-flex size-10 items-center justify-center rounded-full text-navy transition hover:bg-ice"
              >
                <X size={20} aria-hidden="true" />
              </button>
            </div>
            <div className="space-y-5 p-5 sm:p-8">
              <div>
                <Tag color={P.orange}>{selectedBerita.tag}</Tag>
                <p className="mt-4 text-sm font-bold text-orange">{selectedBerita.date}</p>
                <h3 id="berita-detail-title" className="mt-1 text-2xl font-extrabold text-navy">{selectedBerita.title}</h3>
              </div>
              <p className="whitespace-pre-wrap text-sm leading-relaxed text-muted-dark">
                {selectedBerita.desc || 'Belum ada deskripsi kegiatan.'}
              </p>
              {getBeritaImages(selectedBerita.img_url).length > 0 && (
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                  {getBeritaImages(selectedBerita.img_url).map((image, index) => (
                    <img
                      key={`${selectedBerita.id_berita}-${image}`}
                      src={image}
                      alt={`${selectedBerita.title} - foto ${index + 1}`}
                      className="aspect-square w-full rounded-[14px] object-cover"
                    />
                  ))}
                </div>
              )}
            </div>
          </article>
        </div>
      )}
    </div>
  );
}
