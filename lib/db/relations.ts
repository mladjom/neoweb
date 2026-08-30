import { db } from './client';

type SyncRelationParams = {
  table: string;
  ownerColumn: string;
  ownerId: string;
  relatedColumn: string;
  relatedIds: string[];
  ordered?: boolean;
};

/**
 * Replaces the full set of related rows for one owner in a
 * many-to-many join table: deletes existing rows for that owner,
 * then re-inserts the given related IDs.
 *
 * `table`/`ownerColumn`/`relatedColumn` are always hardcoded string
 * literals passed by typed wrapper functions below (e.g.
 * setArticleCategories) — never user input. That's what makes the
 * string interpolation into SQL safe here. If this function is ever
 * changed to accept a table/column name from a request or form
 * field, that safety no longer holds — don't do that.
 */
export async function syncRelation(
  params: SyncRelationParams,
): Promise<void> {
  const {
    table,
    ownerColumn,
    ownerId,
    relatedColumn,
    relatedIds,
    ordered = false,
  } = params;

  const client = await db.connect();

  try {
    await client.query('BEGIN');

    await client.query(
      `DELETE FROM ${table} WHERE ${ownerColumn} = $1`,
      [ownerId],
    );

    for (let i = 0; i < relatedIds.length; i += 1) {
      if (ordered) {
        await client.query(
          `
            INSERT INTO ${table} (${ownerColumn}, ${relatedColumn}, sort_order)
            VALUES ($1, $2, $3)
          `,
          [ownerId, relatedIds[i], i],
        );
      } else {
        await client.query(
          `
            INSERT INTO ${table} (${ownerColumn}, ${relatedColumn})
            VALUES ($1, $2)
          `,
          [ownerId, relatedIds[i]],
        );
      }
    }

    await client.query('COMMIT');
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}