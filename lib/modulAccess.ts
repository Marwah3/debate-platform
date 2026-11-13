import { prisma } from '@/lib/prisma';

type AccessUser = { id_user: number; role: string };

// Urutan bab yang kuisnya sudah lulus oleh user tertentu (dari log_kuis)
export async function getPassedUrutan(idUser: number): Promise<Set<number>> {
  const logs = await prisma.log_kuis.findMany({
    where: { id_user: idUser, is_lulus: true },
    select: { moduls: { select: { urutan: true } } },
  });
  return new Set(
    logs.map((log) => log.moduls.urutan).filter((urutan): urutan is number => urutan != null)
  );
}

// Aturan unlock per mahasiswa:
// - Bab urutan 1 selalu terbuka.
// - Bab urutan N > 1 terbuka hanya jika kuis bab urutan N-1 sudah lulus oleh user ini.
// Kolom moduls.status_lock TIDAK dipakai untuk keputusan akses.
export function isUrutanUnlocked(urutan: number | null, passedUrutan: Set<number>) {
  if (urutan === 1) return true;
  if (urutan == null || urutan < 1) return false;
  return passedUrutan.has(urutan - 1);
}

// Admin selalu boleh mengakses untuk keperluan pratinjau materi
export async function canAccessModul(user: AccessUser, modul: { urutan: number | null }) {
  if (user.role === 'admin' || modul.urutan === 1) return true;
  return isUrutanUnlocked(modul.urutan, await getPassedUrutan(user.id_user));
}
