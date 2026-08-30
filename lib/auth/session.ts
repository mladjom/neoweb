import { createHash, randomBytes } from 'node:crypto';
import { cookies } from 'next/headers';

import {
  createSession,
  deleteSession,
  getSessionById,
  updateSessionLastUsed,
} from '@/lib/db/sessions';

const SESSION_COOKIE = 'neoweb_session';
const SESSION_DURATION_MS = 30 * 24 * 60 * 60 * 1000;

function generateSessionToken(): string {
  return randomBytes(32).toString('hex');
}

function hashSessionToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

function getSessionExpiry(): Date {
  return new Date(Date.now() + SESSION_DURATION_MS);
}


export async function createAuthSession(
  userId: string,
): Promise<void> {
  const token = generateSessionToken();
  const sessionId = hashSessionToken(token);
  const expiresAt = getSessionExpiry();

  await createSession({
    id: sessionId,
    userId,
    expiresAt,
  });

  const cookieStore = await cookies();

  cookieStore.set({
    name: SESSION_COOKIE,
    value: token,
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    expires: expiresAt,
    path: '/',
  });
}


export async function getAuthSession() {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;

  if (!token) {
    return null;
  }

  const sessionId = hashSessionToken(token);
  const session = await getSessionById(sessionId);

  if (!session) {
    return null;
  }

  if (session.expires_at <= new Date()) {
    await deleteSession(sessionId);
    return null;
  }

  await updateSessionLastUsed(sessionId);

  return session;
}


export async function destroyAuthSession(): Promise<void> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;

  if (token) {
    const sessionId = hashSessionToken(token);

    await deleteSession(sessionId);
  }

  cookieStore.delete(SESSION_COOKIE);
}