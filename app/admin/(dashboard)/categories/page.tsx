import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getTranslations } from 'next-intl/server';
import { Pencil, Trash, Trash2, RotateCcw, ArrowUpFromLine } from 'lucide-react';

import AdminPageHeader from '@/components/admin/AdminPageHeader';
import AdminRowActions, {
  type AdminRowAction,
} from '@/components/admin/AdminRowActions';
import AdminTabs from '@/components/admin/AdminTabs';

import { requireAdmin } from '@/lib/auth/require-admin';
import { getDeletionFilter } from '@/lib/admin/deletion-filter';

import {
  listAllCategories,
  listDeletedCategories,
  softDeleteCategory,
  restoreCategory,
  hardDeleteCategory,
  CategoryRestoreConflictError,
} from '@/lib/db/taxonomy';

export const dynamic = 'force-dynamic';

type CategoriesPageProps = {
  searchParams: Promise<{
    filter?: string;
    restored?: string;
    error?: string;
  }>;
};

async function softDeleteCategoryAction(
  id: string,
  childStrategy: 'promote' | 'trash',
): Promise<void> {
  'use server';

  await requireAdmin();
  await softDeleteCategory(id, childStrategy);
  redirect('/admin/categories?filter=active');
}

async function restoreCategoryAction(id: string): Promise<void> {
  'use server';

  await requireAdmin();

  try {
    await restoreCategory(id);
    redirect('/admin/categories?filter=trash&restored=1');
  } catch (error) {
    if (error instanceof CategoryRestoreConflictError) {
      redirect('/admin/categories?filter=trash&error=slugConflict');
    }
    throw error;
  }
}

async function hardDeleteCategoryAction(
  id: string,
  childStrategy: 'promote' | 'trash' | 'delete',
): Promise<void> {
  'use server';

  await requireAdmin();
  await hardDeleteCategory(id, childStrategy);
  redirect('/admin/categories?filter=trash');
}

export default async function AdminCategoriesPage({
  searchParams,
}: CategoriesPageProps) {
  const { filter, restored, error } = await searchParams;

  const t = await getTranslations('admin.categories');

  await requireAdmin();

  const deletionFilter = getDeletionFilter(filter);

  // Always fetched unfiltered: powers the parent-name lookup (must
  // resolve correctly even when the parent is itself trashed) and
  // the child-count per category (used to decide whether a row
  // needs the promote/trash-children choice at all) — both need
  // every category, not just the current tab's slice.
  const allCategories = await listAllCategories();

  const nameById = new Map(allCategories.map((c) => [c.id, c.name]));

  const childCountByParentId = new Map<string, number>();
  for (const category of allCategories) {
    if (category.parent_id) {
      childCountByParentId.set(
        category.parent_id,
        (childCountByParentId.get(category.parent_id) ?? 0) + 1,
      );
    }
  }

  const categories =
    deletionFilter === 'trash'
      ? await listDeletedCategories()
      : deletionFilter === 'all'
        ? allCategories
        : allCategories.filter((c) => c.deleted_at === null);

  const isTrashView = deletionFilter === 'trash';

  return (
    <div className="admin-page">
      <AdminPageHeader

        title={t('title')}
        description={t('description')}
        action={
          <Link href="/admin/categories/new" className="button button--primary">
            {t('new')}
          </Link>
        }
      />

      <AdminTabs
        basePath="/admin/categories"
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
        {categories.length === 0 ? (
          <p>
            {isTrashView ? t('list.noDeletedCategories') : t('list.noCategories')}
          </p>
        ) : (
          <table>
            <thead>
              <tr>
                <th scope="col">{t('list.name')}</th>
                <th scope="col">{t('list.parent')}</th>
                <th scope="col">
                  {isTrashView ? t('list.deletedAt') : t('list.updated')}
                </th>
                <th scope="col">{t('list.actions')}</th>
              </tr>
            </thead>
            <tbody>
              {categories.map((category) => {
                const isDeleted = category.deleted_at !== null;
                const childCount = childCountByParentId.get(category.id) ?? 0;
                const hasChildren = childCount > 0;

                let actions: AdminRowAction[];

                if (isDeleted) {
                  const restoreAction: AdminRowAction = {
                    type: 'submit',
                    action: restoreCategoryAction.bind(null, category.id),
                    label: t('list.restore'),
                    Icon: RotateCcw,
                  };

                  actions = hasChildren
                    ? [
                        restoreAction,
                        {
                          type: 'submit',
                          action: hardDeleteCategoryAction.bind(
                            null,
                            category.id,
                            'promote',
                          ),
                          label: t('list.hardDeletePromoteChildren'),
                          Icon: ArrowUpFromLine,
                          confirmMessage: t(
                            'list.confirmHardDeletePromoteChildren',
                            { name: category.name, count: childCount },
                          ),
                        },
                        {
                          type: 'submit',
                          action: hardDeleteCategoryAction.bind(
                            null,
                            category.id,
                            'trash',
                          ),
                          label: t('list.hardDeleteTrashChildren'),
                          Icon: Trash2,
                          confirmMessage: t(
                            'list.confirmHardDeleteTrashChildren',
                            { name: category.name, count: childCount },
                          ),
                        },
                        {
                          type: 'submit',
                          action: hardDeleteCategoryAction.bind(
                            null,
                            category.id,
                            'delete',
                          ),
                          label: t('list.hardDeleteWithChildren'),
                          Icon: Trash,
                          confirmMessage: t(
                            'list.confirmHardDeleteWithChildren',
                            { name: category.name, count: childCount },
                          ),
                        },
                      ]
                    : [
                        restoreAction,
                        {
                          type: 'submit',
                          action: hardDeleteCategoryAction.bind(
                            null,
                            category.id,
                            'trash',
                          ),
                          label: t('list.hardDelete'),
                          Icon: Trash2,
                          confirmMessage: t('list.confirmHardDelete', {
                            name: category.name,
                          }),
                        },
                      ];
                } else {
                  const editAction: AdminRowAction = {
                    type: 'link',
                    href: `/admin/categories/${category.id}`,
                    label: t('list.edit'),
                    Icon: Pencil,
                  };

                  actions = hasChildren
                    ? [
                        editAction,
                        {
                          type: 'submit',
                          action: softDeleteCategoryAction.bind(
                            null,
                            category.id,
                            'promote',
                          ),
                          label: t('list.deletePromoteChildren'),
                          Icon: ArrowUpFromLine,
                          confirmMessage: t(
                            'list.confirmDeletePromoteChildren',
                            { name: category.name, count: childCount },
                          ),
                        },
                        {
                          type: 'submit',
                          action: softDeleteCategoryAction.bind(
                            null,
                            category.id,
                            'trash',
                          ),
                          label: t('list.deleteTrashChildren'),
                          Icon: Trash2,
                          confirmMessage: t(
                            'list.confirmDeleteTrashChildren',
                            { name: category.name, count: childCount },
                          ),
                        },
                      ]
                    : [
                        editAction,
                        {
                          type: 'submit',
                          action: softDeleteCategoryAction.bind(
                            null,
                            category.id,
                            'trash',
                          ),
                          label: t('list.softDelete'),
                          Icon: Trash2,
                        },
                      ];
                }

                return (
                  <tr key={category.id}>
                    <td>
                      {isDeleted ? (
                        <span className="admin-page__deleted-label">
                          {category.name}
                        </span>
                      ) : (
                        <Link href={`/admin/categories/${category.id}`}>
                          {category.name}
                        </Link>
                      )}
                      <div><code>{category.slug}</code></div>
                    </td>

                    <td>
                      {category.parent_id
                        ? nameById.get(category.parent_id) ?? '—'
                        : '—'}

                      {isDeleted && (
                        <span className="admin-badge admin-badge--deleted">
                          {t('list.deletedBadge')}
                        </span>
                      )}
                    </td>

                    <td>
                      {isTrashView
                        ? category.deleted_at?.toLocaleDateString()
                        : category.updated_at.toLocaleDateString()}
                    </td>

                    <td>
                      <AdminRowActions actions={actions} />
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
