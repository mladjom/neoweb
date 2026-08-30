import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getTranslations } from 'next-intl/server';
import { Pencil, Trash2, RotateCcw } from 'lucide-react';

import AdminPageHeader from '@/components/admin/AdminPageHeader';
import AdminRowActions from '@/components/admin/AdminRowActions';
import AdminTabs from '@/components/admin/AdminTabs';

import { requireAdmin } from '@/lib/auth/require-admin';
import { getDeletionFilter } from '@/lib/admin/deletion-filter';

import {
  listTags,
  listAllTags,
  listDeletedTags,
  softDeleteTag,
  restoreTag,
  hardDeleteTag,
  TagRestoreConflictError,
} from '@/lib/db/taxonomy';

export const dynamic = 'force-dynamic';

type TagsPageProps = {
  searchParams: Promise<{
    filter?: string;
    restored?: string;
    error?: string;
  }>;
};

async function softDeleteTagAction(id: string): Promise<void> {
  'use server';

  await requireAdmin();
  await softDeleteTag(id);
  redirect('/admin/tags?filter=active');
}

async function restoreTagAction(id: string): Promise<void> {
  'use server';

  await requireAdmin();

  try {
    await restoreTag(id);
    redirect('/admin/tags?filter=trash&restored=1');
  } catch (error) {
    if (error instanceof TagRestoreConflictError) {
      redirect('/admin/tags?filter=trash&error=slugConflict');
    }
    throw error;
  }
}

async function hardDeleteTagAction(id: string): Promise<void> {
  'use server';

  await requireAdmin();
  await hardDeleteTag(id);
  redirect('/admin/tags?filter=trash');
}

export default async function AdminTagsPage({
  searchParams,
}: TagsPageProps) {
  const { filter, restored, error } = await searchParams;

  const t = await getTranslations('admin.tags');

  await requireAdmin();

  const deletionFilter = getDeletionFilter(filter);

  const tags =
    deletionFilter === 'trash'
      ? await listDeletedTags()
      : deletionFilter === 'all'
        ? await listAllTags()
        : await listTags();

  const isTrashView = deletionFilter === 'trash';

  return (
    <div className="admin-page">
      <AdminPageHeader
        title={t('title')}
        description={t('description')}
        action={
          <Link href="/admin/tags/new" className="button button--primary">
            {t('new')}
          </Link>
        }
      />

      <AdminTabs
        basePath="/admin/tags"
        current={deletionFilter}
        ariaLabel={t('filters.label')}
        labels={{
          active: t('filters.active'),
          all: t('filters.all'),
          trash: t('filters.trash'),
        }}
      />

      {restored === '1' && (
        <p className="form-success" role="status">
          {t('list.restored')}
        </p>
      )}

      {error === 'slugConflict' && (
        <p className="form-error" role="alert">
          {t('list.restoreSlugConflict')}
        </p>
      )}

      <section className="admin-page__content">
        {tags.length === 0 ? (
          <p>{isTrashView ? t('list.noDeletedTags') : t('list.noTags')}</p>
        ) : (
          <table>
            <thead>
              <tr>
                <th scope="col">{t('list.name')}</th>
                <th scope="col">
                  {isTrashView ? t('list.deletedAt') : t('list.updated')}
                </th>
                <th scope="col">{t('list.actions')}</th>
              </tr>
            </thead>
            <tbody>
              {tags.map((tag) => {
                const isDeleted = tag.deleted_at !== null;

                return (
                  <tr key={tag.id}>
                    <td>
                      {isDeleted ? (
                        <span className="admin-page__deleted-label">
                          {tag.name}
                        </span>
                      ) : (
                        <Link href={`/admin/tags/${tag.id}`}>{tag.name}</Link>
                      )}
                      <div><code>{tag.slug}</code></div>
                    </td>

                    <td>
                      {isTrashView
                        ? tag.deleted_at?.toLocaleDateString()
                        : tag.updated_at.toLocaleDateString()}

                      {isDeleted && (
                        <span className="admin-badge admin-badge--deleted">
                          {t('list.deletedBadge')}
                        </span>
                      )}
                    </td>

                    <td>
                      <AdminRowActions
                        actions={
                          isDeleted
                            ? [
                                {
                                  type: 'submit',
                                  action: restoreTagAction.bind(null, tag.id),
                                  label: t('list.restore'),
                                  Icon: RotateCcw,
                                },
                                {
                                  type: 'submit',
                                  action: hardDeleteTagAction.bind(
                                    null,
                                    tag.id,
                                  ),
                                  label: t('list.hardDelete'),
                                  Icon: Trash2,
                                  confirmMessage: t('list.confirmHardDelete', {
                                    name: tag.name,
                                  }),
                                },
                              ]
                            : [
                                {
                                  type: 'link',
                                  href: `/admin/tags/${tag.id}`,
                                  label: t('list.edit'),
                                  Icon: Pencil,
                                },
                                {
                                  type: 'submit',
                                  action: softDeleteTagAction.bind(
                                    null,
                                    tag.id,
                                  ),
                                  label: t('list.softDelete'),
                                  Icon: Trash2,
                                },
                              ]
                        }
                      />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </section>
    </div>
  );
}
