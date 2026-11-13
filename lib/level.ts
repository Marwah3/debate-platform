// lib/level.ts
// Sumber tunggal sistem level: batas XP, label, dan ambang kelayakan sparring/lomba.
// Dipakai oleh dasbor mahasiswa, panel admin, dan API (perhitungan current_level).

export interface LevelDefinition {
  level: number;
  minXp: number;
  icon: string;
  label: string;
}

export const LEVELS: readonly LevelDefinition[] = [
  { level: 1,  minXp: 0,    icon: '🌱', label: 'Pemula' },
  { level: 2,  minXp: 150,  icon: '📚', label: 'Debater Dasar' },
  { level: 3,  minXp: 400,  icon: '📚', label: 'Debater Menengah' },
  { level: 4,  minXp: 700,  icon: '📚', label: 'Debater Mahir' },
  { level: 5,  minXp: 1000, icon: '⚔️', label: 'Layak Sparring Offline' },
  { level: 6,  minXp: 1400, icon: '⚔️', label: 'Layak Sparring Offline' },
  { level: 7,  minXp: 1800, icon: '⚔️', label: 'Layak Sparring Offline' },
  { level: 8,  minXp: 2200, icon: '⚔️', label: 'Layak Sparring Offline' },
  { level: 9,  minXp: 2600, icon: '⚔️', label: 'Layak Sparring Offline' },
  { level: 10, minXp: 3000, icon: '🏆', label: 'Siap Lomba Offline' },
];

export const MAX_LEVEL = LEVELS[LEVELS.length - 1].level;

// Ambang kelayakan kegiatan offline
export const SPARRING_LEVEL = 5;
export const LOMBA_LEVEL = 10;

export function getLevelDefinition(level: number | null | undefined): LevelDefinition {
  const clamped = Math.min(MAX_LEVEL, Math.max(1, Math.floor(level ?? 1)));
  return LEVELS[clamped - 1];
}

export function getLevelFromXp(totalXp: number | null | undefined): number {
  const xp = totalXp ?? 0;
  let level = 1;
  for (const def of LEVELS) {
    if (xp >= def.minXp) level = def.level;
  }
  return level;
}

// Label lengkap dengan ikon, misal "🌱 Pemula"
export function getLevelBadge(level: number | null | undefined): string {
  const def = getLevelDefinition(level);
  return `${def.icon} ${def.label}`;
}

export function canSparringOffline(level: number | null | undefined): boolean {
  return (level ?? 1) >= SPARRING_LEVEL;
}

export function canLombaOffline(level: number | null | undefined): boolean {
  return (level ?? 1) >= LOMBA_LEVEL;
}

// Info progres XP untuk progress bar dasbor mahasiswa
export function getLevelProgress(totalXp: number | null | undefined) {
  const xp = totalXp ?? 0;
  const level = getLevelFromXp(xp);
  const current = getLevelDefinition(level);
  const isMax = level >= MAX_LEVEL;
  const nextTarget = isMax ? current.minXp : getLevelDefinition(level + 1).minXp;
  const percent = isMax
    ? 100
    : Math.min(100, Math.round((Math.max(0, xp - current.minXp) / (nextTarget - current.minXp)) * 100));
  return { level, badge: getLevelBadge(level), prevTarget: current.minXp, nextTarget, isMax, percent };
}
