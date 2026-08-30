import { db } from './client';
import type { UserRow, UserRole } from './types';

export async function getUserById(id: string): Promise<UserRow | null> {
  const result = await db.query<UserRow>(
    `
      SELECT
        id,
        username,
        display_name,
        email,
        password_hash,
        role,
        created_at,
        updated_at
      FROM users
      WHERE id = $1
    `,
    [id],
  );

  return result.rows[0] ?? null;
}


export async function getUserByUsername(
  username: string,
): Promise<UserRow | null> {
  const result = await db.query<UserRow>(
    `
      SELECT
        id,
        username,
        display_name,
        email,
        password_hash,
        role,
        created_at,
        updated_at
      FROM users
      WHERE username = $1
    `,
    [username],
  );

  return result.rows[0] ?? null;
}


export async function getUserByEmail(
  email: string,
): Promise<UserRow | null> {
  const result = await db.query<UserRow>(
    `
      SELECT
        id,
        username,
        display_name,
        email,
        password_hash,
        role,
        created_at,
        updated_at
      FROM users
      WHERE email = $1
    `,
    [email],
  );

  return result.rows[0] ?? null;
}


export async function createUser(params: {
  username: string;
  displayName: string;
  email: string;
  passwordHash: string;
  role?: UserRole;
}): Promise<UserRow> {
  const result = await db.query<UserRow>(
    `
      INSERT INTO users (
        username,
        display_name,
        email,
        password_hash,
        role
      )
      VALUES ($1, $2, $3, $4, $5)
      RETURNING
        id,
        username,
        display_name,
        email,
        password_hash,
        role,
        created_at,
        updated_at
    `,
    [
      params.username,
      params.displayName,
      params.email,
      params.passwordHash,
      params.role ?? 'author',
    ],
  );

  return result.rows[0];
}
