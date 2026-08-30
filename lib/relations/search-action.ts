'use server';

import { requireAdmin } from '@/lib/auth/require-admin';

import {
  searchArticles,
} from '@/lib/db/articles';

import {
  searchNotes,
} from '@/lib/db/notes';

import {
  searchProjects,
} from '@/lib/db/projects';

import {
  searchCategories,
  searchTags,
} from '@/lib/db/taxonomy';

import {
  searchMedia,
} from '@/lib/db/media';

import type {
  MediaPickerItem,
  RelationItem,
} from '@/lib/db/types';

export type NonMediaRelationEntityType =
  | 'article'
  | 'category'
  | 'tag'
  | 'note'
  | 'project';

export type RelationEntityType =
  | NonMediaRelationEntityType
  | 'media';

type RelationSearchParams = {
  query: string;
  excludeIds: string[];
  offset?: number;
};

export type RelationSearchResult = {
  items: RelationItem[];
  hasMore: boolean;
};

export type MediaSearchResult = {
  items: MediaPickerItem[];
  hasMore: boolean;
};

export async function searchRelationItems(
  params: RelationSearchParams & {
    type: NonMediaRelationEntityType;
  },
): Promise<RelationSearchResult>;

export async function searchRelationItems(
  params: RelationSearchParams & {
    type: 'media';
  },
): Promise<MediaSearchResult>;

export async function searchRelationItems(
  params: RelationSearchParams & {
    type: RelationEntityType;
  },
): Promise<
  RelationSearchResult | MediaSearchResult
> {
  await requireAdmin();

  const {
    type,
    query,
    excludeIds,
    offset = 0,
  } = params;

  switch (type) {
    case 'article':
      return searchArticles(
        query,
        excludeIds,
        30,
        offset,
      );

    case 'category':
      return searchCategories(
        query,
        excludeIds,
        30,
        offset,
      );

    case 'tag':
      return searchTags(
        query,
        excludeIds,
        30,
        offset,
      );

    case 'note':
      return searchNotes(
        query,
        excludeIds,
        30,
        offset,
      );

    case 'project':
      return searchProjects(
        query,
        excludeIds,
        30,
        offset,
      );

    case 'media':
      return searchMedia(
        query,
        excludeIds,
        24,
        offset,
      );
  }
}