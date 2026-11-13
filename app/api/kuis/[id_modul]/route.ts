import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getAuthenticatedUser } from '@/lib/auth';
import { canAccessModul } from '@/lib/modulAccess';
import { getLevelFromXp } from '@/lib/level';


// 1. MENGAMBIL DAFTAR SOAL KUIS (GET)
export async function GET(
  request: Request,
  { params }: { params: Promise<{ id_modul: string }> }
) {
  try {
    const unwrappedParams = await params;
    const idModulNum = Number(unwrappedParams?.id_modul);

    const user = await getAuthenticatedUser();
    if (!user) return NextResponse.json({ error: 'Login diperlukan.' }, { status: 401 });
    if (!Number.isInteger(idModulNum) || idModulNum < 1) {
      return NextResponse.json({ error: 'ID Modul tidak valid.' }, { status: 400 });
    }

    const currentModule = await prisma.moduls.findUnique({ where: { id_modul: idModulNum } });
    if (!currentModule) return NextResponse.json({ error: 'Modul tidak ditemukan.' }, { status: 404 });
    if (!(await canAccessModul(user, currentModule))) {
      return NextResponse.json({ error: 'Modul ini masih terkunci.' }, { status: 403 });
    }

    // Ambil semua bank soal kuis yang terikat dengan ID Modul ini
    const bankSoal = await prisma.quizzes.findMany({
      where: { id_modul: idModulNum },
      select: { id_quiz: true, id_modul: true, pertanyaan: true },
    });

    return NextResponse.json({ success: true, data: bankSoal }, { status: 200 });
  } catch (error: any) {
    console.error("❌ GAGAL GET BANK SOAL KUIS:", error.message || error);
    return NextResponse.json({ error: 'Gagal memuat bank soal kuis dari database' }, { status: 500 });
  }
}

// 2. PROSES EVALUASI SKOR, XP, LEVEL, UNLOCK MODUL, DAN LOG (POST)
export async function POST(
  request: Request,
  { params }: { params: Promise<{ id_modul: string }> }
) {
  try {
    const unwrappedParams = await params;
    const idModulNum = Number(unwrappedParams?.id_modul);
    
    const user = await getAuthenticatedUser();
    if (!user) return NextResponse.json({ error: 'Login diperlukan.' }, { status: 401 });
    if (!Number.isInteger(idModulNum) || idModulNum < 1) {
      return NextResponse.json({ error: 'ID Modul tidak valid.' }, { status: 400 });
    }

    const currentModule = await prisma.moduls.findUnique({ where: { id_modul: idModulNum } });
    if (!currentModule) return NextResponse.json({ error: 'Modul tidak ditemukan.' }, { status: 404 });
    if (!(await canAccessModul(user, currentModule))) {
      return NextResponse.json({ error: 'Modul ini masih terkunci.' }, { status: 403 });
    }

    const body = await request.json() as { jawaban?: unknown };
    if (!Array.isArray(body.jawaban)) {
      return NextResponse.json({ error: 'Daftar jawaban tidak valid.' }, { status: 400 });
    }

    const questions = await prisma.quizzes.findMany({
      where: { id_modul: idModulNum },
      select: { id_quiz: true, pertanyaan: true, kunci_jawaban: true },
    });
    if (questions.length === 0) {
      return NextResponse.json({ error: 'Kuis untuk modul ini belum tersedia.' }, { status: 404 });
    }

    const questionIds = new Set(questions.map((question) => question.id_quiz));
    const answers = new Map<number, string>();
    for (const entry of body.jawaban as unknown[]) {
      if (!entry || typeof entry !== 'object') {
        return NextResponse.json({ error: 'Format jawaban tidak valid.' }, { status: 400 });
      }
      const answer = entry as { kuisId?: unknown; jawabanUser?: unknown };
      const questionId = Number(answer.kuisId);
      if (!Number.isInteger(questionId) || !questionIds.has(questionId) || answers.has(questionId) || typeof answer.jawabanUser !== 'string') {
        return NextResponse.json({ error: 'Jawaban mengandung ID soal duplikat atau tidak valid.' }, { status: 400 });
      }
      answers.set(questionId, answer.jawabanUser.trim().toUpperCase());
    }
    if (answers.size !== questions.length) {
      return NextResponse.json({ error: 'Semua soal wajib dijawab tepat satu kali.' }, { status: 400 });
    }

    const results = questions.map((question) => {
      const correctAnswer = question.kunci_jawaban.trim().toUpperCase();
      const selectedAnswer = answers.get(question.id_quiz) || '';
      const options = question.pertanyaan.split('|').slice(1).map((option) => option.trim().charAt(0).toUpperCase());
      if (!options.includes(selectedAnswer)) throw new Error(`Pilihan soal ${question.id_quiz} tidak valid.`);
      return { kuisId: question.id_quiz, isCorrect: selectedAnswer === correctAnswer, correctAnswer };
    });
    const skorNum = Math.round((results.filter((result) => result.isCorrect).length / questions.length) * 100);
    const isLulus = skorNum >= 70;
    const userIdNum = user.id_user;

    const xpBonus = await prisma.$transaction(async (transaction) => {
      await transaction.$queryRaw`SELECT id_user FROM users WHERE id_user = ${userIdNum} FOR UPDATE`;
      const previousPass = await transaction.log_kuis.findFirst({
        where: { id_user: userIdNum, id_modul: idModulNum, is_lulus: true },
        select: { id_log: true },
      });
      const earnedXp = isLulus && !previousPass ? 50 : 0;

      await transaction.log_kuis.create({
        data: {
          id_user: userIdNum,
          id_modul: idModulNum,
          nilai: skorNum,
          is_lulus: isLulus,
          xp_diperoleh: earnedXp,
        },
      });

      // Unlock bab berikutnya kini per user via log_kuis (lihat lib/modulAccess.ts),
      // tidak lagi mengubah moduls.status_lock secara global.

      if (earnedXp > 0) {
        const updatedUser = await transaction.users.update({
          where: { id_user: userIdNum },
          data: { total_xp: { increment: earnedXp } },
          select: { total_xp: true },
        });
        await transaction.users.update({
          where: { id_user: userIdNum },
          data: { current_level: getLevelFromXp(updatedUser.total_xp) },
        });
      }
      return earnedXp;
    });

    return NextResponse.json({
      success: true,
      score: skorNum,
      is_lulus: isLulus,
      xp_diperoleh: xpBonus,
      is_repeat: isLulus && xpBonus === 0,
      results,
    });

  } catch (error: any) {
    console.error("❌ GAGAL MEMPROSES POST UNLOCK KUIS:", error.message || error);
    return NextResponse.json({ error: 'Terjadi kesalahan sistem sinkronisasi backend' }, { status: 500 });
  }
}