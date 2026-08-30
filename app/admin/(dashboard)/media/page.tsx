import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getTranslations } from 'next-intl/server';

import AdminPageHeader from '@/components/admin/AdminPageHeader';
import AdminTabs from '@/components/admin/AdminTabs';
import ConfirmSubmitButton from '@/components/admin/ConfirmSubmitButton';
import CopySnippet from '@/components/admin/CopySnippet';

import { requireAdmin } from '@/lib/auth/require-admin';

import {
  listMedia,
  restoreMedia,
  softDeleteMedia,
  type MediaListFilter,
} from '@/lib/db/media';

import { hardDeleteMediaWithFiles } from '@/lib/media/delete';

import {
  formatBytes,
  getLargestFullVariant,
  getThumbVariant,
} from '@/lib/media/variant-utils';

export const dynamic = 'force-dynamic';

type AdminMediaPageProps = {
  searchParams: Promise<{
    filter?: string;
    restored?: string;
    error?: string;
  }>;
};

function getFilter(value: string | undefined): MediaListFilter {
  if (value === 'all' || value === 'deleted') {
    return value;
  }
  return 'active';
}

async function softDeleteMediaAction(id: string): Promise<void> {
  'use server';

  await requireAdmin();
  await softDeleteMedia(id);
  redirect('/admin/media?filter=active');
}

async function restoreMediaAction(id: string): Promise<void> {
  'use server';

  await requireAdmin();
  await restoreMedia(id);
  redirect('/admin/media?filter=deleted&restored=1');
}

async function hardDeleteMediaAction(id: string): Promise<void> {
  'use server';

  await requireAdmin();

  const result = await hardDeleteMediaWithFiles(id);

  if (!result.ok && result.reason === 'inUse') {
    redirect('/admin/media?filter=deleted&error=mediaInUse');
  }

  redirect('/admin/media?filter=deleted');
}

export default async function AdminMediaPage({
  searchParams,
}: AdminMediaPageProps) {
  const t = await getTranslations('admin.media');

  await requireAdmin();

  const { filter: filterParam, restored, error } = await searchParams;
  const filter = getFilter(filterParam);
  const media = await listMedia(100, 0, filter);

  return (
    <div className="admin-page">
      <AdminPageHeader
        title={t('title')}
        description={t('description')}
        action={
          <Link href="/admin/media/new" className="button button--primary">
            {t('new')}
          </Link>
        }
      />

      <AdminTabs
        basePath="/admin/media"
        current={filter}
        trashValue="deleted"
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

      {error === 'mediaInUse' && (
        <p className="form-error" role="alert">
          {t('errors.mediaInUse')}
        </p>
      )}

      <section className="admin-page__content media-grid">
        {media.length === 0 ? (
          <p>
            {filter === 'deleted'
              ? t('list.noDeletedMedia')
              : t('list.noMedia')}
          </p>
        ) : (
          media.map((item) => {
            const thumb = getThumbVariant(item.variants);
            const largest = getLargestFullVariant(item.variants);
            const isDeleted = item.deleted_at !== null;

            return (
              <article
                key={item.id}
                className={
                  isDeleted ? 'media-card media-card--deleted' : 'media-card'
                }
              >
                <Link href={`/admin/media/${item.id}`}>
                  {thumb ? (
                    <img
                      src={`/media/${thumb.storage_path}`}
                      alt={item.alt_text}
                    />
                  ) : (
                    <div className="media-card__placeholder">
                      {t('list.noThumbnail')}
                    </div>
                  )}
                </Link>

                <div className="media-card__info">
                  <Link href={`/admin/media/${item.id}`}>
                    {item.title || item.filename}
                  </Link>

                  {item.slug && <div>/{item.slug}</div>}

                  {largest && (
                    <div>
                      {largest.width}×{largest.height}
                      {' · '}
                      {formatBytes(largest.size_bytes)}
                    </div>
                  )}

                  <div>
                    {item.alt_text ? item.alt_text : t('list.decorative')}
                  </div>

                  {isDeleted && (
                    <div className="media-card__status">
                      {t('list.deleted')}
                      {' · '}
                      {item.deleted_at?.toLocaleString()}
                    </div>
                  )}
                </div>

                {largest && (
                  <CopySnippet
                    text={`![${item.alt_text}](/media/${largest.storage_path})`}
                    copyLabel={t('list.copy')}
                    copiedLabel={t('list.copied')}
                  />
                )}

                <div className="media-card__actions">
                  {isDeleted ? (
                    <>
                      <form
                        action={restoreMediaAction.bind(null, item.id)}
                      >
                        <button type="submit" className="button button--secondary">
                          {t('list.restore')}
                        </button>
                      </form>

                      <form
                        action={hardDeleteMediaAction.bind(null, item.id)}
                      >
                        <ConfirmSubmitButton
                          confirmMessage={t('list.confirmHardDelete', {
                            name: item.title || item.filename,
                          })}
                          className="button button--danger"
                        >
                          {t('list.hardDelete')}
                        </ConfirmSubmitButton>
                      </form>
                    </>
                  ) : (
                    <form
                      action={softDeleteMediaAction.bind(null, item.id)}
                    >
                      <button type="submit" className="button button--secondary">
                        {t('list.softDelete')}
                      </button>
                    </form>
                  )}
                </div>
              </article>
            );
          })
        )}
      </section>
    </div>
  );
}