import type {
  ArticleRow,
  CategoryRow,
  ContentStatus,
  ProjectRow,
  ProjectStatus,
  TagRow,
  NoteRow,
  RelationItem,
} from './types';

import { syncRelation } from './relations';
import { attachVariants, type MediaWithVariants } from './media';
import { db } from './client';

export class SlugConflictError extends Error {}
export class RestoreConflictError extends Error {}

/*
 * --------------------------------------------------------------------------
 * Read — active-only by default, matching the CRUD doc's rule that
 * normal application/public queries never see soft-deleted rows.
 * --------------------------------------------------------------------------
 */

/*
 * --------------------------------------------------------------------------
 * Project DB API
 *
 * Index
 * --------------------------------------------------------------------------
 *
 * Project reads
 *   getProjectById
 *   getProjectBySlug
 *   getPublishedProjectBySlug
 *   listProjects
 *   listAllProjects
 *   listActiveProjects
 *   listPublishedProjects
 *   listDeletedProjects
 *
 * Project writes
 *   createProject
 *   updateProject
 *
 * Project lifecycle
 *   softDeleteProject
 *   restoreProject
 *   hardDeleteProject
 *
 * Project relations — read
 *   getProjectArticles
 *   getProjectCategories
 *   getProjectTags
 *   getProjectNotes
 *
 * Project relations — write
 *   setProjectArticles
 *   setProjectCategories
 *   setProjectTags
 *   setProjectNotes
 *
 * Project media — read
 *   getProjectMedia
 *   getProjectCoverMedia
 *   getProjectGalleryMedia
 *
 * Project media — write
 *   setProjectMedia
 *   setProjectCoverMedia
 *   setProjectGalleryMedia
 *
 * Relation search
 *   searchProjects
 * --------------------------------------------------------------------------
 */



/* Project reads */

export async function getProjectById(
  id: string,
  { includeDeleted = false }: { includeDeleted?: boolean } = {},
): Promise<ProjectRow | null> {
  const result = await db.query<ProjectRow>(
    `
      SELECT
        id, author_id, name, slug, short_description, description,
        status, publish_status, started_at, completed_at, created_at, updated_at,
        deleted_at
      FROM projects
      WHERE id = $1
        ${includeDeleted ? '' : 'AND deleted_at IS NULL'}
    `,
    [id],
  );

  return result.rows[0] ?? null;
}

export async function getProjectBySlug(
  slug: string,
): Promise<ProjectRow | null> {
  const result = await db.query<ProjectRow>(
    `
      SELECT
        id, author_id, name, slug, short_description, description,
        status, publish_status, started_at, completed_at, created_at, updated_at,
        deleted_at
      FROM projects
      WHERE slug = $1
        AND deleted_at IS NULL
    `,
    [slug],
  );

  return result.rows[0] ?? null;
}

// Public-facing lookup — unlike getProjectBySlug, only ever returns a
// published, non-deleted row. The site's detail page must use this, not
// the unfiltered version, or a draft/archived/deleted project stays
// reachable by anyone who has (or guesses) its slug.
export async function getPublishedProjectBySlug(
  slug: string,
): Promise<ProjectRow | null> {
  const result = await db.query<ProjectRow>(
    `
      SELECT
        id, author_id, name, slug, short_description, description,
        status, publish_status, started_at, completed_at, created_at, updated_at,
        deleted_at
      FROM projects
      WHERE slug = $1
        AND publish_status = 'published'
        AND deleted_at IS NULL
    `,
    [slug],
  );

  return result.rows[0] ?? null;
}

export async function listProjects(
  limit = 20,
  offset = 0,
): Promise<ProjectRow[]> {
  const result = await db.query<ProjectRow>(
    `
      SELECT
        id, author_id, name, slug, short_description, description,
        status, publish_status, started_at, completed_at, created_at, updated_at,
        deleted_at
      FROM projects
      WHERE deleted_at IS NULL
      ORDER BY created_at DESC
      LIMIT $1
      OFFSET $2
    `,
    [limit, offset],
  );

  return result.rows;
}

export async function countProjects(): Promise<number> {
  const result = await db.query<{ count: number }>(
    `SELECT COUNT(*)::int AS count FROM projects WHERE deleted_at IS NULL`,
  );

  return result.rows[0].count;
}

export async function listAllProjects(
  limit = 50,
  offset = 0,
): Promise<ProjectRow[]> {
  const result = await db.query<ProjectRow>(
    `
      SELECT
        id, author_id, name, slug, short_description, description,
        status, publish_status, started_at, completed_at, created_at, updated_at,
        deleted_at
      FROM projects
      ORDER BY created_at DESC
      LIMIT $1
      OFFSET $2
    `,
    [limit, offset],
  );

  return result.rows;
}

export async function listActiveProjects(
  limit = 20,
  offset = 0,
): Promise<ProjectRow[]> {
  const result = await db.query<ProjectRow>(
    `
      SELECT
        id, author_id, name, slug, short_description, description,
        status, publish_status, started_at, completed_at, created_at, updated_at,
        deleted_at
      FROM projects
      WHERE status = 'active'
        AND deleted_at IS NULL
      ORDER BY created_at DESC
      LIMIT $1
      OFFSET $2
    `,
    [limit, offset],
  );

  return result.rows;
}

// Public-facing listing — the site's /projects page must use this, not
// listProjects() (which returns every non-deleted project regardless of
// publish_status).
export async function listPublishedProjects(
  limit = 20,
  offset = 0,
): Promise<ProjectRow[]> {
  const result = await db.query<ProjectRow>(
    `
      SELECT
        id, author_id, name, slug, short_description, description,
        status, publish_status, started_at, completed_at, created_at, updated_at,
        deleted_at
      FROM projects
      WHERE publish_status = 'published'
        AND deleted_at IS NULL
      ORDER BY created_at DESC
      LIMIT $1
      OFFSET $2
    `,
    [limit, offset],
  );

  return result.rows;
}

/**
 * Trash view — the admin's explicit "show deleted" listing.
 * Deliberately a separate function rather than a flag on
 * listProjects(), so a normal call site can never accidentally
 * pass includeDeleted:true and leak trashed records into a
 * public-facing query by mistake.
 */

export async function listDeletedProjects(
  limit = 50,
  offset = 0,
): Promise<ProjectRow[]> {
  const result = await db.query<ProjectRow>(
    `
      SELECT
        id, author_id, name, slug, short_description, description,
        status, publish_status, started_at, completed_at, created_at, updated_at,
        deleted_at
      FROM projects
      WHERE deleted_at IS NOT NULL
      ORDER BY deleted_at DESC
      LIMIT $1
      OFFSET $2
    `,
    [limit, offset],
  );

  return result.rows;
}

/*
 * --------------------------------------------------------------------------
 * Create
 * --------------------------------------------------------------------------
 */


/* Project writes */

export async function createProject(params: {
  authorId: string;
  name: string;
  slug: string;
  shortDescription?: string | null;
  description?: string;
  status?: ProjectStatus;
  publishStatus?: ContentStatus;
  startedAt?: string | null;
  completedAt?: string | null;
}): Promise<ProjectRow> {
  try {
    const result = await db.query<ProjectRow>(
      `
        INSERT INTO projects (
          author_id, name, slug, short_description,
          description, status, publish_status, started_at, completed_at
        )
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
        RETURNING *
      `,
      [
        params.authorId,
        params.name,
        params.slug,
        params.shortDescription ?? null,
        params.description ?? '',
        params.status ?? 'idea',
        // Never auto-publish — a project only goes public once
        // explicitly set to 'published' on the edit page.
        params.publishStatus ?? 'draft',
        params.startedAt ?? null,
        params.completedAt ?? null,
      ],
    );

    return result.rows[0];
  } catch (error) {
    if (isUniqueViolation(error)) {
      throw new SlugConflictError(params.slug);
    }
    throw error;
  }
}

/*
 * --------------------------------------------------------------------------
 * Update — active records only. Editing a trashed project directly
 * isn't a supported path per the CRUD doc; it must be restored
 * first. Plain SET throughout (no COALESCE) since every caller in
 * this codebase always submits a complete form — see note in
 * 002_complete_crud.sql migration header for the reasoning.
 * --------------------------------------------------------------------------
 */

export async function updateProject(
  id: string,
  params: {
    name: string;
    slug: string;
    shortDescription: string | null;
    description: string;
    status: ProjectStatus;
    publishStatus: ContentStatus;
    startedAt: string | null;
    completedAt: string | null;
  },
): Promise<ProjectRow | null> {
  try {
    const result = await db.query<ProjectRow>(
      `
        UPDATE projects
        SET
          name = $2,
          slug = $3,
          short_description = $4,
          description = $5,
          status = $6,
          publish_status = $7,
          started_at = $8,
          completed_at = $9,
          updated_at = NOW()
        WHERE id = $1
          AND deleted_at IS NULL
        RETURNING *
      `,
      [
        id,
        params.name,
        params.slug,
        params.shortDescription,
        params.description,
        params.status,
        params.publishStatus,
        params.startedAt,
        params.completedAt,
      ],
    );

    return result.rows[0] ?? null;
  } catch (error) {
    if (isUniqueViolation(error)) {
      throw new SlugConflictError(params.slug);
    }
    throw error;
  }
}

/*
 * --------------------------------------------------------------------------
 * Soft delete / restore / hard delete
 * --------------------------------------------------------------------------
 */


/* Project lifecycle */

export async function softDeleteProject(
  id: string,
): Promise<ProjectRow | null> {
  const result = await db.query<ProjectRow>(
    `
      UPDATE projects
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
 * (projects_slug_unique_active) — this is what makes the check
 * and the index provably consistent with each other, per the
 * CRUD doc's restore-conflict example.
 */

export async function restoreProject(
  id: string,
): Promise<ProjectRow> {
  const client = await db.connect();

  try {
    await client.query('BEGIN');

    const existingResult = await client.query<ProjectRow>(
      `SELECT * FROM projects WHERE id = $1 AND deleted_at IS NOT NULL FOR UPDATE`,
      [id],
    );

    const existing = existingResult.rows[0];

    if (!existing) {
      throw new Error('Project not found or not deleted');
    }

    const conflictResult = await client.query<{ id: string }>(
      `
        SELECT id FROM projects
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

    const restoreResult = await client.query<ProjectRow>(
      `
        UPDATE projects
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
 * Hard delete cascades project_articles/categories/tags/notes/media
 * relation rows via ON DELETE CASCADE — the related entities
 * (articles, categories, tags, notes, media) are untouched, per the
 * CRUD doc's explicit rule that hard-deleting an owner never
 * deletes what it's related to.
 */

export async function hardDeleteProject(id: string): Promise<boolean> {
  const result = await db.query(
    `DELETE FROM projects WHERE id = $1`,
    [id],
  );

  return (result.rowCount ?? 0) > 0;
}

function isUniqueViolation(error: unknown): boolean {
  return (
    !!error &&
    typeof error === 'object' &&
    'code' in error &&
    error.code === '23505'
  );
}

/*
 * --------------------------------------------------------------------------
 * Relations — unchanged from before, except getProjectMedia
 * --------------------------------------------------------------------------
 */


/* Project relations — read */

export async function getProjectArticles(
  projectId: string,
): Promise<ArticleRow[]> {
  const result = await db.query<ArticleRow>(
    `
      SELECT
        a.id, a.author_id, a.title, a.slug, a.excerpt, a.content,
        a.status, a.published_at, a.created_at, a.updated_at
      FROM articles a
      INNER JOIN project_articles pa ON pa.article_id = a.id
      WHERE pa.project_id = $1
        AND a.deleted_at IS NULL
      ORDER BY pa.sort_order ASC, a.published_at DESC NULLS LAST, a.id ASC
    `,
    [projectId],
  );

  return result.rows;
}

export async function getProjectCategories(
  projectId: string,
): Promise<CategoryRow[]> {
  const result = await db.query<CategoryRow>(
    `
      SELECT
        c.id, c.parent_id, c.name, c.slug, c.description,
        c.created_at, c.updated_at
      FROM categories c
      INNER JOIN project_categories pc ON pc.category_id = c.id
      WHERE pc.project_id = $1
        AND c.deleted_at IS NULL
      ORDER BY c.name ASC
    `,
    [projectId],
  );

  return result.rows;
}

export async function getProjectTags(
  projectId: string,
): Promise<TagRow[]> {
  const result = await db.query<TagRow>(
    `
      SELECT t.id, t.name, t.slug, t.created_at, t.updated_at
      FROM tags t
      INNER JOIN project_tags pt ON pt.tag_id = t.id
      WHERE pt.project_id = $1
        AND t.deleted_at IS NULL
      ORDER BY t.name ASC
    `,
    [projectId],
  );

  return result.rows;
}

/**
 * Rewritten to go through media_variants via attachVariants(),
 * matching the shape every other media read in the codebase now
 * uses. The previous version selected flat storage_path/mime_type/
 * width/height/size_bytes columns directly off media — those are
 * deprecated/nullable since the variants rework and would have
 * returned mostly-null data.
 */

export async function getProjectNotes(
  projectId: string,
): Promise<NoteRow[]> {
  const result = await db.query<NoteRow>(
    `
      SELECT
        n.id, n.author_id, n.title, n.slug, n.content, n.status,
        n.published_at, n.created_at, n.updated_at
      FROM notes n
      INNER JOIN project_notes pn ON pn.note_id = n.id
      WHERE pn.project_id = $1
        AND n.deleted_at IS NULL
      ORDER BY n.title ASC
    `,
    [projectId],
  );

  return result.rows;
}


/* Project relations — write */

export async function setProjectArticles(
  projectId: string,
  articleIds: string[],
): Promise<void> {
  return syncRelation({
    table: 'project_articles',
    ownerColumn: 'project_id',
    ownerId: projectId,
    relatedColumn: 'article_id',
    relatedIds: articleIds,
    ordered: true,
  });
}

export async function setProjectCategories(
  projectId: string,
  categoryIds: string[],
): Promise<void> {
  return syncRelation({
    table: 'project_categories',
    ownerColumn: 'project_id',
    ownerId: projectId,
    relatedColumn: 'category_id',
    relatedIds: categoryIds,
  });
}

export async function setProjectTags(
  projectId: string,
  tagIds: string[],
): Promise<void> {
  return syncRelation({
    table: 'project_tags',
    ownerColumn: 'project_id',
    ownerId: projectId,
    relatedColumn: 'tag_id',
    relatedIds: tagIds,
  });
}

export async function setProjectNotes(
  projectId: string,
  noteIds: string[],
): Promise<void> {
  return syncRelation({
    table: 'project_notes',
    ownerColumn: 'project_id',
    ownerId: projectId,
    relatedColumn: 'note_id',
    relatedIds: noteIds,
  });
}


/* Project media — read */

export async function getProjectMedia(
  projectId: string,
): Promise<MediaWithVariants[]> {
  const mediaResult = await db.query<{
    id: string;
    uploaded_by: string;
    filename: string;
    title: string | null;
    slug: string | null;
    alt_text: string;
    caption: string | null;
    created_at: Date;
    updated_at: Date;
    deleted_at: Date | null;
  }>(
    `
      SELECT
        m.id, m.uploaded_by, m.filename, m.title, m.slug,
        m.alt_text, m.caption, m.created_at, m.updated_at, m.deleted_at
      FROM media m
      INNER JOIN project_media pm ON pm.media_id = m.id
      WHERE pm.project_id = $1
        AND m.deleted_at IS NULL
      ORDER BY pm.sort_order ASC, m.id ASC
    `,
    [projectId],
  );

  return attachVariants(mediaResult.rows);
}

export async function getProjectCoverMedia(
  projectId: string,
): Promise<MediaWithVariants | null> {
  const mediaResult = await db.query<{
    id: string; uploaded_by: string; filename: string;
    title: string | null; slug: string | null; alt_text: string;
    caption: string | null; created_at: Date; updated_at: Date;
    deleted_at: Date | null;
  }>(
    `
      SELECT
        m.id, m.uploaded_by, m.filename, m.title, m.slug,
        m.alt_text, m.caption, m.created_at, m.updated_at, m.deleted_at
      FROM media m
      INNER JOIN project_media pm ON pm.media_id = m.id
      WHERE pm.project_id = $1 AND pm.role = 'cover' AND m.deleted_at IS NULL
      LIMIT 1
    `,
    [projectId],
  );

  if (mediaResult.rows.length === 0) return null;

  const withVariants = await attachVariants(mediaResult.rows);
  return withVariants[0] ?? null;
}

/**
 * Cover media for many projects in one round trip — for the
 * listing page's thumbnail column, where calling
 * getProjectCoverMedia() per row would be N+1 queries.
 */
export async function getProjectCoverMediaByProjectIds(
  projectIds: string[],
): Promise<Map<string, MediaWithVariants>> {
  if (projectIds.length === 0) {
    return new Map();
  }

  const mediaResult = await db.query<{
    project_id: string;
    id: string; uploaded_by: string; filename: string;
    title: string | null; slug: string | null; alt_text: string;
    caption: string | null; created_at: Date; updated_at: Date;
    deleted_at: Date | null;
  }>(
    `
      SELECT
        pm.project_id,
        m.id, m.uploaded_by, m.filename, m.title, m.slug,
        m.alt_text, m.caption, m.created_at, m.updated_at, m.deleted_at
      FROM media m
      INNER JOIN project_media pm ON pm.media_id = m.id
      WHERE pm.project_id = ANY($1::bigint[])
        AND pm.role = 'cover'
        AND m.deleted_at IS NULL
    `,
    [projectIds],
  );

  const withVariants = await attachVariants(mediaResult.rows);

  return new Map(
    withVariants.map((media, index) => [
      mediaResult.rows[index].project_id,
      media,
    ]),
  );
}

export async function getProjectGalleryMedia(
  projectId: string,
): Promise<MediaWithVariants[]> {
  const mediaResult = await db.query<{
    id: string; uploaded_by: string; filename: string;
    title: string | null; slug: string | null; alt_text: string;
    caption: string | null; created_at: Date; updated_at: Date;
    deleted_at: Date | null;
  }>(
    `
      SELECT
        m.id, m.uploaded_by, m.filename, m.title, m.slug,
        m.alt_text, m.caption, m.created_at, m.updated_at, m.deleted_at
      FROM media m
      INNER JOIN project_media pm ON pm.media_id = m.id
      WHERE pm.project_id = $1 AND pm.role = 'gallery' AND m.deleted_at IS NULL
      ORDER BY pm.sort_order ASC, m.id ASC
    `,
    [projectId],
  );

  return attachVariants(mediaResult.rows);
}

/**
 * Scoped to role = 'gallery' only — never touches a 'cover' row
 * for the same project. This is the fix for the real bug where
 * reusing syncRelation() here would DELETE the whole project_media
 * table for this owner, wiping the cover designation on every
 * gallery save.
 */


/* Project media — write */

export async function setProjectMedia(
  projectId: string,
  mediaIds: string[],
): Promise<void> {
  return syncRelation({
    table: 'project_media',
    ownerColumn: 'project_id',
    ownerId: projectId,
    relatedColumn: 'media_id',
    relatedIds: mediaIds,
    ordered: true,
  });
}

export async function setProjectCoverMedia(
  projectId: string,
  mediaId: string | null,
): Promise<void> {
  const client = await db.connect();

  try {
    await client.query('BEGIN');

    await client.query(
      `UPDATE project_media SET role = 'gallery' WHERE project_id = $1 AND role = 'cover'`,
      [projectId],
    );

    if (mediaId) {
      await client.query(
        `
          INSERT INTO project_media (project_id, media_id, role, sort_order)
          VALUES ($1, $2, 'cover', 0)
          ON CONFLICT (project_id, media_id)
          DO UPDATE SET role = 'cover'
        `,
        [projectId, mediaId],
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

export async function setProjectGalleryMedia(
  projectId: string,
  mediaIds: string[],
): Promise<void> {
  const client = await db.connect();

  try {
    await client.query('BEGIN');

    await client.query(
      `DELETE FROM project_media WHERE project_id = $1 AND role = 'gallery'`,
      [projectId],
    );

    for (let i = 0; i < mediaIds.length; i += 1) {
      await client.query(
        `
          INSERT INTO project_media (project_id, media_id, role, sort_order)
          VALUES ($1, $2, 'gallery', $3)
          ON CONFLICT (project_id, media_id)
          DO UPDATE SET role = 'gallery', sort_order = EXCLUDED.sort_order
        `,
        [projectId, mediaIds[i], i],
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

/**
 * mediaId = null clears the cover. Always demotes any existing
 * cover row to 'gallery' first, so there is never more than one
 * (matches the idx_project_media_one_cover partial unique index).
 * Call this AFTER setProjectGalleryMedia in the same action — if
 * the same media id is chosen as both cover and gallery, cover
 * must win, and it only wins if it runs second.
 */


/* Relation search */

export async function searchProjects(
  query: string,
  excludeIds: string[],
  limit = 30,
  offset = 0,
): Promise<{ items: RelationItem[]; hasMore: boolean }> {
  const result = await db.query<{
    id: string;
    name: string;
    slug: string;
  }>(
    `
      SELECT id, name, slug
      FROM projects
      WHERE deleted_at IS NULL
        AND ($1 = '' OR name ILIKE $2 OR slug ILIKE $2)
        AND NOT (id = ANY($3::bigint[]))
      ORDER BY name ASC
      LIMIT $4 OFFSET $5
    `,
    [query, `%${query}%`, excludeIds, limit + 1, offset],
  );

  const hasMore = result.rows.length > limit;
  const rows = result.rows.slice(0, limit);

  return {
    items: rows.map((row) => ({
      id: row.id,
      label: row.name,
      sublabel: row.slug,
    })),
    hasMore,
  };
}

/**
 * Every project regardless of deleted_at — the "All" tab.
 * Distinct from listProjects() (active-only) and
 * listDeletedProjects() (trashed-only) so no call site can
 * confuse "no filter passed" with "show me everything including
 * trash" by accident.
 */