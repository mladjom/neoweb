import { db } from './client';
import type {
  ArticleRow,
  CategoryRow,
  MediaRow,
  ProjectRow,
  TagRow,
  ContentStatus,
  NoteRow,
  RelationItem,
} from './types';

import { syncRelation } from './relations';

export async function listArticles(
  limit = 50,
  offset = 0,
): Promise<ArticleRow[]> {
  const result = await db.query<ArticleRow>(
    `
      SELECT
        id,
        author_id,
        title,
        slug,
        excerpt,
        content,
        status,
        published_at,
        created_at,
        updated_at,
        deleted_at
      FROM articles
      WHERE deleted_at IS NULL
      ORDER BY created_at DESC
      LIMIT $1
      OFFSET $2
    `,
    [limit, offset],
  );

  return result.rows;
}

export async function countArticles(): Promise<number> {
  const result = await db.query<{ count: number }>(
    `SELECT COUNT(*)::int AS count FROM articles WHERE deleted_at IS NULL`,
  );

  return result.rows[0].count;
}

/**
 * Every article regardless of deleted_at — the "All" tab.
 * Distinct from listArticles() (active-only) and
 * listDeletedArticles() (trashed-only) so no call site can
 * accidentally leak trashed articles into a public-facing query.
 */
export async function listAllArticles(
  limit = 50,
  offset = 0,
): Promise<ArticleRow[]> {
  const result = await db.query<ArticleRow>(
    `
      SELECT
        id,
        author_id,
        title,
        slug,
        excerpt,
        content,
        status,
        published_at,
        created_at,
        updated_at,
        deleted_at
      FROM articles
      ORDER BY created_at DESC
      LIMIT $1
      OFFSET $2
    `,
    [limit, offset],
  );

  return result.rows;
}

export async function listDeletedArticles(
  limit = 50,
  offset = 0,
): Promise<ArticleRow[]> {
  const result = await db.query<ArticleRow>(
    `
      SELECT
        id,
        author_id,
        title,
        slug,
        excerpt,
        content,
        status,
        published_at,
        created_at,
        updated_at,
        deleted_at
      FROM articles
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

export async function softDeleteArticle(
  id: string,
): Promise<ArticleRow | null> {
  const result = await db.query<ArticleRow>(
    `
      UPDATE articles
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
 * (articles_slug_unique_active) — mirrors restoreProject().
 */
export async function restoreArticle(id: string): Promise<ArticleRow> {
  const client = await db.connect();

  try {
    await client.query('BEGIN');

    const existingResult = await client.query<ArticleRow>(
      `SELECT * FROM articles WHERE id = $1 AND deleted_at IS NOT NULL FOR UPDATE`,
      [id],
    );

    const existing = existingResult.rows[0];

    if (!existing) {
      throw new Error('Article not found or not deleted');
    }

    const conflictResult = await client.query<{ id: string }>(
      `
        SELECT id FROM articles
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

    const restoreResult = await client.query<ArticleRow>(
      `
        UPDATE articles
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
 * Hard delete cascades article_categories/tags/notes/projects/media
 * relation rows via ON DELETE CASCADE — the related entities are
 * untouched, per the CRUD doc's rule that hard-deleting an owner
 * never deletes what it's related to.
 */
export async function hardDeleteArticle(id: string): Promise<boolean> {
  const result = await db.query(
    `DELETE FROM articles WHERE id = $1`,
    [id],
  );

  return (result.rowCount ?? 0) > 0;
}

export async function getArticleById(
  id: string,
): Promise<ArticleRow | null> {
  const result = await db.query<ArticleRow>(
    `
      SELECT
        id,
        author_id,
        title,
        slug,
        excerpt,
        content,
        status,
        published_at,
        created_at,
        updated_at,
        deleted_at
      FROM articles
      WHERE id = $1
    `,
    [id],
  );

  return result.rows[0] ?? null;
}


export async function getArticleBySlug(
  slug: string,
): Promise<ArticleRow | null> {
  const result = await db.query<ArticleRow>(
    `
      SELECT
        id,
        author_id,
        title,
        slug,
        excerpt,
        content,
        status,
        published_at,
        created_at,
        updated_at,
        deleted_at
      FROM articles
      WHERE slug = $1
    `,
    [slug],
  );

  return result.rows[0] ?? null;
}


// Public-facing lookup — unlike getArticleBySlug, only ever returns a
// published, non-deleted row. The site's detail page must use this, not
// the unfiltered version, or a draft/deleted article stays reachable by
// anyone who has (or guesses) its slug.
export async function getPublishedArticleBySlug(
  slug: string,
): Promise<ArticleRow | null> {
  const result = await db.query<ArticleRow>(
    `
      SELECT
        id,
        author_id,
        title,
        slug,
        excerpt,
        content,
        status,
        published_at,
        created_at,
        updated_at,
        deleted_at
      FROM articles
      WHERE slug = $1
        AND status = 'published'
        AND deleted_at IS NULL
    `,
    [slug],
  );

  return result.rows[0] ?? null;
}


export async function listPublishedArticles(
  limit = 20,
  offset = 0,
): Promise<ArticleRow[]> {
  const result = await db.query<ArticleRow>(
    `
      SELECT
        id,
        author_id,
        title,
        slug,
        excerpt,
        content,
        status,
        published_at,
        created_at,
        updated_at,
        deleted_at
      FROM articles
      WHERE status = 'published'
      ORDER BY published_at DESC
      LIMIT $1
      OFFSET $2
    `,
    [limit, offset],
  );

  return result.rows;
}


export async function createArticle(params: {
  authorId: string;
  title: string;
  slug: string;
  excerpt?: string | null;
  content?: string;
  status?: ContentStatus;
  publishedAt?: Date | null;
}): Promise<ArticleRow> {
  const result = await db.query<ArticleRow>(
    `
      INSERT INTO articles (
        author_id,
        title,
        slug,
        excerpt,
        content,
        status,
        published_at
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7)
      RETURNING
        id,
        author_id,
        title,
        slug,
        excerpt,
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
      params.excerpt ?? null,
      params.content ?? '',
      params.status ?? 'draft',
      params.publishedAt ?? null,
    ],
  );

  return result.rows[0];
}


export async function updateArticle(
  id: string,
  params: {
    title?: string;
    slug?: string;
    excerpt?: string | null;
    content?: string;
    status?: ContentStatus;
    publishedAt?: Date | null;
  },
): Promise<ArticleRow | null> {
  const result = await db.query<ArticleRow>(
    `
      UPDATE articles
      SET
        title = COALESCE($2, title),
        slug = COALESCE($3, slug),
        excerpt = COALESCE($4, excerpt),
        content = COALESCE($5, content),
        status = COALESCE($6, status),
        published_at = COALESCE($7, published_at),
        updated_at = NOW()
      WHERE id = $1
      RETURNING
        id,
        author_id,
        title,
        slug,
        excerpt,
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
      params.excerpt ?? null,
      params.content ?? null,
      params.status ?? null,
      params.publishedAt ?? null,
    ],
  );

  return result.rows[0] ?? null;
}


export async function publishArticle(
  id: string,
  publishedAt = new Date(),
): Promise<ArticleRow | null> {
  const result = await db.query<ArticleRow>(
    `
      UPDATE articles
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
        excerpt,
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


export async function getArticleCategories(
  articleId: string,
): Promise<CategoryRow[]> {
  const result = await db.query<CategoryRow>(
    `
      SELECT
        c.id,
        c.parent_id,
        c.name,
        c.slug,
        c.description,
        c.created_at,
        c.updated_at
      FROM categories c
      INNER JOIN article_categories ac
        ON ac.category_id = c.id
      WHERE ac.article_id = $1
      ORDER BY c.name ASC
    `,
    [articleId],
  );

  return result.rows;
}


export async function getArticleTags(
  articleId: string,
): Promise<TagRow[]> {
  const result = await db.query<TagRow>(
    `
      SELECT
        t.id,
        t.name,
        t.slug,
        t.created_at,
        t.updated_at
      FROM tags t
      INNER JOIN article_tags at
        ON at.tag_id = t.id
      WHERE at.article_id = $1
      ORDER BY t.name ASC
    `,
    [articleId],
  );

  return result.rows;
}


export async function getArticleProjects(
  articleId: string,
): Promise<ProjectRow[]> {
  const result = await db.query<ProjectRow>(
    `
      SELECT
        p.id,
        p.author_id,
        p.name,
        p.slug,
        p.short_description,
        p.description,
        p.status,
        p.started_at,
        p.completed_at,
        p.created_at,
        p.updated_at
      FROM projects p
      INNER JOIN project_articles pa
        ON pa.project_id = p.id
      WHERE pa.article_id = $1
      ORDER BY pa.sort_order ASC, p.name ASC
    `,
    [articleId],
  );

  return result.rows;
}


export async function getArticleMedia(
  articleId: string,
): Promise<MediaRow[]> {
  const result = await db.query<MediaRow>(
    `
      SELECT
        m.id,
        m.uploaded_by,
        m.filename,
        m.storage_path,
        m.mime_type,
        m.width,
        m.height,
        m.size_bytes,
        m.alt_text,
        m.caption,
        m.created_at,
        m.updated_at
      FROM media m
      INNER JOIN article_media am
        ON am.media_id = m.id
      WHERE am.article_id = $1
      ORDER BY am.sort_order ASC, m.id ASC
    `,
    [articleId],
  );

  return result.rows;
}


export async function setArticleCategories(
  articleId: string,
  categoryIds: string[],
): Promise<void> {
  return syncRelation({
    table: 'article_categories',
    ownerColumn: 'article_id',
    ownerId: articleId,
    relatedColumn: 'category_id',
    relatedIds: categoryIds,
  });
}


export async function setArticleTags(
  articleId: string,
  tagIds: string[],
): Promise<void> {
  return syncRelation({
    table: 'article_tags',
    ownerColumn: 'article_id',
    ownerId: articleId,
    relatedColumn: 'tag_id',
    relatedIds: tagIds,
  });
}


export async function setArticleProjects(
  articleId: string,
  projectIds: string[],
): Promise<void> {
  return syncRelation({
    table: 'project_articles',
    ownerColumn: 'article_id',
    ownerId: articleId,
    relatedColumn: 'project_id',
    relatedIds: projectIds,
    ordered: true,
  });
}


export async function setArticleMedia(
  articleId: string,
  mediaIds: string[],
): Promise<void> {
  return syncRelation({
    table: 'article_media',
    ownerColumn: 'article_id',
    ownerId: articleId,
    relatedColumn: 'media_id',
    relatedIds: mediaIds,
    ordered: true,
  });
}

export async function getArticleNotes(
  articleId: string,
): Promise<NoteRow[]> {
  const result = await db.query<NoteRow>(
    `
      SELECT
        n.id,
        n.author_id,
        n.title,
        n.slug,
        n.content,
        n.status,
        n.published_at,
        n.created_at,
        n.updated_at
      FROM notes n
      INNER JOIN article_notes an
        ON an.note_id = n.id
      WHERE an.article_id = $1
      ORDER BY n.title ASC
    `,
    [articleId],
  );

  return result.rows;
}

export async function setArticleNotes(
  articleId: string,
  noteIds: string[],
): Promise<void> {
  return syncRelation({
    table: 'article_notes',
    ownerColumn: 'article_id',
    ownerId: articleId,
    relatedColumn: 'note_id',
    relatedIds: noteIds,
  });
}

export async function searchArticles(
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
      FROM articles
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