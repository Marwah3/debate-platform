export interface ModuleMaterial {
  id_modul: number;
  judul: string;
  urutan: number | null;
  konten_materi: string | null;
}

interface ContextChunk {
  module: ModuleMaterial;
  text: string;
  terms: Map<string, number>;
  score: number;
}

const CHUNK_SIZE = 900;
const CHUNK_OVERLAP = 120;
const MAX_CONTEXT_CHUNKS = 5;
const STOP_WORDS = new Set([
  'adalah', 'agar', 'akan', 'atau', 'bagi', 'bahwa', 'belum', 'bisa', 'dalam',
  'dan', 'dapat', 'dari', 'dengan', 'dia', 'ini', 'itu', 'juga', 'karena',
  'kami', 'kamu', 'ke', 'ketika', 'lebih', 'mereka', 'oleh', 'pada', 'para',
  'saat', 'saya', 'sebagai', 'sebuah', 'secara', 'sudah', 'tidak', 'untuk',
  'yang',
]);

function tokenize(text: string) {
  return (text.toLocaleLowerCase('id').match(/[\p{L}\p{N}]{3,}/gu) ?? [])
    .filter((term) => !STOP_WORDS.has(term));
}

function splitIntoChunks(text: string) {
  const chunks: string[] = [];
  let start = 0;

  while (start < text.length) {
    let end = Math.min(start + CHUNK_SIZE, text.length);

    if (end < text.length) {
      const boundaries = [
        text.lastIndexOf('\n\n', end),
        text.lastIndexOf('\n', end),
        text.lastIndexOf('. ', end),
        text.lastIndexOf(' ', end),
      ];
      const boundary = Math.max(...boundaries);
      if (boundary > start + CHUNK_SIZE * 0.6) end = boundary + 1;
    }

    const chunk = text.slice(start, end).trim();
    if (chunk) chunks.push(chunk);
    start = Math.max(end - CHUNK_OVERLAP, start + 1);
  }

  return chunks;
}

function countTerms(text: string) {
  const counts = new Map<string, number>();
  for (const term of tokenize(text)) counts.set(term, (counts.get(term) ?? 0) + 1);
  return counts;
}

export function buildModuleContext(modules: ModuleMaterial[], query: string) {
  const queryTerms = new Set(tokenize(query));
  if (queryTerms.size === 0) return '';

  const chunks: ContextChunk[] = modules.flatMap((module) => {
    if (!module.konten_materi?.trim()) return [];

    return splitIntoChunks(module.konten_materi).map((text) => ({
      module,
      text,
      terms: countTerms(`${module.judul} ${text}`),
      score: 0,
    }));
  });

  if (chunks.length === 0) return '';

  for (const term of queryTerms) {
    const documentFrequency = chunks.reduce((count, chunk) => count + Number(chunk.terms.has(term)), 0);
    if (documentFrequency === 0) continue;

    const inverseFrequency = Math.log(1 + (chunks.length - documentFrequency + 0.5) / (documentFrequency + 0.5));
    for (const chunk of chunks) {
      const termFrequency = chunk.terms.get(term) ?? 0;
      if (termFrequency > 0) chunk.score += (1 + Math.log(termFrequency)) * inverseFrequency;
    }
  }

  return chunks
    .filter((chunk) => chunk.score > 0)
    .sort((a, b) => b.score - a.score || (a.module.urutan ?? a.module.id_modul) - (b.module.urutan ?? b.module.id_modul))
    .slice(0, MAX_CONTEXT_CHUNKS)
    .map(({ module, text }) => `Modul ${module.urutan ?? module.id_modul}: ${module.judul}\n${text}`)
    .join('\n\n---\n\n');
}