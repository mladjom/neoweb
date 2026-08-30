import { db } from './client';
import { slugify } from '@/lib/utils/slugify';
import type {
  ArticleRow,
  CategoryRow,
  ProjectRow,
  TagRow,
  RelationItem,
} from './types';

export async function getCategoryById(
  id: string,
): Promise<CategoryRow | null> {
  const result = await db.query<CategoryRow>(
    `
      SELECT
        id,
        parent_id,
        name,
        slug,
        description,
        created_at,
        updated_at,
        deleted_at
      FROM categories
      WHERE id = $1
    `,
    [id],
  );

  return result.rows[0] ?? null;
}


export async function getCategoryBySlug(
  slug: string,
): Promise<CategoryRow | null> {
  const result = await db.query<CategoryRow>(
    `
      SELECT
        id,
        parent_id,
        name,
        slug,
        description,
        created_at,
        updated_at,
        deleted_at
      FROM categories
      WHERE slug = $1
    `,
    [slug],
  );

  return result.rows[0] ?? null;
}


export async function listCategories(): Promise<CategoryRow[]> {
  const result = await db.query<CategoryRow>(
    `
      SELECT
        id,
        parent_id,
        name,
        slug,
        description,
        created_at,
        updated_at,
        deleted_at
      FROM categories
      WHERE deleted_at IS NULL
      ORDER BY name ASC
    `,
  );

  return result.rows;
}

/**
 * Every category regardless of deleted_at — the "All" tab, and
 * used to build parent-name lookups that must resolve correctly
 * even when the parent itself is in the trash view.
 */
export async function listAllCategories(): Promise<CategoryRow[]> {
  const result = await db.query<CategoryRow>(
    `
      SELECT
        id,
        parent_id,
        name,
        slug,
        description,
        created_at,
        updated_at,
        deleted_at
      FROM categories
      ORDER BY name ASC
    `,
  );

  return result.rows;
}

export async function listDeletedCategories(): Promise<CategoryRow[]> {
  const result = await db.query<CategoryRow>(
    `
      SELECT
        id,
        parent_id,
        name,
        slug,
        description,
        created_at,
        updated_at,
        deleted_at
      FROM categories
      WHERE deleted_at IS NOT NULL
      ORDER BY deleted_at DESC
    `,
  );

  return result.rows;
}

export async function countCategories(): Promise<number> {
  const result = await db.query<{ count: number }>(
    `SELECT COUNT(*)::int AS count FROM categories WHERE deleted_at IS NULL`,
  );

  return result.rows[0].count;
}


/** Active-only — public-facing (a category page listing its children). */
export async function listChildCategories(
  parentId: string,
): Promise<CategoryRow[]> {
  const result = await db.query<CategoryRow>(
    `
      SELECT
        id,
        parent_id,
        name,
        slug,
        description,
        created_at,
        updated_at,
        deleted_at
      FROM categories
      WHERE parent_id = $1
        AND deleted_at IS NULL
      ORDER BY name ASC
    `,
    [parentId],
  );

  return result.rows;
}


export async function listRootCategories(): Promise<CategoryRow[]> {
  const result = await db.query<CategoryRow>(
    `
      SELECT
        id,
        parent_id,
        name,
        slug,
        description,
        created_at,
        updated_at,
        deleted_at
      FROM categories
      WHERE parent_id IS NULL
        AND deleted_at IS NULL
      ORDER BY name ASC
    `,
  );

  return result.rows;
}


export async function createCategory(params: {
  name: string;
  slug: string;
  parentId?: string | null;
  description?: string | null;
}): Promise<CategoryRow> {
  const result = await db.query<CategoryRow>(
    `
      INSERT INTO categories (
        parent_id,
        name,
        slug,
        description
      )
      VALUES ($1, $2, $3, $4)
      RETURNING
        id,
        parent_id,
        name,
        slug,
        description,
        created_at,
        updated_at,
        deleted_at
    `,
    [
      params.parentId ?? null,
      params.name,
      params.slug,
      params.description ?? null,
    ],
  );

  return result.rows[0];
}

/**
 * Used by AdminRelationPicker's "create new" affordance — resolves a
 * typed name to an existing active (top-level) category with the same
 * slug if one exists, or creates a new one. A soft-deleted category
 * with a matching slug doesn't count as "already exists" here: the
 * partial unique index allows the new insert, so this creates a
 * distinct active row rather than silently reattaching a trashed one.
 */
export async function getOrCreateCategoryByName(
  name: string,
): Promise<{ category: CategoryRow; created: boolean }> {
  const slug = slugify(name);
  const existing = await getCategoryBySlug(slug);

  if (existing && existing.deleted_at === null) {
    return { category: existing, created: false };
  }

  const category = await createCategory({ name, slug });
  return { category, created: true };
}


export async function getTagById(
  id: string,
): Promise<TagRow | null> {
  const result = await db.query<TagRow>(
    `
      SELECT
        id,
        name,
        slug,
        created_at,
        updated_at,
        deleted_at
      FROM tags
      WHERE id = $1
    `,
    [id],
  );

  return result.rows[0] ?? null;
}


export async function getTagBySlug(
  slug: string,
): Promise<TagRow | null> {
  const result = await db.query<TagRow>(
    `
      SELECT
        id,
        name,
        slug,
        created_at,
        updated_at,
        deleted_at
      FROM tags
      WHERE slug = $1
    `,
    [slug],
  );

  return result.rows[0] ?? null;
}


export async function listTags(): Promise<TagRow[]> {
  const result = await db.query<TagRow>(
    `
      SELECT
        id,
        name,
        slug,
        created_at,
        updated_at,
        deleted_at
      FROM tags
      WHERE deleted_at IS NULL
      ORDER BY name ASC
    `,
  );

  return result.rows;
}

export async function listAllTags(): Promise<TagRow[]> {
  const result = await db.query<TagRow>(
    `
      SELECT
        id,
        name,
        slug,
        created_at,
        updated_at,
        deleted_at
      FROM tags
      ORDER BY name ASC
    `,
  );

  return result.rows;
}

export async function listDeletedTags(): Promise<TagRow[]> {
  const result = await db.query<TagRow>(
    `
      SELECT
        id,
        name,
        slug,
        created_at,
        updated_at,
        deleted_at
      FROM tags
      WHERE deleted_at IS NOT NULL
      ORDER BY deleted_at DESC
    `,
  );

  return result.rows;
}

export async function countTags(): Promise<number> {
  const result = await db.query<{ count: number }>(
    `SELECT COUNT(*)::int AS count FROM tags WHERE deleted_at IS NULL`,
  );

  return result.rows[0].count;
}


export async function createTag(params: {
  name: string;
  slug: string;
}): Promise<TagRow> {
  const result = await db.query<TagRow>(
    `
      INSERT INTO tags (
        name,
        slug
      )
      VALUES ($1, $2)
      RETURNING
        id,
        name,
        slug,
        created_at,
        updated_at,
        deleted_at
    `,
    [params.name, params.slug],
  );

  return result.rows[0];
}

/**
 * Used by AdminRelationPicker's "create new" affordance — same
 * resolve-or-create logic as getOrCreateCategoryByName, see there for
 * why a soft-deleted match doesn't count as "already exists".
 */
export async function getOrCreateTagByName(
  name: string,
): Promise<{ tag: TagRow; created: boolean }> {
  const slug = slugify(name);
  const existing = await getTagBySlug(slug);

  if (existing && existing.deleted_at === null) {
    return { tag: existing, created: false };
  }

  const tag = await createTag({ name, slug });
  return { tag, created: true };
}

export async function getCategoryArticles(
  categoryId: string,
): Promise<ArticleRow[]> {
  const result = await db.query<ArticleRow>(
    `
      SELECT
        a.id,
        a.author_id,
        a.title,
        a.slug,
        a.excerpt,
        a.content,
        a.status,
        a.published_at,
        a.created_at,
        a.updated_at
      FROM articles a
      INNER JOIN article_categories ac
        ON ac.article_id = a.id
      WHERE ac.category_id = $1
        AND a.status = 'published'
      ORDER BY a.published_at DESC NULLS LAST, a.id DESC
    `,
    [categoryId],
  );

  return result.rows;
}


// Public-facing — published, non-deleted projects only. Previously had
// no filter at all (unlike getCategoryArticles' status = 'published'),
// so a draft/archived/deleted project stayed reachable through its
// category page even with the main /projects listing gated.
export async function getCategoryProjects(
  categoryId: string,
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
        p.publish_status,
        p.started_at,
        p.completed_at,
        p.created_at,
        p.updated_at,
        p.deleted_at
      FROM projects p
      INNER JOIN project_categories pc
        ON pc.project_id = p.id
      WHERE pc.category_id = $1
        AND p.publish_status = 'published'
        AND p.deleted_at IS NULL
      ORDER BY p.created_at DESC
    `,
    [categoryId],
  );

  return result.rows;
}


export async function getTagArticles(
  tagId: string,
): Promise<ArticleRow[]> {
  const result = await db.query<ArticleRow>(
    `
      SELECT
        a.id,
        a.author_id,
        a.title,
        a.slug,
        a.excerpt,
        a.content,
        a.status,
        a.published_at,
        a.created_at,
        a.updated_at
      FROM articles a
      INNER JOIN article_tags at
        ON at.article_id = a.id
      WHERE at.tag_id = $1
        AND a.status = 'published'
      ORDER BY a.published_at DESC NULLS LAST, a.id DESC
    `,
    [tagId],
  );

  return result.rows;
}


// Public-facing — published, non-deleted projects only. See
// getCategoryProjects for why the filter matters.
export async function getTagProjects(
  tagId: string,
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
        p.publish_status,
        p.started_at,
        p.completed_at,
        p.created_at,
        p.updated_at,
        p.deleted_at
      FROM projects p
      INNER JOIN project_tags pt
        ON pt.project_id = p.id
      WHERE pt.tag_id = $1
        AND p.publish_status = 'published'
        AND p.deleted_at IS NULL
      ORDER BY p.created_at DESC
    `,
    [tagId],
  );

  return result.rows;
}

export async function updateCategory(
  id: string,
  params: {
    name: string;
    slug: string;
    parentId?: string | null;
    description?: string | null;
  },
): Promise<CategoryRow | null> {
  const result = await db.query<CategoryRow>(
    `
      UPDATE categories
      SET
        parent_id = $2,
        name = $3,
        slug = $4,
        description = $5,
        updated_at = NOW()
      WHERE id = $1
      RETURNING
        id, parent_id, name, slug, description, created_at, updated_at, deleted_at
    `,
    [id, params.parentId ?? null, params.name, params.slug, params.description ?? null],
  );

  return result.rows[0] ?? null;
}

export class CategoryRestoreConflictError extends Error {}

type CategoryChildStrategy = 'promote' | 'trash';
type CategoryChildStrategyOnHardDelete = CategoryChildStrategy | 'delete';

/**
 * Soft-delete a category, with an explicit choice for what
 * happens to its children (docs/CRUD.md: "deleting a category
 * must never silently decide what happens to its children").
 * 'promote' sets children's parent_id to NULL (they stay active,
 * top-level); 'trash' soft-deletes them alongside the parent. A
 * childless category is unaffected by the choice either way, so
 * callers with no children to ask about can pass either value.
 */
export async function softDeleteCategory(
  id: string,
  childStrategy: CategoryChildStrategy = 'trash',
): Promise<CategoryRow | null> {
  const client = await db.connect();

  try {
    await client.query('BEGIN');

    if (childStrategy === 'promote') {
      await client.query(
        `UPDATE categories SET parent_id = NULL, updated_at = NOW() WHERE parent_id = $1`,
        [id],
      );
    } else {
      await client.query(
        `
          UPDATE categories
          SET deleted_at = NOW(), updated_at = NOW()
          WHERE parent_id = $1
            AND deleted_at IS NULL
        `,
        [id],
      );
    }

    const result = await client.query<CategoryRow>(
      `
        UPDATE categories
        SET deleted_at = NOW(), updated_at = NOW()
        WHERE id = $1
          AND deleted_at IS NULL
        RETURNING *
      `,
      [id],
    );

    await client.query('COMMIT');

    return result.rows[0] ?? null;
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

/**
 * Restore checks slug availability against ACTIVE rows only,
 * same predicate as categories_slug_unique_active. Per
 * docs/CRUD.md, restoring a category never reconstructs
 * hierarchy that a prior promote-children choice changed —
 * this only clears the category's own deleted_at, nothing about
 * its former children.
 */
export async function restoreCategory(id: string): Promise<CategoryRow> {
  const client = await db.connect();

  try {
    await client.query('BEGIN');

    const existingResult = await client.query<CategoryRow>(
      `SELECT * FROM categories WHERE id = $1 AND deleted_at IS NOT NULL FOR UPDATE`,
      [id],
    );

    const existing = existingResult.rows[0];

    if (!existing) {
      throw new Error('Category not found or not deleted');
    }

    const conflictResult = await client.query<{ id: string }>(
      `
        SELECT id FROM categories
        WHERE slug = $1
          AND deleted_at IS NULL
          AND id != $2
      `,
      [existing.slug, id],
    );

    if (conflictResult.rows.length > 0) {
      await client.query('ROLLBACK');
      throw new CategoryRestoreConflictError(existing.slug);
    }

    const restoreResult = await client.query<CategoryRow>(
      `
        UPDATE categories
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
 * Hard-delete a category, with the three-way child choice
 * docs/CRUD.md requires: promote (parent_id → NULL), trash
 * (soft-delete children with the parent), or delete (hard-delete
 * children too — irreversible, the caller is responsible for a
 * strong confirm). Grandchildren aren't touched explicitly here:
 * categories.parent_id is ON DELETE SET NULL, so hard-deleting a
 * child that itself has children auto-promotes those
 * grandchildren via the FK, independent of this function.
 */
export async function hardDeleteCategory(
  id: string,
  childStrategy: CategoryChildStrategyOnHardDelete = 'trash',
): Promise<boolean> {
  const client = await db.connect();

  try {
    await client.query('BEGIN');

    if (childStrategy === 'promote') {
      await client.query(
        `UPDATE categories SET parent_id = NULL, updated_at = NOW() WHERE parent_id = $1`,
        [id],
      );
    } else if (childStrategy === 'trash') {
      await client.query(
        `
          UPDATE categories
          SET deleted_at = NOW(), updated_at = NOW()
          WHERE parent_id = $1
            AND deleted_at IS NULL
        `,
        [id],
      );
    } else {
      await client.query(
        `DELETE FROM categories WHERE parent_id = $1`,
        [id],
      );
    }

    const result = await client.query(
      `DELETE FROM categories WHERE id = $1`,
      [id],
    );

    await client.query('COMMIT');

    return (result.rowCount ?? 0) > 0;
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

export async function updateTag(
  id: string,
  params: { name: string; slug: string },
): Promise<TagRow | null> {
  const result = await db.query<TagRow>(
    `
      UPDATE tags
      SET name = $2, slug = $3, updated_at = NOW()
      WHERE id = $1
      RETURNING id, name, slug, created_at, updated_at, deleted_at
    `,
    [id, params.name, params.slug],
  );

  return result.rows[0] ?? null;
}

export class TagRestoreConflictError extends Error {}

export async function softDeleteTag(id: string): Promise<TagRow | null> {
  const result = await db.query<TagRow>(
    `
      UPDATE tags
      SET deleted_at = NOW(), updated_at = NOW()
      WHERE id = $1
        AND deleted_at IS NULL
      RETURNING *
    `,
    [id],
  );

  return result.rows[0] ?? null;
}

export async function restoreTag(id: string): Promise<TagRow> {
  const client = await db.connect();

  try {
    await client.query('BEGIN');

    const existingResult = await client.query<TagRow>(
      `SELECT * FROM tags WHERE id = $1 AND deleted_at IS NOT NULL FOR UPDATE`,
      [id],
    );

    const existing = existingResult.rows[0];

    if (!existing) {
      throw new Error('Tag not found or not deleted');
    }

    const conflictResult = await client.query<{ id: string }>(
      `
        SELECT id FROM tags
        WHERE slug = $1
          AND deleted_at IS NULL
          AND id != $2
      `,
      [existing.slug, id],
    );

    if (conflictResult.rows.length > 0) {
      await client.query('ROLLBACK');
      throw new TagRestoreConflictError(existing.slug);
    }

    const restoreResult = await client.query<TagRow>(
      `
        UPDATE tags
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

export async function hardDeleteTag(id: string): Promise<boolean> {
  const result = await db.query(
    `DELETE FROM tags WHERE id = $1`,
    [id],
  );

  return (result.rowCount ?? 0) > 0;
}

export async function searchTags(
  query: string,
  excludeIds: string[],
  limit = 30,
  offset = 0,
): Promise<{ items: RelationItem[]; hasMore: boolean }> {
  const result = await db.query<{ id: string; name: string; slug: string }>(
    `
      SELECT id, name, slug
      FROM tags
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
    items: rows.map((r) => ({ id: r.id, label: r.name, sublabel: r.slug })),
    hasMore,
  };
}

export async function searchCategories(
  query: string,
  excludeIds: string[],
  limit = 30,
  offset = 0,
): Promise<{
  items: RelationItem[];
  hasMore: boolean;
}> {
  const result = await db.query<{
    id: string;
    name: string;
    slug: string;
  }>(
    `
      SELECT id, name, slug
      FROM categories
      WHERE deleted_at IS NULL
        AND ($1 = '' OR name ILIKE $2 OR slug ILIKE $2)
        AND NOT (id = ANY($3::bigint[]))
      ORDER BY name ASC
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
      label: row.name,
      sublabel: row.slug,
    })),
    hasMore,
  };
}