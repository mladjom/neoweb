'use server';

import { requireAdmin } from '@/lib/auth/require-admin';

import {
  getOrCreateCategoryByName,
  getOrCreateTagByName,
} from '@/lib/db/taxonomy';

import type { RelationItem } from '@/lib/db/types';

// Only category/tag support "create new" today — they're a plain
// name (+ auto-slug), unlike articles/notes (full markdown content)
// or projects (its own multi-field form), which don't fit an inline
// quick-create the same way.
export type CreatableRelationEntityType = 'category' | 'tag';

export type RelationCreateResult = {
  item: RelationItem;
  created: boolean;
};

export async function createRelationItem(params: {
  type: CreatableRelationEntityType;
  name: string;
}): Promise<RelationCreateResult> {
  await requireAdmin();

  const name = params.name.trim();

  if (!name) {
    throw new Error('Name is required');
  }

  switch (params.type) {
    case 'category': {
      const { category, created } =
        await getOrCreateCategoryByName(name);

      return {
        item: {
          id: category.id,
          label: category.name,
          sublabel: category.slug,
        },
        created,
      };
    }

    case 'tag': {
      const { tag, created } = await getOrCreateTagByName(name);

      return {
        item: { id: tag.id, label: tag.name, sublabel: tag.slug },
        created,
      };
    }
  }
}
