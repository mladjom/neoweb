import { db } from './client';
import type { SettingRow } from './types';

export const DEFAULT_LOCALE = 'en';

/*
 * --------------------------------------------------------------------------
 * Settings DB API
 *
 * Editable site copy (page-introduction paragraphs, etc.), stored as
 * generic key/value pairs rather than one column per model — see the
 * migration header for why. Public read paths should always fall back
 * to a sensible default when a key is missing (a fresh install before
 * the settings page has ever been visited, or a key that predates a
 * given locale's rows), never render blank.
 * --------------------------------------------------------------------------
 */

export async function getSetting(
  key: string,
  locale: string = DEFAULT_LOCALE,
): Promise<string | null> {
  const result = await db.query<{ value: string }>(
    `SELECT value FROM settings WHERE key = $1 AND locale = $2`,
    [key, locale],
  );

  return result.rows[0]?.value ?? null;
}

/**
 * Batch lookup for pages that need more than one key (e.g. Home's
 * headline + intro) — one round trip instead of N.
 */
export async function getSettings(
  keys: string[],
  locale: string = DEFAULT_LOCALE,
): Promise<Map<string, string>> {
  if (keys.length === 0) {
    return new Map();
  }

  const result = await db.query<{ key: string; value: string }>(
    `
      SELECT key, value
      FROM settings
      WHERE key = ANY($1)
        AND locale = $2
    `,
    [keys, locale],
  );

  return new Map(result.rows.map((row) => [row.key, row.value]));
}

/**
 * Every setting for a locale — the admin settings page's read path.
 */
export async function getAllSettings(
  locale: string = DEFAULT_LOCALE,
): Promise<SettingRow[]> {
  const result = await db.query<SettingRow>(
    `
      SELECT key, locale, value, updated_at
      FROM settings
      WHERE locale = $1
      ORDER BY key ASC
    `,
    [locale],
  );

  return result.rows;
}

/**
 * Upserts every entry in one transaction — the admin settings form
 * saves all keys at once, and a partial save (some keys written,
 * others not, on a mid-request failure) would be a confusing state
 * to leave the site in.
 */
export async function upsertSettings(
  entries: { key: string; value: string }[],
  locale: string = DEFAULT_LOCALE,
): Promise<void> {
  const client = await db.connect();

  try {
    await client.query('BEGIN');

    for (const entry of entries) {
      await client.query(
        `
          INSERT INTO settings (key, locale, value)
          VALUES ($1, $2, $3)
          ON CONFLICT (key, locale) DO UPDATE
          SET value = EXCLUDED.value, updated_at = NOW()
        `,
        [entry.key, locale, entry.value],
      );
    }

    await client.query('COMMIT');
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}
