'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { ArrowLeft, NotebookPen, Plus, Trash2 } from 'lucide-react';
import AppNav from '@/components/muna/AppNav';
import { ACCENTS, Alert, Button, P, Tag, inputClass } from '@/components/muna/ui';

type Catatan = { id_note: number; judul_catatan: string; isi_catatan: string; created_at: string };

export default function NotesPage() {
  const [notesList, setNotesList] = useState<Catatan[]>([]);
  const [judul, setJudul] = useState('');
  const [isi, setIsi] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const fetchCatatan = async () => {
    try {
      setLoading(true);
      const json = await (await fetch('/api/notes', { cache: 'no-store' })).json();
      if (json.success) setNotesList(json.data);
    } catch (err) {
      console.error('Gagal memuat catatan:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const verifySession = async () => {
      try {
        const session = await (await fetch('/api/auth/session', { cache: 'no-store' })).json();
        if (!session.authenticated) {
          window.location.href = '/login';
          return;
        }
        await fetchCatatan();
      } catch {
        window.location.href = '/login';
      }
    };
    void verifySession();
  }, []);

  const handleSimpanCatatan = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    if (!judul.trim() || !isi.trim()) {
      setErrorMsg('Judul dan isi catatan tidak boleh kosong.');
      return;
    }
    try {
      setSubmitting(true);
      const json = await (
        await fetch('/api/notes', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ judul_catatan: judul, isi_catatan: isi }),
        })
      ).json();
      if (json.success) {
        setJudul('');
        setIsi('');
        fetchCatatan();
      } else {
        setErrorMsg(json.error || 'Gagal menyimpan catatan.');
      }
    } catch (err) {
      console.error('Error saat menyimpan catatan:', err);
      setErrorMsg('Terjadi kesalahan jaringan.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleHapusCatatan = async (idNote: number) => {
    if (!confirm('Hapus catatan ini?')) return;
    try {
      const json = await (await fetch(`/api/notes?id_note=${idNote}`, { method: 'DELETE' })).json();
      if (json.success) fetchCatatan();
    } catch (err) {
      console.error('Error saat menghapus catatan:', err);
    }
  };

  return (
    <div className="min-h-screen bg-sand text-ink">
      <AppNav />
      <main className="mx-auto max-w-6xl px-5 py-10 md:px-8">
        <Link href="/dashboard" className="flex w-fit items-center gap-2 text-sm font-extrabold text-muted hover:text-primary">
          <ArrowLeft size={15} /> Kembali ke dasbor
        </Link>
        <div className="mt-7">
          <Tag color={P.green}>Buku catatan</Tag>
          <h1 className="mt-3 text-4xl font-extrabold tracking-[-0.04em] text-navy">Catatan evaluasi mandiri.</h1>
          <p className="mt-2 font-medium text-muted">Simpan mosi sulit, strategi, dan koreksi penting dari juri AI.</p>
        </div>

        <div className="mt-8 grid gap-6 lg:grid-cols-[360px_1fr]">
          <form onSubmit={handleSimpanCatatan} className="h-fit rounded-[22px] border border-line bg-white p-6 shadow-sm">
            <h2 className="flex items-center gap-2 text-xl font-extrabold text-navy"><Plus className="text-orange" /> Catatan baru</h2>
            <label className="mt-5 block text-sm font-extrabold text-navy" htmlFor="note-judul">
              Judul
              <input id="note-judul" type="text" value={judul} onChange={(e) => setJudul(e.target.value)} placeholder="Contoh: Evaluasi mosi ekonomi halal" className={inputClass} />
            </label>
            <label className="mt-4 block text-sm font-extrabold text-navy" htmlFor="note-isi">
              Isi catatan
              <textarea id="note-isi" value={isi} rows={6} onChange={(e) => setIsi(e.target.value)} placeholder="Strategi AREL, kekurangan argumen, atau hal yang ingin diingat..." className={`${inputClass} resize-y leading-6`} />
            </label>
            {errorMsg && <div className="mt-4"><Alert>{errorMsg}</Alert></div>}
            <Button type="submit" className="mt-5 w-full" disabled={submitting}>
              {submitting ? 'Menyimpan...' : 'Simpan catatan'}
            </Button>
          </form>

          <section>
            {loading ? (
              <p className="animate-pulse text-sm font-bold text-gray-light">Membuka lembaran catatan...</p>
            ) : notesList.length === 0 ? (
              <div className="flex flex-col items-center rounded-[22px] border border-dashed border-input bg-white/70 p-10 text-center">
                <NotebookPen className="text-cobalt" size={32} />
                <p className="mt-3 text-sm font-bold text-muted">Buku catatan masih kosong. Tulis catatan pertamamu.</p>
              </div>
            ) : (
              <div className="grid gap-4 md:grid-cols-2">
                {notesList.map((catatan, i) => (
                  <article key={catatan.id_note} className="rounded-[22px] border border-line bg-white p-6" style={{ borderTop: `5px solid ${ACCENTS[i % ACCENTS.length]}` }}>
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="line-clamp-2 text-lg font-extrabold text-navy">{catatan.judul_catatan}</h3>
                      <button
                        type="button"
                        onClick={() => handleHapusCatatan(catatan.id_note)}
                        className="shrink-0 rounded-xl bg-error-bg p-2 text-recording hover:bg-error-soft"
                        aria-label="Hapus catatan"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                    <p className="mt-1 text-xs font-bold text-gray-light">
                      {new Date(catatan.created_at).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}
                    </p>
                    <p className="mt-3 whitespace-pre-line text-sm font-medium leading-6 text-muted-dark">{catatan.isi_catatan}</p>
                  </article>
                ))}
              </div>
            )}
          </section>
        </div>
      </main>
    </div>
  );
}
