// scripts/dev.mjs
// Menjalankan layanan RAG (Chroma, FastAPI) dan Next.js dev server sekaligus,
// sehingga AI Evaluator langsung memakai RAG tanpa membuka terminal kedua.
// Pakai: npm run dev   (hanya Next.js: npm run dev:next, hanya RAG: npm run dev:rag)

import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const require = createRequire(path.join(root, 'package.json'));

// Muat .env.local / .env dengan aturan prioritas yang sama seperti Next.js
const { loadEnvConfig } = require('@next/env');
loadEnvConfig(root, true, { info: () => {}, error: console.error });

const mode = process.argv[2] ?? 'all'; // all | rag
const children = [];
let shuttingDown = false;

function prefixOutput(stream, label, target) {
  let buffer = '';
  stream.on('data', (chunk) => {
    buffer += chunk.toString();
    const lines = buffer.split(/\r?\n/);
    buffer = lines.pop() ?? '';
    for (const line of lines) {
      // Lewati progress bar pemuatan model sentence-transformers agar log tetap bersih
      if (line.includes('Loading weights') || line.trim() === '') continue;
      target.write(`${label} ${line}\n`);
    }
  });
}

// critical = true: jika proses ini berhenti, semua proses ikut dihentikan (Next.js).
// critical = false: cukup beri peringatan; Next.js tetap jalan dengan evaluator mode fallback (RAG).
function run(label, command, args, { env = process.env, critical = true } = {}) {
  const child = spawn(command, args, { cwd: root, env, stdio: ['inherit', 'pipe', 'pipe'] });
  prefixOutput(child.stdout, label, process.stdout);
  prefixOutput(child.stderr, label, process.stderr);
  child.on('exit', (code) => {
    if (shuttingDown) return;
    if (!critical) {
      console.warn(`${label} berhenti (kode ${code}). AI Evaluator akan memakai mode fallback sampai layanan dinyalakan lagi.`);
      if (mode === 'rag') shutdown(code ?? 1);
      return;
    }
    console.log(`${label} berhenti (kode ${code}). Menghentikan proses lain...`);
    shutdown(code ?? 1);
  });
  children.push(child);
  return child;
}

function shutdown(code = 0) {
  shuttingDown = true;
  for (const child of children) {
    if (child.exitCode === null) child.kill();
  }
  process.exit(code);
}

process.on('SIGINT', () => shutdown(0));
process.on('SIGTERM', () => shutdown(0));

async function isRagHealthy(serviceUrl, attempts = 1) {
  for (let i = 0; i < attempts; i++) {
    try {
      const res = await fetch(`${serviceUrl}/health`, { signal: AbortSignal.timeout(5000) });
      if (res.ok) return true;
    } catch {
      // Layanan belum hidup atau sedang sibuk; coba lagi
    }
    if (i < attempts - 1) await new Promise((resolve) => setTimeout(resolve, 1000));
  }
  return false;
}

async function startRag() {
  const serviceUrl = (process.env.RAG_SERVICE_URL || 'http://127.0.0.1:8001').replace(/\/$/, '');
  const url = new URL(serviceUrl);

  // RAG di server lain (deployment) tidak dijalankan dari sini
  if (!['127.0.0.1', 'localhost'].includes(url.hostname)) {
    console.log(`[rag] RAG_SERVICE_URL mengarah ke ${url.host}; layanan lokal tidak dijalankan.`);
    return;
  }
  if (!process.env.RAG_API_KEY) {
    console.warn('[rag] RAG_API_KEY belum diisi di .env.local; evaluator akan memakai mode fallback.');
    return;
  }
  if (await isRagHealthy(serviceUrl, 3)) {
    console.log(`[rag] Layanan RAG sudah berjalan di ${serviceUrl}, memakai yang ada.`);
    return;
  }

  const python = process.platform === 'win32'
    ? path.join(root, '.venv', 'Scripts', 'python.exe')
    : path.join(root, '.venv', 'bin', 'python');
  if (!existsSync(python)) {
    console.warn(`[rag] Python virtualenv tidak ditemukan di ${python}; evaluator akan memakai mode fallback.`);
    return;
  }

  console.log(`[rag] Menyalakan layanan RAG di ${serviceUrl} ...`);
  const ragChild = run('[rag]', python, [
    '-m', 'uvicorn', 'rag_service.app:app',
    '--host', url.hostname, '--port', url.port || '8001',
  ], { env: { ...process.env, PYTHONUNBUFFERED: '1' }, critical: false });

  // Tunggu sampai /health siap (memuat model embedding bisa ~1 menit)
  for (let i = 0; i < 180 && !shuttingDown && ragChild.exitCode === null; i++) {
    if (await isRagHealthy(serviceUrl)) {
      console.log('[rag] Siap. AI Evaluator akan memakai RAG + Groq.');
      return;
    }
    await new Promise((resolve) => setTimeout(resolve, 1000));
  }
  if (ragChild.exitCode === null && !shuttingDown) {
    console.warn('[rag] Layanan belum siap setelah 3 menit; cek log [rag] di atas.');
  }
}

if (mode !== 'rag') {
  run('[next]', process.execPath, [path.join(root, 'node_modules', 'next', 'dist', 'bin', 'next'), 'dev']);
}
await startRag();
