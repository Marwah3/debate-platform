import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getAuthenticatedUser } from '@/lib/auth';

export async function GET() {
  try {
    const user = await getAuthenticatedUser();
    if (!user) {
      return NextResponse.json({ error: 'Login diperlukan.' }, { status: 401 });
    }

    // Hitung persentase progress menuju level selanjutnya untuk komponen progress bar Tailwind
    const currentXp = user.total_xp || 0;
    const xpCurrentLevel = currentXp % 100; // Sisa XP di level sekarang
    const xpNextLevel = 100 - xpCurrentLevel; // Sisa XP yang dibutuhkan untuk naik level
    const progressPercentage = xpCurrentLevel; // Karena kelipatan per 100 XP, sisa poin langsung menjadi persen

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