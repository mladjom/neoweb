import { randomBytes } from 'crypto';

import argon2 from 'argon2';

export async function hashPassword(
  password: string,
): Promise<string> {
  return argon2.hash(password, {
    type: argon2.argon2id,
  });
}


export async function verifyPassword(
  password: string,
  passwordHash: string,
): Promise<boolean> {
  return argon2.verify(passwordHash, password);
}


// A hash of a value nobody will ever type, generated once per
// process and reused — never tied to a real account.
let dummyHash: Promise<string> | undefined;

function getDummyHash(): Promise<string> {
  if (!dummyHash) {
    dummyHash = hashPassword(randomBytes(32).toString('hex'));
  }

  return dummyHash;
}

/**
 * Same cost as verifyPassword() whether or not a real hash exists,
 * so a login attempt for a nonexistent identifier takes as long as
 * one for a real account with the wrong password — otherwise the
 * two are distinguishable by response time alone.
 */
export async function verifyPasswordTimingSafe(
  password: string,
  passwordHash: string | null,
): Promise<boolean> {
  if (passwordHash === null) {
    await verifyPassword(password, await getDummyHash());
    return false;
  }

  return verifyPassword(password, passwordHash);
}