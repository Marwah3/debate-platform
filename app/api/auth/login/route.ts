import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import bcrypt from 'bcrypt';
import { createSession, isSessionSecretConfigured } from '@/lib/auth';

export async function POST(request: Request) {
  try {
    const { username, password } = await request.json();

    if (!username || !password) {
      return NextResponse.json({ error: 'Username dan password wajib diisi' }, { status: 400 });
    }

    // 1. Cari user di MySQL berdasarkan kolom 'nama' atau 'email'
    const user = await prisma.users.findFirst({
      where: {
        OR: [
          { nama: username },
          { email: username }
        ]
      },
    });

    // 2. Jika user tidak ditemukan, TOLAK akses dan suruh mendaftar dahulu
    if (!user) {
      return NextResponse.json({ 
        error: 'Username belum terdaftar. Silakan lakukan registrasi akun terlebih dahulu.' 
      }, { status: 404 });
    }

    if (!isSessionSecretConfigured()) {
      return NextResponse.json({ error: 'SESSION_SECRET belum dikonfigurasi dengan benar.' }, { status: 503 });
    }

    const isBcryptHash = /^\$2[aby]\$/.test(user.password);
    const isPasswordValid = isBcryptHash
      ? await bcrypt.compare(password, user.password)
      : user.password === password;

    if (!isPasswordValid) {
      return NextResponse.json({ error: 'Password yang Anda masukkan salah' }, { status: 401 });
    }

    if (!isBcryptHash) {
      await prisma.users.update({
        where: { id_user: user.id_user },
        data: { password: await bcrypt.hash(password, 10) },
      });
    }

    await createSession(user.id_user);

    // Login Sukses! Kirim data sesi beserta ROLE asli ke frontend
    return NextResponse.json({
      success: true,
      message: 'Login Berhasil',
      user: {
        id_user: user.id_user,
        nama: user.nama,
        email: user.email,
        role: user.role, // role asli dari Prisma Enum / DB
        total_xp: user.total_xp,
        current_level: user.current_level
      },
    }, { status: 200 });

  } catch (error: any) {
    console.error("EROR API LOGIN:", error);
    return NextResponse.json({ error: 'Terjadi kesalahan pada sistem login internal' }, { status: 500 });
  }
}