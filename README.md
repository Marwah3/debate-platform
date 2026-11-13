# Debate Platform

Platform pembelajaran debat parlementer berbasis web. Mahasiswa mempelajari materi per bab, mengerjakan kuis untuk membuka bab berikutnya, mengumpulkan XP dan level, lalu berlatih menyusun argumen yang dinilai oleh AI Evaluator dengan metode AREL (Assertion, Reasoning, Evidence, Link-back) berbantuan RAG. Admin mengelola materi, mosi, konten landing page, dan memantau progres anggota.

## Arsitektur

```
Browser
  │
  ▼
Next.js (App Router, port 3000) ──── Prisma ────► MySQL
  │  /api/evaluate
  ├──────────────► Layanan RAG (FastAPI, port 8001) ──► Chroma (chroma_data/)
  │                    mengambil potongan pedoman AREL yang relevan
  └──────────────► Groq (LLM juri) — menilai argumen dengan konteks dari RAG
```

- **Next.js + React** — antarmuka mahasiswa dan admin, sekaligus API (`app/api`).
- **MySQL + Prisma** — data pengguna, modul, kuis, log kuis, argumen, catatan, dan konten landing page. Skema di `prisma/schema.prisma`.
- **Layanan RAG (`rag_service/`)** — FastAPI yang membaca koleksi Chroma dari `chroma_data/` dan mengembalikan potongan pedoman debat untuk argumen yang dievaluasi. Tidak mengakses MySQL maupun Groq.
- **Groq** — model bahasa yang menilai argumen berdasarkan pedoman dari RAG. Jika RAG atau Groq tidak tersedia, evaluator berjalan dalam mode fallback (skor heuristik) dan menampilkan peringatan.

## Struktur folder

```
app/
  (auth)/          halaman login dan register
  (user)/          halaman mahasiswa: dashboard, modul, kuis, praktik (AI Evaluator)
  (admin)/admin/   panel admin: dashboard, modul, mosi, landing, monitoring anggota
  api/             route handler (auth, modul, kuis, evaluate, admin, dll.)
  context/         React context (AuthContext)
lib/               logika bersama: auth/sesi, Prisma client, level & XP (level.ts),
                   aturan buka-kunci modul (modulAccess.ts)
prisma/            schema.prisma, migrations, seed.ts
public/            aset statis
scripts/dev.mjs    menjalankan Next.js dan layanan RAG sekaligus (npm run dev)
rag_service/
  app.py           layanan FastAPI /health dan /retrieve
  scripts/         ingest_vector.py (membangun koleksi Chroma dari korpus),
                   query_vector.py (uji kueri manual)
  data/            korpus materi debat (KONTEN DEBAT LENGKAP.docx)
  test_retrieval.py, hasil_*.csv, desain_uji_*.md   pengujian retrieval
chroma_data/       database vektor Chroma yang dibaca layanan RAG
```

Folder dalam tanda kurung, seperti `(user)`, adalah route group Next.js: hanya untuk pengelompokan dan tidak muncul di URL (`app/(user)/modul/[id]` tetap diakses di `/modul/1`).

## Menjalankan secara lokal

Prasyarat: Node.js 20+, MySQL, dan Python 3 dengan virtualenv di `.venv`.

1. Pasang dependensi:

   ```bash
   npm install
   python -m venv .venv
   .venv/Scripts/python.exe -m pip install -r rag_service/requirements.txt   # Windows
   # .venv/bin/python -m pip install -r rag_service/requirements.txt         # macOS/Linux
   ```

2. Salin daftar variabel di bawah ke `.env.local` dan isi nilainya.
3. Siapkan database: `npx prisma generate`, lalu terapkan migrasi ke database kamu dan jalankan seed bila perlu (`npx prisma db seed`).
4. Jalankan aplikasi:

   ```bash
   npm run dev
   ```

   Perintah ini menyalakan Next.js di http://localhost:3000 **dan** layanan RAG di http://127.0.0.1:8001 sekaligus. Jika layanan RAG sudah berjalan, yang ada dipakai; jika gagal menyala, Next.js tetap jalan dan evaluator memakai mode fallback (penyebabnya tampil di terminal dengan awalan `[rag]`).

   Perintah terpisah:
   - `npm run dev:next` — hanya Next.js.
   - `npm run dev:rag` — hanya layanan RAG.
   - Manual: `.venv/Scripts/python.exe -m uvicorn rag_service.app:app --host 127.0.0.1 --port 8001` dengan `RAG_API_KEY` di environment. Cek di http://127.0.0.1:8001/health.

5. Build produksi: `npm run build`, lalu `npm run start`.

### Membangun ulang database vektor

`chroma_data/` dibangun dari `rag_service/data/KONTEN DEBAT LENGKAP.docx` dengan `rag_service/scripts/ingest_vector.py`. Skrip ini butuh paket tambahan `docx2txt` dan `langchain-text-splitters` (belum termasuk di `requirements.txt`). Pengaturan koleksi diatur lewat variabel `CHROMA_*` di bawah. Detail pengujian retrieval ada di [rag_service/README.md](rag_service/README.md).

## Variabel environment

Simpan di `.env.local` (jangan di-commit; `.env*` sudah diabaikan git). Jangan memakai awalan `NEXT_PUBLIC_` untuk nilai rahasia.

**Next.js**

| Variabel | Wajib | Keterangan |
|---|---|---|
| `DATABASE_URL` | ya | Koneksi MySQL untuk Prisma |
| `SESSION_SECRET` | ya | Kunci tanda tangan cookie sesi, minimal 32 karakter |
| `GROQ_API_KEY` | ya | API key Groq untuk AI Evaluator |
| `GROQ_MODEL` | tidak | Model Groq (bawaan `openai/gpt-oss-120b`) |
| `RAG_SERVICE_URL` | tidak | Alamat layanan RAG (bawaan `http://127.0.0.1:8001`) |
| `RAG_API_KEY` | ya | Kunci bersama antara Next.js dan layanan RAG |
| `RAG_COLLECTION` | tidak | Koleksi Chroma yang dipakai (bawaan `pedoman_debat_arel_multi`) |
| `ADMIN_REGISTRATION_SECRET` | tidak | Kode untuk mendaftarkan akun admin; tanpa ini registrasi admin dinonaktifkan |

**Layanan RAG dan skrip Python**

| Variabel | Keterangan |
|---|---|
| `RAG_API_KEY` | Harus sama dengan milik Next.js (`npm run dev` membacanya otomatis dari `.env.local`) |
| `CHROMA_DIR` | Lokasi database vektor (bawaan `chroma_data/` di root proyek) |
| `CHROMA_SOURCE_DOCUMENT` | File korpus untuk ingest, relatif terhadap `rag_service/data/` |
| `CHROMA_COLLECTION_NAME`, `CHROMA_EMBEDDING_MODEL`, `CHROMA_DISTANCE_METRIC`, `CHROMA_NORMALIZE_EMBEDDINGS`, `CHROMA_CHUNK_SIZE`, `CHROMA_CHUNK_OVERLAP` | Pengaturan koleksi saat ingest |
| `RETRIEVAL_QUERY_FILE`, `RETRIEVAL_CSV_FILE` | Berkas masukan dan keluaran `test_retrieval.py` |

Buat `SESSION_SECRET` dengan:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('base64url'))"
```

## Deploy

Next.js bisa di-deploy ke Netlify (`netlify.toml`). Layanan RAG adalah proses Python terpisah yang tidak bisa berjalan di Netlify, sehingga perlu di-hosting sendiri bersama `chroma_data/`; arahkan `RAG_SERVICE_URL` ke alamatnya. Database MySQL juga harus bisa diakses dari server deploy. Gunakan HTTPS di produksi.
