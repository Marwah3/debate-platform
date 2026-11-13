import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getAuthenticatedUser } from '@/lib/auth';
import { getLevelProgress } from '@/lib/level';

export async function GET() {
  try {
    const user = await getAuthenticatedUser();
    if (!user) {
      return NextResponse.json({ error: 'Login diperlukan.' }, { status: 401 });
    }

    // Hitung progress menuju level selanjutnya berdasarkan batas XP di lib/level.ts
    const currentXp = user.total_xp || 0;
    const progress = getLevelProgress(currentXp);
    const xpCurrentLevel = currentXp - progress.prevTarget; // XP yang sudah dikumpulkan di level sekarang
    const xpNextLevel = progress.isMax ? 0 : progress.nextTarget - currentXp; // Sisa XP untuk naik level
    const progressPercentage = progress.percent;

    return NextResponse.json({
      success: true,
      data: {
        id_user: user.id_user,
        nama: user.nama,
        email: user.email,
        current_level: user.current_level,
        total_xp: user.total_xp,
        xp_current_level: xpCurrentLevel,
        xp_next_level: xpNextLevel,
        progress_percentage: progressPercentage
      }
    }, { status: 200 });

  } catch (error: any) {
    console.error("❌ GAGAL GET API USER GAMIFIKASI:", error.message || error);
    return NextResponse.json({ error: 'Gagal memuat status kompetensi user' }, { status: 500 });
  }
}