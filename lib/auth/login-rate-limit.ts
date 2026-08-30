// In-memory, per-process lockout. Good enough for a single-instance
// deployment; argon2's own cost already throttles raw attempt speed,
// this just stops sustained retries against one identifier.

const WINDOW_MS = 15 * 60 * 1000;
const MAX_ATTEMPTS = 5;

type Entry = {
  count: number;
  resetAt: number;
};

const attempts = new Map<string, Entry>();

function normalize(identifier: string): string {
  return identifier.trim().toLowerCase();
}

export function isRateLimited(identifier: string): boolean {
  const entry = attempts.get(normalize(identifier));

  if (!entry) {
    return false;
  }

  if (Date.now() > entry.resetAt) {
    attempts.delete(normalize(identifier));
    return false;
  }

  return entry.count >= MAX_ATTEMPTS;
}

export function recordFailedAttempt(identifier: string): void {
  const key = normalize(identifier);
  const now = Date.now();
  const entry = attempts.get(key);

  if (!entry || now > entry.resetAt) {
    attempts.set(key, { count: 1, resetAt: now + WINDOW_MS });
    return;
  }

  entry.count += 1;
}

export function clearAttempts(identifier: string): void {
  attempts.delete(normalize(identifier));
}
