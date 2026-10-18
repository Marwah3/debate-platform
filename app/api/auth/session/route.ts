import { NextResponse } from 'next/server';
import { getAuthenticatedUser } from '@/lib/auth';

export async function GET() {
  const user = await getAuthenticatedUser();
  if (!user) return NextResponse.json({ authenticated: false, user: null });

  return NextResponse.json({
    authenticated: true,
    user: {
      id_user: user.id_user,
      username: user.nama,
      email: user.email,
      role: user.role,
      total_xp: user.total_xp,
      current_level: user.current_level,
    },
  });
}