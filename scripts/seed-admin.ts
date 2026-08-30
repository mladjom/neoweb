/*
 * ============================================================
 * neoweb admin bootstrap
 *
 * Creates the single admin user from ADMIN_* env vars. Intended
 * for a fresh install with no content — run the migrations,
 * run this script, and skip db/seeds/*_development.sql entirely
 * to end up with a clean instance containing just one admin
 * account.
 *
 * Safe to re-run: if a user with ADMIN_USERNAME already exists,
 * it's left untouched (including its password) and the script
 * exits without changes. It's a bootstrap step, not a password
 * reset tool.
 *
 * loadEnvConfig() must run before lib/db/client.ts is imported,
 * since that module reads process.env.DATABASE_URL at import
 * time — static imports are hoisted above this call, so the db
 * layer is loaded dynamically, after env vars are in place.
 * ============================================================
 */

import path from 'node:path';

import { loadEnvConfig } from '@next/env';

loadEnvConfig(path.join(process.cwd()));

function requireEnv(name: string): string {
  const value = process.env[name];

  if (!value) {
    console.error(`Missing required env var: ${name}`);
    process.exit(1);
  }

  return value;
}

async function main(): Promise<void> {
  const username = requireEnv('ADMIN_USERNAME');
  const displayName = requireEnv('ADMIN_DISPLAY_NAME');
  const email = requireEnv('ADMIN_EMAIL');
  const password = requireEnv('ADMIN_PASSWORD');

  const { db } = await import('../lib/db/client');
  const { getUserByUsername, createUser } = await import('../lib/db/users');
  const { hashPassword } = await import('../lib/auth/password');

  const existing = await getUserByUsername(username);

  if (existing) {
    console.log(`User "${username}" already exists — nothing to do.`);
    await db.end();
    return;
  }

  const passwordHash = await hashPassword(password);

  await createUser({
    username,
    displayName,
    email,
    passwordHash,
    role: 'admin',
  });

  console.log(`Admin user "${username}" created.`);

  await db.end();
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
