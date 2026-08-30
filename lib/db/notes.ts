import { db } from './client';
import type { ContentStatus, NoteRow, RelationItem } from './types';

export async function getNoteById(
  id: string,
): Promise<NoteRow | null> {
  const result = await db.query<NoteRow>(
    `
      SELECT
        id,
        author_id,
        title,
        slug,
        content,
        status,
        published_at,
        created_at,
        updated_at,
        deleted_at
      FROM notes
      WHERE id = $1
    `,
    [id],
  );

  return result.rows[0] ?? null;
}


export async function getNoteBySlug(
  slug: string,
): Promise<NoteRow | null> {
  const result = await db.query<NoteRow>(
    `
      SELECT
        id,
        author_id,
        title,
        slug,
        content,
        status,
        published_at,
        created_at,
        updated_at,
        deleted_at
      FROM notes
      WHERE slug = $1
    `,
    [slug],
  );

  return result.rows[0] ?? null;
}


// Public-facing lookup — see getPublishedArticleBySlug in articles.ts for
// why the site's detail page must use this, not the unfiltered version.
export async function getPublishedNoteBySlug(
  slug: string,
): Promise<NoteRow | null> {
  const result = await db.query<NoteRow>(
    `
      SELECT
        id,
        author_id,
        title,
        slug,
        content,
        status,
        published_at,
        created_at,
        updated_at,
        deleted_at
      FROM notes
      WHERE slug = $1
        AND status = 'published'
        AND deleted_at IS NULL
    `,
    [slug],
  );

  return result.rows[0] ?? null;
}


export async function listPublishedNotes(
  limit = 20,
  offset = 0,
): Promise<NoteRow[]> {
  const result = await db.query<NoteRow>(
    `
      SELECT
        id,
        author_id,
        title,
        slug,
        content,
        status,
        published_at,
        created_at,
        updated_at,
        deleted_at
      FROM notes
      WHERE status = 'published'
      ORDER BY published_at DESC
      LIMIT $1
      OFFSET $2
    `,
    [limit, offset],
  );

  return result.rows;
}


export async function listNotes(
  limit = 20,
  offset = 0,
): Promise<NoteRow[]> {
  const result = await db.query<NoteRow>(
    `
      SELECT
        id,
        author_id,
        title,
        slug,
        content,
        status,
        published_at,
        created_at,
        updated_at,
        deleted_at
      FROM notes
      WHERE deleted_at IS NULL
      ORDER BY created_at DESC
      LIMIT $1
      OFFSET $2
    `,
    [limit, offset],
  );

  return result.rows;
}

export async function countNotes(): Promise<number> {
  const result = await db.query<{ count: number }>(
    `SELECT COUNT(*)::int AS count FROM notes WHERE deleted_at IS NULL`,
  );

  return result.rows[0].count;
}

/**
 * Every note regardless of deleted_at — the "All" tab. Distinct
 * from listNotes() (active-only) and listDeletedNotes()
 * (trashed-only) so no call site can accidentally leak trashed
 * notes into a public-facing query.
 */
export async function listAllNotes(
  limit = 50,
  offset = 0,
): Promise<NoteRow[]> {
  const result = await db.query<NoteRow>(
    `
      SELECT
        id,
        author_id,
        title,
        slug,
        content,
        status,
        published_at,
        created_at,
        updated_at,
        deleted_at
      FROM notes
      ORDER BY created_at DESC
      LIMIT $1
      OFFSET $2
    `,
    [limit, offset],
  );

  return result.rows;
}

export async function listDeletedNotes(
  limit = 50,
  offset = 0,
): Promise<NoteRow[]> {
  const result = await db.query<NoteRow>(
    `
      SELECT
        id,
        author_id,
        title,
        slug,
        content,
        status,
        published_at,
        created_at,
        updated_at,
        deleted_at
      FROM notes
      WHERE deleted_at IS NOT NULL
      ORDER BY deleted_at DESC
      LIMIT $1
      OFFSET $2
    `,
    [limit, offset],
  );

  return result.rows;
}

export class RestoreConflictError extends Error {}

export async function softDeleteNote(id: string): Promise<NoteRow | null> {
  const result = await db.query<NoteRow>(
    `
      UPDATE notes
      SET deleted_at = NOW(), updated_at = NOW()
      WHERE id = $1
        AND deleted_at IS NULL
      RETURNING *
    `,
    [id],
  );

  return result.rows[0] ?? null;
}

/**
 * Restore checks slug availability against ACTIVE rows only,
 * using the same predicate as the partial unique index
 * (notes_slug_unique_active) — mirrors restoreProject().
 */
export async function restoreNote(id: string): Promise<NoteRow> {
  const client = await db.connect();

  try {
    await client.query('BEGIN');

    const existingResult = await client.query<NoteRow>(
      `SELECT * FROM notes WHERE id = $1 AND deleted_at IS NOT NULL FOR UPDATE`,
      [id],
    );

    const existing = existingResult.rows[0];

    if (!existing) {
      throw new Error('Note not found or not deleted');
    }

    const conflictResult = await client.query<{ id: string }>(
      `
        SELECT id FROM notes
        WHERE slug = $1
          AND deleted_at IS NULL
          AND id != $2
      `,
      [existing.slug, id],
    );

    if (conflictResult.rows.length > 0) {
      await client.query('ROLLBACK');
      throw new RestoreConflictError(existing.slug);
    }

    const restoreResult = await client.query<NoteRow>(
      `
        UPDATE notes
        SET deleted_at = NULL, updated_at = NOW()
        WHERE id = $1
        RETURNING *
      `,
      [id],
    );

    await client.query('COMMIT');

    return restoreResult.rows[0];
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

/**
 * Hard delete cascades project_notes/article_notes relation rows
 * via ON DELETE CASCADE — the related entities are untouched.
 */
export async function hardDeleteNote(id: string): Promise<boolean> {
  const result = await db.query(
    `DELETE FROM notes WHERE id = $1`,
    [id],
  );

  return (result.rowCount ?? 0) > 0;
}


export async function createNote(params: {
  authorId: string;
  title: string;
  slug: string;
  content?: string;
  status?: ContentStatus;
  publishedAt?: Date | null;
}): Promise<NoteRow> {
  const result = await db.query<NoteRow>(
    `
      INSERT INTO notes (
        author_id,
        title,
        slug,
        content,
        status,
        published_at
      )
      VALUES ($1, $2, $3, $4, $5, $6)
      RETURNING
        id,
        author_id,
        title,
        slug,
        content,
        status,
        published_at,
        created_at,
        updated_at,
        deleted_at
    `,
    [
      params.authorId,
      params.title,
      params.slug,
      params.content ?? '',
      params.status ?? 'draft',
      params.publishedAt ?? null,
    ],
  );

  return result.rows[0];
}


export async function updateNote(
  id: string,
  params: {
    title?: string;
    slug?: string;
    content?: string;
    status?: ContentStatus;
    publishedAt?: Date | null;
  },
): Promise<NoteRow | null> {
  const result = await db.query<NoteRow>(
    `
      UPDATE notes
      SET
        title = COALESCE($2, title),
        slug = COALESCE($3, slug),
        content = COALESCE($4, content),
        status = COALESCE($5, status),
        published_at = COALESCE($6, published_at),
        updated_at = NOW()
      WHERE id = $1
      RETURNING
        id,
        author_id,
        title,
        slug,
        content,
        status,
        published_at,
        created_at,
        updated_at,
        deleted_at
    `,
    [
      id,
      params.title ?? null,
      params.slug ?? null,
      params.content ?? null,
      params.status ?? null,
      params.publishedAt ?? null,
    ],
  );

  return result.rows[0] ?? null;
}


export async function publishNote(
  id: string,
  publishedAt = new Date(),
): Promise<NoteRow | null> {
  const result = await db.query<NoteRow>(
    `
      UPDATE notes
      SET
        status = 'published',
        published_at = $2,
        updated_at = NOW()
      WHERE id = $1
      RETURNING
        id,
        author_id,
        title,
        slug,
        content,
        status,
        published_at,
        created_at,
        updated_at,
        deleted_at
    `,
    [id, publishedAt],
  );

  return result.rows[0] ?? null;
}

export async function searchNotes(
  query: string,
  excludeIds: string[],
  limit = 30,
  offset = 0,
): Promise<{ items: RelationItem[]; hasMore: boolean }> {
  const result = await db.query<{
    id: string;
    title: string;
    slug: string;
  }>(
    `
      SELECT id, title, slug
      FROM notes
      WHERE deleted_at IS NULL
        AND ($1 = '' OR title ILIKE $2 OR slug ILIKE $2)
        AND NOT (id = ANY($3::bigint[]))
      ORDER BY title ASC
      LIMIT $4 OFFSET $5
    `,
    [
      query,
      `%${query}%`,
      excludeIds,
      limit + 1,
      offset,
    ],
  );

  const hasMore = result.rows.length > limit;
  const rows = result.rows.slice(0, limit);

  return {
    items: rows.map((row) => ({
      id: row.id,
      label: row.title,
      sublabel: row.slug,
    })),
    hasMore,
  };
}
