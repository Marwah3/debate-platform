import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getAuthenticatedUser } from '@/lib/auth';
import { canAccessModul } from '@/lib/modulAccess';

// [GET] Mengambil Detail 1 Modul Berdasarkan ID (/api/modul/[id])
export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getAuthenticatedUser();
    if (!user) return NextResponse.json({ error: 'Login diperlukan.' }, { status: 401 });

    const unwrappedParams = await params;
    const id_modul = Number(unwrappedParams.id);

    if (isNaN(id_modul)) {
      return NextResponse.json(
        { success: false, error: 'ID Modul tidak valid' },
        { status: 400 }
      );
    }

    // Ambil data modul beserta kuisnya
    const modul = await prisma.moduls.findUnique({
      where: { id_modul: id_modul },
    });

    if (!modul) {
      return NextResponse.json(
        { success: false, error: 'Materi modul tidak ditemukan' },
        { status: 404 }
      );
    }

    // Tolak akses langsung lewat URL ke bab yang masih terkunci untuk user ini
    if (!(await canAccessModul(user, modul))) {
      return NextResponse.json(
        { success: false, error: 'Modul ini masih terkunci. Selesaikan kuis bab sebelumnya terlebih dahulu.' },
        { status: 403 }
      );
    }

    // Cek status pengerjaan kuis dari tabel log_kuis
    let isCompleted = false;
    if (user.role !== 'admin') {
      const userLog = await prisma.log_kuis.findFirst({
        where: {
          id_user: user.id_user,
          id_modul: id_modul,
          is_lulus: true,
        },
      });
      isCompleted = !!userLog;
    }

    return NextResponse.json({
      success: true,
      data: {
        ...modul,
        is_completed: isCompleted,
      },
    }, { status: 200 });
  } catch (error: any) {
    console.error("❌ ERROR GET DETAIL MODUL BY ID:", error.message || error);
    return NextResponse.json(
      { success: false, error: 'Terjadi kesalahan internal server' },
      { status: 500 }
    );
  }
}