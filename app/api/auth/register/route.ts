import { NextResponse } from 'next/server';
import { timingSafeEqual } from 'node:crypto';
import { prisma } from '@/lib/prisma';
import bcrypt from 'bcrypt';

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { username, email, password } = body;
    const requestedRole = body.role ?? 'user';

    // 1. Validasi input
    if (!username || !email || !password) {
      return NextResponse.json(
        { message: 'Semua field wajib diisi!' },
        { status: 400 }
      );
    }

    if (requestedRole !== 'user' && requestedRole !== 'admin') {
      return NextResponse.json({ message: 'Jenis akun tidak valid.' }, { status: 400 });
    }

    let role: 'user' | 'admin' = 'user';
    if (requestedRole === 'admin') {
      const expectedToken = process.env.ADMIN_REGISTRATION_SECRET;
      const providedToken = typeof body.adminRegistrationCode === 'string'
        ? body.adminRegistrationCode
        : '';

      if (!expectedToken || Buffer.byteLength(expectedToken, 'utf8') < 32) {
        return NextResponse.json(
          { message: 'Registrasi admin belum dikonfigurasi.' },
          { status: 503 }
        );
      }

      const expectedBuffer = Buffer.from(expectedToken, 'utf8');
      const providedBuffer = Buffer.from(providedToken, 'utf8');
      if (
        providedBuffer.length !== expectedBuffer.length ||
        !timingSafeEqual(providedBuffer, expectedBuffer)
      ) {
        return NextResponse.json(
          { message: 'Kode Token Admin tidak valid.' },
          { status: 403 }
        );
      }

      role = 'admin';
    }

    const cleanEmail = email.trim().toLowerCase();
    const cleanName = username.trim();

    // 2. Cek apakah email atau nama sudah terdaftar
    const existingUser = await prisma.users.findFirst({
      where: {
        OR: [
          { email: cleanEmail },
          { nama: cleanName },
        ],
      },
    });

    if (existingUser) {
      return NextResponse.json(
        { message: 'Nama/Username atau Email sudah terdaftar!' },
        { status: 400 }
      );
    }

    // 3. Hashing Password
    const hashedPassword = await bcrypt.hash(password, 10);

    // 4. Admin hanya dapat dibuat setelah token registrasi divalidasi.
    const newUser = await prisma.users.create({
      data: {
        nama: cleanName,
        email: cleanEmail,
        password: hashedPassword,
        role,
        total_xp: 0,
      },
    });

    return NextResponse.json({
      success: true,
      message: 'Registrasi berhasil! Silakan login.',
      user: { 
        id_user: newUser.id_user, 
        nama: newUser.nama, 
        email: newUser.email, 
        role: newUser.role 
      },
    }, { status: 201 });

  } catch (error: any) {
    console.error('❌ ERROR DETAIL REGISTER:', error);

    return NextResponse.json(
      { message: error?.message || 'Terjadi kesalahan sistem internal server' },
      { status: 500 }
    );
  }
}