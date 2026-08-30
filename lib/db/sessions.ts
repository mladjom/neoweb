import { db } from './client';
import type { SessionRow } from './types';

export async function getSessionById(
  id: string,
): Promise<SessionRow | null> {
  const result = await db.query<SessionRow>(
    `
      SELECT
        id,
        user_id,
        expires_at,
        created_at,
        last_used_at
      FROM sessions
      WHERE id = $1
    `,
    [id],
  );

  return result.rows[0] ?? null;
}


export async function createSession(params: {
  id: string;
  userId: string;
  expiresAt: Date;
}): Promise<SessionRow> {
  const result = await db.query<SessionRow>(
    `
      INSERT INTO sessions (
        id,
        user_id,
        expires_at
      )
      VALUES ($1, $2, $3)
      RETURNING
        id,
        user_id,
        expires_at,
        created_at,
        last_used_at
    `,
    [
      params.id,
      params.userId,
      params.expiresAt,
    ],
  );

  return result.rows[0];
}


export async function updateSessionLastUsed(
  id: string,
): Promise<SessionRow | null> {
  const result = await db.query<SessionRow>(
    `
      UPDATE sessions
      SET last_used_at = NOW()
      WHERE id = $1
      RETURNING
        id,
        user_id,
        expires_at,
        created_at,
        last_used_at
    `,
    [id],
  );

  return result.rows[0] ?? null;
}


export async function deleteSession(
  id: string,
): Promise<void> {
  await db.query(
    `
      DELETE FROM sessions
      WHERE id = $1
    `,
    [id],
  );
}


export async function deleteUserSessions(
  userId: string,
): Promise<void> {
  await db.query(
    `
      DELETE FROM sessions
      WHERE user_id = $1
    `,
    [userId],
  );
}


export async function deleteExpiredSessions(): Promise<void> {
  await db.query(
    `
      DELETE FROM sessions
      WHERE expires_at <= NOW()
    `,
  );
}