import { createHmac, timingSafeEqual } from 'node:crypto';
import { cookies } from 'next/headers';
import { prisma } from '@/lib/prisma';

const SESSION_COOKIE = 'debate_session';
const SESSION_MAX_AGE = 60 * 60 * 24 * 7;

export function isSessionSecretConfigured() {
  return Boolean(process.env.SESSION_SECRET && process.env.SESSION_SECRET.length >= 32);
}

function sign(value: string) {
  return createHmac('sha256', process.env.SESSION_SECRET!).update(value).digest('base64url');
}

export async function createSession(userId: number) {
  if (!isSessionSecretConfigured()) {
    throw new Error('SESSION_SECRET harus dikonfigurasi dengan minimal 32 karakter.');
  }

  const expiresAt = Math.floor(Date.now() / 1000) + SESSION_MAX_AGE;
  const payload = `${userId}.${expiresAt}`;
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE, `${payload}.${sign(payload)}`, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: SESSION_MAX_AGE,
  });
}

export async function clearSession() {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE);
}

function getSessionUserId(token: string | undefined) {
  if (!token || !isSessionSecretConfigured()) return null;

  const [userIdText, expiresAtText, signature, extra] = token.split('.');
  if (!userIdText || !expiresAtText || !signature || extra !== undefined) return null;

  const payload = `${userIdText}.${expiresAtText}`;
  const expectedSignature = sign(payload);
  const provided = Buffer.from(signature);
  const expected = Buffer.from(expectedSignature);
  if (provided.length !== expected.length || !timingSafeEqual(provided, expected)) return null;

  const userId = Number(userIdText);
  const expiresAt = Number(expiresAtText);
  if (!Number.isSafeInteger(userId) || userId < 1 || !Number.isSafeInteger(expiresAt)) return null;
  if (expiresAt <= Math.floor(Date.now() / 1000)) return null;

  return userId;
}

export async function getAuthenticatedUser() {
  const cookieStore = await cookies();
  const userId = getSessionUserId(cookieStore.get(SESSION_COOKIE)?.value);
  if (!userId) return null;

  return prisma.users.findUnique({
    where: { id_user: userId },
    select: {
      id_user: true,
      nama: true,
      email: true,
      role: true,
      total_xp: true,
      current_level: true,
    },
  });
}

export async function getAdminUser() {
  const user = await getAuthenticatedUser();
  return user?.role === 'admin' ? user : null;
}