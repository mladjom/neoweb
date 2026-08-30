import { db } from './client';
import { syncRelation } from './relations';

import type {
  MediaRow,
  MediaVariantRow,
  MediaPickerItem,
  RelationItem,
} from './types';

import type {
  GeneratedVariant,
} from '@/lib/media/image-pipeline';

export type MediaWithVariants = MediaRow & {
  variants: MediaVariantRow[];
};

export type CreateMediaParams = {
  uploadedBy: string;
  filename: string;
  title?: string | null;
  slug?: string | null;
  altText: string;
  caption?: string | null;
  variants: GeneratedVariant[];
};

export type UpdateMediaParams = {
  filename?: string;
  title?: string | null;
  slug?: string | null;
  altText?: string;
  caption?: string | null;
};

export type MediaVariantLookup = {
  variant: 'thumb' | 'full';
  width: number;
};

export type MediaListFilter =
  | 'all'
  | 'active'
  | 'deleted';
/*
 * --------------------------------------------------------------------------
 * Shared SELECT column lists
 *
 * These are only valid inside a query that actually declares the
 * "m"/"mv" alias — i.e. `SELECT ... FROM media m` or
 * `FROM media_variants mv`. They must NEVER be used inside an
 * INSERT or UPDATE's RETURNING clause: those statements have no
 * FROM clause, so there is no "m"/"mv" alias for the prefix to
 * bind to, and Postgres throws "missing FROM-clause entry for
 * table m". Every INSERT/UPDATE...RETURNING in this file uses
 * `RETURNING *` instead, deliberately, for exactly this reason.
 * --------------------------------------------------------------------------
 */

const MEDIA_COLUMNS = `
  m.id,
  m.uploaded_by,
  m.filename,
  m.title,
  m.slug,
  m.alt_text,
  m.caption,
  m.created_at,
  m.updated_at,
  m.deleted_at
`;

const MEDIA_VARIANT_COLUMNS = `
  mv.id,
  mv.media_id,
  mv.variant,
  mv.width,
  mv.height,
  mv.storage_path,
  mv.mime_type,
  mv.size_bytes,
  mv.created_at
`;

/*
 * --------------------------------------------------------------------------
 * Helpers
 * --------------------------------------------------------------------------
 */

function groupVariants(
  rows: MediaVariantRow[],
): Map<string, MediaVariantRow[]> {
  const grouped = new Map<string, MediaVariantRow[]>();

  for (const row of rows) {
    const existing = grouped.get(row.media_id);

    if (existing) {
      existing.push(row);
    } else {
      grouped.set(row.media_id, [row]);
    }
  }

  return grouped;
}

export async function attachVariants(
  media: MediaRow[],
): Promise<MediaWithVariants[]> {
  if (media.length === 0) {
    return [];
  }

  const ids = media.map((item) => item.id);

  const result = await db.query<MediaVariantRow>(
    `
      SELECT
        ${MEDIA_VARIANT_COLUMNS}
      FROM media_variants mv
      WHERE mv.media_id = ANY($1::bigint[])
      ORDER BY
        mv.media_id,
        CASE mv.variant
          WHEN 'thumb' THEN 0
          ELSE 1
        END,
        mv.width ASC
    `,
    [ids],
  );

  const grouped = groupVariants(result.rows);

  return media.map((item) => ({
    ...item,
    variants: grouped.get(item.id) ?? [],
  }));
}

/*
 * --------------------------------------------------------------------------
 * Media
 * --------------------------------------------------------------------------
 */

export async function createMedia(
  params: CreateMediaParams,
): Promise<MediaWithVariants> {
  if (params.variants.length === 0) {
    throw new Error('Media must contain at least one variant');
  }

  const client = await db.connect();

  try {
    await client.query('BEGIN');

    const mediaResult = await client.query<MediaRow>(
      `
        INSERT INTO media (
          uploaded_by,
          filename,
          title,
          slug,
          alt_text,
          caption
        )
        VALUES ($1, $2, $3, $4, $5, $6)
        RETURNING *
      `,
      [
        params.uploadedBy,
        params.filename,
        params.title ?? null,
        params.slug ?? null,
        params.altText,
        params.caption ?? null,
      ],
    );

    const media = mediaResult.rows[0];

    if (!media) {
      throw new Error('Failed to create media');
    }

    const variants: MediaVariantRow[] = [];

    for (const variant of params.variants) {
      const result = await client.query<MediaVariantRow>(
        `
          INSERT INTO media_variants (
            media_id,
            variant,
            width,
            height,
            storage_path,
            mime_type,
            size_bytes
          )
          VALUES ($1, $2, $3, $4, $5, $6, $7)
          RETURNING *
        `,
        [
          media.id,
          variant.variant,
          variant.width,
          variant.height,
          variant.storagePath,
          variant.mimeType,
          variant.sizeBytes,
        ],
      );

      variants.push(result.rows[0]);
    }

    await client.query('COMMIT');

    return {
      ...media,
      variants,
    };
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

export async function getMediaById(
  id: string,
): Promise<MediaWithVariants | null> {
  const mediaResult = await db.query<MediaRow>(
    `
      SELECT
        ${MEDIA_COLUMNS}
      FROM media m
      WHERE m.id = $1
        AND m.deleted_at IS NULL
    `,
    [id],
  );

  const media = mediaResult.rows[0];

  if (!media) {
    return null;
  }

  const variantsResult = await db.query<MediaVariantRow>(
    `
      SELECT
        ${MEDIA_VARIANT_COLUMNS}
      FROM media_variants mv
      WHERE mv.media_id = $1
      ORDER BY
        CASE mv.variant
          WHEN 'thumb' THEN 0
          ELSE 1
        END,
        mv.width ASC
    `,
    [id],
  );

  return {
    ...media,
    variants: variantsResult.rows,
  };
}

/**
 * Admin-only lookup that also returns soft-deleted media.
 *
 * Used by the media edit/trash UI. Public/media lookups must
 * continue using getMediaById() so soft-deleted media remains
 * invisible outside the admin area.
 */
export async function getMediaByIdIncludingDeleted(
  id: string,
): Promise<MediaWithVariants | null> {
  const mediaResult = await db.query<MediaRow>(
    `
      SELECT
        ${MEDIA_COLUMNS}
      FROM media m
      WHERE m.id = $1
    `,
    [id],
  );

  const media = mediaResult.rows[0];

  if (!media) {
    return null;
  }

  const variantsResult = await db.query<MediaVariantRow>(
    `
      SELECT
        ${MEDIA_VARIANT_COLUMNS}
      FROM media_variants mv
      WHERE mv.media_id = $1
      ORDER BY
        CASE mv.variant
          WHEN 'thumb' THEN 0
          ELSE 1
        END,
        mv.width ASC
    `,
    [id],
  );

  return {
    ...media,
    variants: variantsResult.rows,
  };
}

export async function getMediaBySlug(
  slug: string,
): Promise<MediaWithVariants | null> {
  const mediaResult = await db.query<MediaRow>(
    `
      SELECT
        ${MEDIA_COLUMNS}
      FROM media m
      WHERE m.slug = $1
        AND m.deleted_at IS NULL
    `,
    [slug],
  );

  const media = mediaResult.rows[0];

  if (!media) {
    return null;
  }

  const variantsResult = await db.query<MediaVariantRow>(
    `
      SELECT
        ${MEDIA_VARIANT_COLUMNS}
      FROM media_variants mv
      WHERE mv.media_id = $1
      ORDER BY
        CASE mv.variant
          WHEN 'thumb' THEN 0
          ELSE 1
        END,
        mv.width ASC
    `,
    [media.id],
  );

  return {
    ...media,
    variants: variantsResult.rows,
  };
}

export async function listMedia(
  limit = 100,
  offset = 0,
  filter: MediaListFilter = 'active',
): Promise<MediaWithVariants[]> {
  const whereClause =
    filter === 'active'
      ? 'WHERE m.deleted_at IS NULL'
      : filter === 'deleted'
        ? 'WHERE m.deleted_at IS NOT NULL'
        : '';

  const mediaResult = await db.query<MediaRow>(
    `
      SELECT
        ${MEDIA_COLUMNS}
      FROM media m
      ${whereClause}
      ORDER BY m.created_at DESC, m.id DESC
      LIMIT $1
      OFFSET $2
    `,
    [limit, offset],
  );

  if (mediaResult.rows.length === 0) {
    return [];
  }

  return attachVariants(mediaResult.rows);
}

export async function countMedia(): Promise<number> {
  const result = await db.query<{ count: number }>(
    `SELECT COUNT(*)::int AS count FROM media WHERE deleted_at IS NULL`,
  );

  return result.rows[0].count;
}

export async function updateMedia(
  id: string,
  params: UpdateMediaParams,
): Promise<MediaRow | null> {
  const result = await db.query<MediaRow>(
    `
      UPDATE media
      SET
        filename = COALESCE($2, filename),
        title = COALESCE($3, title),
        slug = COALESCE($4, slug),
        alt_text = COALESCE($5, alt_text),
        caption = COALESCE($6, caption),
        updated_at = NOW()
      WHERE id = $1
        AND deleted_at IS NULL
      RETURNING *
    `,
    [
      id,
      params.filename ?? null,
      params.title ?? null,
      params.slug ?? null,
      params.altText ?? null,
      params.caption ?? null,
    ],
  );

  return result.rows[0] ?? null;
}

/*
 * --------------------------------------------------------------------------
 * Soft delete / restore
 * --------------------------------------------------------------------------
 */

export async function softDeleteMedia(
  id: string,
): Promise<MediaRow | null> {
  const result = await db.query<MediaRow>(
    `
      UPDATE media
      SET
        deleted_at = NOW(),
        updated_at = NOW()
      WHERE id = $1
        AND deleted_at IS NULL
      RETURNING *
    `,
    [id],
  );

  return result.rows[0] ?? null;
}

export async function restoreMedia(
  id: string,
): Promise<MediaRow | null> {
  const result = await db.query<MediaRow>(
    `
      UPDATE media
      SET
        deleted_at = NULL,
        updated_at = NOW()
      WHERE id = $1
        AND deleted_at IS NOT NULL
      RETURNING *
    `,
    [id],
  );

  return result.rows[0] ?? null;
}

/*
 * --------------------------------------------------------------------------
 * Hard delete
 *
 * ON DELETE CASCADE removes variants and relation rows at the DB
 * level. The caller is responsible for removing the physical files
 * — this function returns the variant rows (with storage_path)
 * that existed just before deletion specifically so the caller can
 * do that.
 * --------------------------------------------------------------------------
 */

export async function hardDeleteMedia(
  id: string,
): Promise<MediaWithVariants | null> {
  const client = await db.connect();

  try {
    await client.query('BEGIN');

    const mediaResult = await client.query<MediaRow>(
      `
        SELECT
          ${MEDIA_COLUMNS}
        FROM media m
        WHERE m.id = $1
        FOR UPDATE
      `,
      [id],
    );

    const media = mediaResult.rows[0];

    if (!media) {
      await client.query('ROLLBACK');
      return null;
    }

    const variantsResult = await client.query<MediaVariantRow>(
      `
        SELECT
          ${MEDIA_VARIANT_COLUMNS}
        FROM media_variants mv
        WHERE mv.media_id = $1
        ORDER BY mv.width ASC
      `,
      [id],
    );

    await client.query(
      `DELETE FROM media WHERE id = $1`,
      [id],
    );

    await client.query('COMMIT');

    return {
      ...media,
      variants: variantsResult.rows,
    };
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

/*
 * --------------------------------------------------------------------------
 * Variants
 * --------------------------------------------------------------------------
 */

export async function getMediaVariants(
  mediaId: string,
): Promise<MediaVariantRow[]> {
  const result = await db.query<MediaVariantRow>(
    `
      SELECT
        ${MEDIA_VARIANT_COLUMNS}
      FROM media_variants mv
      WHERE mv.media_id = $1
      ORDER BY
        CASE mv.variant
          WHEN 'thumb' THEN 0
          ELSE 1
        END,
        mv.width ASC
    `,
    [mediaId],
  );

  return result.rows;
}

/**
 * Given a set of variant storage_paths (as referenced by pasted
 * markdown image URLs), returns every 'full' variant belonging to
 * the same media rows — i.e. all the responsive siblings, not just
 * the ones that were pasted. One round trip regardless of how many
 * images/widths a piece of content references.
 */
export async function getFullVariantsForStoragePaths(
  storagePaths: string[],
): Promise<MediaVariantRow[]> {
  if (storagePaths.length === 0) {
    return [];
  }

  const result = await db.query<MediaVariantRow>(
    `
      SELECT
        ${MEDIA_VARIANT_COLUMNS}
      FROM media_variants mv
      WHERE mv.variant = 'full'
        AND mv.media_id IN (
          SELECT DISTINCT media_id
          FROM media_variants
          WHERE storage_path = ANY($1)
        )
      ORDER BY mv.width ASC
    `,
    [storagePaths],
  );

  return result.rows;
}

export async function getMediaVariant(
  mediaId: string,
  variant: 'thumb' | 'full',
  width: number,
): Promise<MediaVariantRow | null> {
  const result = await db.query<MediaVariantRow>(
    `
      SELECT
        ${MEDIA_VARIANT_COLUMNS}
      FROM media_variants mv
      WHERE mv.media_id = $1
        AND mv.variant = $2
        AND mv.width = $3
    `,
    [mediaId, variant, width],
  );

  return result.rows[0] ?? null;
}

/*
 * --------------------------------------------------------------------------
 * Redirects
 * --------------------------------------------------------------------------
 */

export async function createMediaRedirect(
  mediaId: string,
  variant: 'thumb' | 'full',
  width: number,
  oldStoragePath: string,
): Promise<void> {
  await db.query(
    `
      INSERT INTO media_redirects (
        media_id,
        variant,
        width,
        old_storage_path
      )
      VALUES ($1, $2, $3, $4)
    `,
    [mediaId, variant, width, oldStoragePath],
  );
}

export async function createMediaRedirects(
  mediaId: string,
  variants: Array<{
    variant: 'thumb' | 'full';
    width: number;
    oldStoragePath: string;
  }>,
): Promise<void> {
  if (variants.length === 0) {
    return;
  }

  const client = await db.connect();

  try {
    await client.query('BEGIN');

    for (const item of variants) {
      await client.query(
        `
          INSERT INTO media_redirects (
            media_id,
            variant,
            width,
            old_storage_path
          )
          VALUES ($1, $2, $3, $4)
        `,
        [mediaId, item.variant, item.width, item.oldStoragePath],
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

export async function resolveMediaRedirect(
  oldStoragePath: string,
): Promise<{
  mediaId: string;
  variant: 'thumb' | 'full';
  width: number;
  storagePath: string;
} | null> {
  const result = await db.query<{
    mediaId: string;
    variant: 'thumb' | 'full';
    width: number;
    storagePath: string;
  }>(
    `
      SELECT
        mr.media_id AS "mediaId",
        mr.variant,
        mr.width,
        mv.storage_path AS "storagePath"
      FROM media_redirects mr
      INNER JOIN media_variants mv
        ON mv.media_id = mr.media_id
       AND mv.variant = mr.variant
       AND mv.width = mr.width
      INNER JOIN media m
        ON m.id = mr.media_id
      WHERE mr.old_storage_path = $1
        AND m.deleted_at IS NULL
      LIMIT 1
    `,
    [oldStoragePath],
  );

  return result.rows[0] ?? null;
}

/*
 * --------------------------------------------------------------------------
 * Rename support
 *
 * The filesystem operation is intentionally NOT done here.
 * image-pipeline.ts generates the replacement files. This function
 * records the old paths and replaces the variant rows inside one
 * database transaction.
 * --------------------------------------------------------------------------
 */

export async function replaceMediaVariants(
  mediaId: string,
  variants: GeneratedVariant[],
): Promise<MediaVariantRow[]> {
  if (variants.length === 0) {
    throw new Error('Media must contain at least one variant');
  }

  const client = await db.connect();

  try {
    await client.query('BEGIN');

    const existingResult = await client.query<MediaVariantRow>(
      `
        SELECT
          ${MEDIA_VARIANT_COLUMNS}
        FROM media_variants mv
        WHERE mv.media_id = $1
        FOR UPDATE
      `,
      [mediaId],
    );

    for (const existing of existingResult.rows) {
      await client.query(
        `
          INSERT INTO media_redirects (
            media_id,
            variant,
            width,
            old_storage_path
          )
          VALUES ($1, $2, $3, $4)
          ON CONFLICT (old_storage_path) DO NOTHING
        `,
        [
          existing.media_id,
          existing.variant,
          existing.width,
          existing.storage_path,
        ],
      );
    }

    await client.query(
      `DELETE FROM media_variants WHERE media_id = $1`,
      [mediaId],
    );

    const newVariants: MediaVariantRow[] = [];

    for (const variant of variants) {
      const result = await client.query<MediaVariantRow>(
        `
          INSERT INTO media_variants (
            media_id,
            variant,
            width,
            height,
            storage_path,
            mime_type,
            size_bytes
          )
          VALUES ($1, $2, $3, $4, $5, $6, $7)
          RETURNING *
        `,
        [
          mediaId,
          variant.variant,
          variant.width,
          variant.height,
          variant.storagePath,
          variant.mimeType,
          variant.sizeBytes,
        ],
      );

      newVariants.push(result.rows[0]);
    }

    await client.query(
      `UPDATE media SET updated_at = NOW() WHERE id = $1`,
      [mediaId],
    );

    await client.query('COMMIT');

    return newVariants;
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

/*
 * --------------------------------------------------------------------------
 * Media relations — bulk sync (checkbox-group style)
 * --------------------------------------------------------------------------
 */

export async function getArticleMedia(
  articleId: string,
): Promise<MediaWithVariants[]> {
  const mediaResult = await db.query<MediaRow>(
    `
      SELECT
        ${MEDIA_COLUMNS}
      FROM media m
      INNER JOIN article_media am
        ON am.media_id = m.id
      WHERE am.article_id = $1
        AND m.deleted_at IS NULL
      ORDER BY
        am.sort_order ASC,
        m.id ASC
    `,
    [articleId],
  );

  return attachVariants(mediaResult.rows);
}

export async function getProjectMedia(
  projectId: string,
): Promise<MediaWithVariants[]> {
  const mediaResult = await db.query<MediaRow>(
    `
      SELECT
        ${MEDIA_COLUMNS}
      FROM media m
      INNER JOIN project_media pm
        ON pm.media_id = m.id
      WHERE pm.project_id = $1
        AND m.deleted_at IS NULL
      ORDER BY
        pm.sort_order ASC,
        m.id ASC
    `,
    [projectId],
  );

  return attachVariants(mediaResult.rows);
}

export async function setArticleMedia(
  articleId: string,
  mediaIds: string[],
): Promise<void> {
  await syncMediaRelation('article_media', 'article_id', articleId, mediaIds);
}

export async function setProjectMedia(
  projectId: string,
  mediaIds: string[],
): Promise<void> {
  await syncMediaRelation('project_media', 'project_id', projectId, mediaIds);
}

// Thin, union-typed wrapper around the shared syncRelation() — kept
// separate from setArticleMedia/setProjectMedia's callers so the
// table/owner-column pairing stays compile-time checked here rather
// than relying on syncRelation's own (string, string) signature.
async function syncMediaRelation(
  table: 'article_media' | 'project_media',
  ownerColumn: 'article_id' | 'project_id',
  ownerId: string,
  mediaIds: string[],
): Promise<void> {
  await syncRelation({
    table,
    ownerColumn,
    ownerId,
    relatedColumn: 'media_id',
    relatedIds: mediaIds,
    ordered: true,
  });
}

/*
 * --------------------------------------------------------------------------
 * Single relation operations — attach/detach one image at a time,
 * for the inline uploader on Article/Project edit pages
 * --------------------------------------------------------------------------
 */

export async function attachMediaToArticle(
  articleId: string,
  mediaId: string,
  sortOrder?: number,
): Promise<void> {
  const result = await db.query<{ next_order: number }>(
    `
      SELECT COALESCE(MAX(sort_order), -1) + 1 AS next_order
      FROM article_media
      WHERE article_id = $1
    `,
    [articleId],
  );

  const order = sortOrder ?? Number(result.rows[0]?.next_order ?? 0);

  await db.query(
    `
      INSERT INTO article_media (
        article_id,
        media_id,
        sort_order
      )
      VALUES ($1, $2, $3)
      ON CONFLICT (article_id, media_id)
      DO UPDATE SET sort_order = EXCLUDED.sort_order
    `,
    [articleId, mediaId, order],
  );
}

export async function detachMediaFromArticle(
  articleId: string,
  mediaId: string,
): Promise<void> {
  await db.query(
    `
      DELETE FROM article_media
      WHERE article_id = $1
        AND media_id = $2
    `,
    [articleId, mediaId],
  );
}

export async function attachMediaToProject(
  projectId: string,
  mediaId: string,
  sortOrder?: number,
): Promise<void> {
  const result = await db.query<{ next_order: number }>(
    `
      SELECT COALESCE(MAX(sort_order), -1) + 1 AS next_order
      FROM project_media
      WHERE project_id = $1
    `,
    [projectId],
  );

  const order = sortOrder ?? Number(result.rows[0]?.next_order ?? 0);

  await db.query(
    `
      INSERT INTO project_media (
        project_id,
        media_id,
        sort_order
      )
      VALUES ($1, $2, $3)
      ON CONFLICT (project_id, media_id)
      DO UPDATE SET sort_order = EXCLUDED.sort_order
    `,
    [projectId, mediaId, order],
  );
}

export async function detachMediaFromProject(
  projectId: string,
  mediaId: string,
): Promise<void> {
  await db.query(
    `
      DELETE FROM project_media
      WHERE project_id = $1
        AND media_id = $2
    `,
    [projectId, mediaId],
  );
}

/*
 * --------------------------------------------------------------------------
 * Media usage — checked before hard delete. Structural attachment
 * only (article_media/project_media). Does not scan markdown
 * content text for manually-pasted references — that's a real gap
 * for images uploaded before inline attach existed, acceptable
 * since inline attach is becoming the primary path going forward.
 * --------------------------------------------------------------------------
 */

export async function getMediaUsage(
  mediaId: string,
): Promise<{
  articles: string[];
  projects: string[];
}> {
  const [articles, projects] = await Promise.all([
    db.query<{ article_id: string }>(
      `
        SELECT article_id
        FROM article_media
        WHERE media_id = $1
        ORDER BY article_id
      `,
      [mediaId],
    ),

    db.query<{ project_id: string }>(
      `
        SELECT project_id
        FROM project_media
        WHERE media_id = $1
        ORDER BY project_id
      `,
      [mediaId],
    ),
  ]);

  return {
    articles: articles.rows.map((row) => row.article_id),
    projects: projects.rows.map((row) => row.project_id),
  };
}

export async function isMediaInUse(mediaId: string): Promise<boolean> {
  const result = await db.query<{ used: boolean }>(
    `
      SELECT EXISTS (
        SELECT 1 FROM article_media WHERE media_id = $1
        UNION ALL
        SELECT 1 FROM project_media WHERE media_id = $1
      ) AS used
    `,
    [mediaId],
  );

  return result.rows[0]?.used ?? false;
}

/*
 * --------------------------------------------------------------------------
 * Cover / gallery / inline roles
 * --------------------------------------------------------------------------
 */

export type MediaRole = 'gallery' | 'cover' | 'inline';

export async function setArticleMediaRole(
  articleId: string,
  mediaId: string,
  role: MediaRole,
): Promise<void> {
  await db.query(
    `
      UPDATE article_media
      SET role = $3
      WHERE article_id = $1
        AND media_id = $2
    `,
    [articleId, mediaId, role],
  );
}

export async function setProjectMediaRole(
  projectId: string,
  mediaId: string,
  role: MediaRole,
): Promise<void> {
  await db.query(
    `
      UPDATE project_media
      SET role = $3
      WHERE project_id = $1
        AND media_id = $2
    `,
    [projectId, mediaId, role],
  );
}

export async function getArticleMediaByRole(
  articleId: string,
  role: MediaRole,
): Promise<MediaWithVariants[]> {
  const result = await db.query<MediaRow>(
    `
      SELECT
        ${MEDIA_COLUMNS}
      FROM media m
      INNER JOIN article_media am
        ON am.media_id = m.id
      WHERE am.article_id = $1
        AND am.role = $2
        AND m.deleted_at IS NULL
      ORDER BY
        am.sort_order ASC,
        m.id ASC
    `,
    [articleId, role],
  );

  return attachVariants(result.rows);
}

export async function getProjectMediaByRole(
  projectId: string,
  role: MediaRole,
): Promise<MediaWithVariants[]> {
  const result = await db.query<MediaRow>(
    `
      SELECT
        ${MEDIA_COLUMNS}
      FROM media m
      INNER JOIN project_media pm
        ON pm.media_id = m.id
      WHERE pm.project_id = $1
        AND pm.role = $2
        AND m.deleted_at IS NULL
      ORDER BY
        pm.sort_order ASC,
        m.id ASC
    `,
    [projectId, role],
  );

  return attachVariants(result.rows);
}

/*
 * --------------------------------------------------------------------------
 * Utility: pick a variant given a target width / thumbnail
 * --------------------------------------------------------------------------
 */

export async function getBestFullVariant(
  mediaId: string,
  requestedWidth: number,
): Promise<MediaVariantRow | null> {
  const result = await db.query<MediaVariantRow>(
    `
      SELECT
        ${MEDIA_VARIANT_COLUMNS}
      FROM media_variants mv
      WHERE mv.media_id = $1
        AND mv.variant = 'full'
      ORDER BY
        CASE
          WHEN mv.width >= $2 THEN mv.width
          ELSE 2147483647
        END ASC,
        mv.width DESC
      LIMIT 1
    `,
    [mediaId, requestedWidth],
  );

  return result.rows[0] ?? null;
}

export async function getThumbnail(
  mediaId: string,
): Promise<MediaVariantRow | null> {
  const result = await db.query<MediaVariantRow>(
    `
      SELECT
        ${MEDIA_VARIANT_COLUMNS}
      FROM media_variants mv
      WHERE mv.media_id = $1
        AND mv.variant = 'thumb'
      ORDER BY mv.width ASC
      LIMIT 1
    `,
    [mediaId],
  );

  return result.rows[0] ?? null;
}

export async function searchMedia(
  query: string,
  excludeIds: string[],
  limit = 24,
  offset = 0,
): Promise<{
  items: MediaPickerItem[];
  hasMore: boolean;
}> {
  const result = await db.query<{
    id: string;
    title: string | null;
    filename: string;
    alt_text: string;
    caption: string | null;
    thumb_path: string | null;
    full_path: string;
  }>(
    `
      SELECT
        m.id,
        m.title,
        m.filename,
        m.alt_text,
        m.caption,
        thumb.storage_path AS thumb_path,
        full_variant.storage_path AS full_path
      FROM media m

      LEFT JOIN LATERAL (
        SELECT
          mv.storage_path
        FROM media_variants mv
        WHERE mv.media_id = m.id
          AND mv.variant = 'thumb'
        ORDER BY mv.width ASC
        LIMIT 1
      ) thumb ON true

      INNER JOIN LATERAL (
        SELECT
          mv.storage_path
        FROM media_variants mv
        WHERE mv.media_id = m.id
          AND mv.variant = 'full'
        ORDER BY mv.width DESC
        LIMIT 1
      ) full_variant ON true

      WHERE m.deleted_at IS NULL
        AND (
          $1 = ''
          OR m.title ILIKE $2
          OR m.filename ILIKE $2
          OR m.slug ILIKE $2
        )
        AND NOT (
          m.id = ANY($3::bigint[])
        )

      ORDER BY m.created_at DESC

      LIMIT $4
      OFFSET $5
    `,
    [
      query,
      `%${query}%`,
      excludeIds,
      limit + 1,
      offset,
    ],
  );

  const hasMore =
    result.rows.length > limit;

  const rows =
    result.rows.slice(0, limit);

  return {
    items: rows.map((row) => ({
      id: row.id,
      label:
        row.title ??
        row.filename,
      thumbPath:
        row.thumb_path ??
        undefined,
      fullPath:
        row.full_path,
      altText:
        row.alt_text,
      caption:
        row.caption ??
        undefined,
    })),
    hasMore,
  };
}

export class MediaSlugConflictError extends Error {}