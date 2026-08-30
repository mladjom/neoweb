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
  listArticles,
  listAllArticles,
  listDeletedArticles,
  softDeleteArticle,
  restoreArticle,
  hardDeleteArticle,
  RestoreConflictError,
} from '@/lib/db/articles';

export const dynamic = 'force-dynamic';

type ArticlesPageProps = {
  searchParams: Promise<{
    filter?: string;
    restored?: string;
    error?: string;
  }>;
};

async function softDeleteArticleAction(id: string): Promise<void> {
  'use server';

  await requireAdmin();
  await softDeleteArticle(id);
  redirect('/admin/articles?filter=active');
}

async function restoreArticleAction(id: string): Promise<void> {
  'use server';

  await requireAdmin();

  try {
    await restoreArticle(id);
    redirect('/admin/articles?filter=trash&restored=1');
  } catch (error) {
    if (error instanceof RestoreConflictError) {
      redirect('/admin/articles?filter=trash&error=slugConflict');
    }
    throw error;
  }
}

async function hardDeleteArticleAction(id: string): Promise<void> {
  'use server';

  await requireAdmin();
  await hardDeleteArticle(id);
  redirect('/admin/articles?filter=trash');
}

export default async function AdminArticlesPage({
  searchParams,
}: ArticlesPageProps) {
  const { filter, restored, error } = await searchParams;

  const t = await getTranslations('admin.articles');

  await requireAdmin();

  const deletionFilter = getDeletionFilter(filter);

  const articles =
    deletionFilter === 'trash'
      ? await listDeletedArticles()
      : deletionFilter === 'all'
        ? await listAllArticles()
        : await listArticles();

  const isTrashView = deletionFilter === 'trash';

  return (
    <div className="admin-page">
      <AdminPageHeader
        title={t('title')}
        description={t('description')}
        action={
          <Link
            href="/admin/articles/new"
            className="button button--primary"
          >
            {t('new')}
          </Link>
        }
      />

      <AdminTabs
        basePath="/admin/articles"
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
        {articles.length === 0 ? (
          <p>
            {isTrashView ? t('list.noDeletedArticles') : t('list.noArticles')}
          </p>
        ) : (
          <table>
            <thead>
              <tr>
                <th scope="col">
                  {t('list.title')}
                </th>

                <th scope="col">
                  {t('list.status')}
                </th>

                <th scope="col">
                  {t('list.published')}
                </th>

                <th scope="col">
                  {isTrashView ? t('list.deletedAt') : t('list.updated')}
                </th>

                <th scope="col">
                  {t('list.actions')}
                </th>
              </tr>
            </thead>

            <tbody>
              {articles.map((article) => {
                const isDeleted = article.deleted_at !== null;

                return (
                  <tr key={article.id}>
                    <td>
                      {isDeleted ? (
                        <span className="admin-page__deleted-label">
                          {article.title}
                        </span>
                      ) : (
                        <Link
                          href={`/admin/articles/${article.id}`}
                        >
                          {article.title}
                        </Link>
                      )}

                      <div>
                        <code>{article.slug}</code>
                      </div>
                    </td>

                    <td>
                      <span className={`content-status content-status--${article.status}`}>
                        {t(
                          `status.${article.status}`,
                        )}
                      </span>

                      {isDeleted && (
                        <span className="admin-badge admin-badge--deleted">
                          {t('list.deletedBadge')}
                        </span>
                      )}
                    </td>

                    <td>
                      {article.published_at
                        ? article.published_at.toLocaleDateString()
                        : '—'}
                    </td>

                    <td>
                      {isTrashView
                        ? article.deleted_at?.toLocaleDateString()
                        : article.updated_at.toLocaleDateString()}
                    </td>

                    <td>
                      <AdminRowActions
                        actions={
                          isDeleted
                            ? [
                                {
                                  type: 'submit',
                                  action: restoreArticleAction.bind(
                                    null,
                                    article.id,
                                  ),
                                  label: t('list.restore'),
                                  Icon: RotateCcw,
                                },
                                {
                                  type: 'submit',
                                  action: hardDeleteArticleAction.bind(
                                    null,
                                    article.id,
                                  ),
                                  label: t('list.hardDelete'),
                                  Icon: Trash2,
                                  confirmMessage: t('list.confirmHardDelete', {
                                    name: article.title,
                                  }),
                                },
                              ]
                            : [
                                {
                                  type: 'link',
                                  href: `/admin/articles/${article.id}`,
                                  label: t('list.edit'),
                                  Icon: Pencil,
                                },
                                {
                                  type: 'submit',
                                  action: softDeleteArticleAction.bind(
                                    null,
                                    article.id,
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
