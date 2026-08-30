import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getTranslations } from 'next-intl/server';
import { Pencil, Trash2, RotateCcw, Image as ImageIcon } from 'lucide-react';

import AdminPageHeader from '@/components/admin/AdminPageHeader';
import AdminRowActions from '@/components/admin/AdminRowActions';
import AdminTabs from '@/components/admin/AdminTabs';

import { requireAdmin } from '@/lib/auth/require-admin';
import { getDeletionFilter } from '@/lib/admin/deletion-filter';
import { getThumbVariant } from '@/lib/media/variant-utils';

import {
  listProjects,
  listAllProjects,
  listDeletedProjects,
  softDeleteProject,
  restoreProject,
  hardDeleteProject,
  getProjectCoverMediaByProjectIds,
  RestoreConflictError,
} from '@/lib/db/projects';

export const dynamic = 'force-dynamic';

type ProjectsPageProps = {
  searchParams: Promise<{
    filter?: string;
    restored?: string;
    error?: string;
  }>;
};

async function softDeleteProjectAction(id: string): Promise<void> {
  'use server';

  await requireAdmin();
  await softDeleteProject(id);
  redirect('/admin/projects?filter=active');
}

async function restoreProjectAction(id: string): Promise<void> {
  'use server';

  await requireAdmin();

  try {
    await restoreProject(id);
    redirect('/admin/projects?filter=trash&restored=1');
  } catch (error) {
    if (error instanceof RestoreConflictError) {
      redirect('/admin/projects?filter=trash&error=slugConflict');
    }
    throw error;
  }
}

async function hardDeleteProjectAction(id: string): Promise<void> {
  'use server';

  await requireAdmin();
  await hardDeleteProject(id);
  redirect('/admin/projects?filter=trash');
}

export default async function AdminProjectsPage({
  searchParams,
}: ProjectsPageProps) {
  const { filter, restored, error } = await searchParams;

  const t = await getTranslations('admin.projects');

  await requireAdmin();

  const deletionFilter = getDeletionFilter(filter);

  const projects =
    deletionFilter === 'trash'
      ? await listDeletedProjects()
      : deletionFilter === 'all'
        ? await listAllProjects()
        : await listProjects();

  const isTrashView = deletionFilter === 'trash';

  const coverByProjectId = await getProjectCoverMediaByProjectIds(
    projects.map((project) => project.id),
  );

  return (
    <div className="admin-page">
      <AdminPageHeader
        title={t('title')}
        description={t('description')}
        action={
          <Link href="/admin/projects/new" className="button button--primary">
            {t('new')}
          </Link>
        }
      />

      <AdminTabs
        basePath="/admin/projects"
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

      <section className="admin-page__content" aria-label={t('list.title')}>
        {projects.length === 0 ? (
          <p>
            {isTrashView ? t('list.noDeletedProjects') : t('list.noProjects')}
          </p>
        ) : (
          <table>
            <caption className="sr-only">{t('list.title')}</caption>

            <thead>
              <tr>
                <th scope="col" className="admin-page__thumb-header">
                  <ImageIcon size={14} aria-hidden="true" />
                  <span className="sr-only">{t('list.cover')}</span>
                </th>
                <th scope="col">{t('list.name')}</th>
                <th scope="col">{t('list.publishStatus')}</th>
                <th scope="col">{t('list.status')}</th>
                <th scope="col">{t('list.started')}</th>
                <th scope="col">{t('list.completed')}</th>
                <th scope="col">
                  {isTrashView ? t('list.deletedAt') : t('list.updated')}
                </th>
                <th scope="col">{t('list.actions')}</th>
              </tr>
            </thead>

            <tbody>
              {projects.map((project) => {
                const isDeleted = project.deleted_at !== null;
                const cover = coverByProjectId.get(project.id);
                const thumb = cover ? getThumbVariant(cover.variants) : null;

                return (
                  <tr key={project.id}>
                    <td className="admin-page__thumb-cell">
                      {thumb ? (
                        <img
                          src={`/media/${thumb.storage_path}`}
                          alt=""
                          className="admin-page__thumb"
                        />
                      ) : (
                        <div className="admin-page__thumb admin-page__thumb--empty" aria-hidden="true" />
                      )}
                    </td>

                    <td>
                      {isDeleted ? (
                        <span className="admin-page__deleted-label">
                          {project.name}
                        </span>
                      ) : (
                        <Link href={`/admin/projects/${project.id}`}>
                          {project.name}
                        </Link>
                      )}

                      <div>
                        <code>{project.slug}</code>
                      </div>
                    </td>

                    <td>
                      <span className={`content-status content-status--${project.publish_status}`}>
                        {t(`publishStatus.${project.publish_status}`)}
                      </span>
                    </td>

                    <td>
                      <span className={`project-status project-status--${project.status}`}>
                        {t(`status.${project.status}`)}
                      </span>

                      {isDeleted && (
                        <span className="admin-badge admin-badge--deleted">
                          {t('list.deletedBadge')}
                        </span>
                      )}
                    </td>

                    <td>
                      {project.started_at
                        ? project.started_at.toLocaleDateString()
                        : '—'}
                    </td>

                    <td>
                      {project.completed_at
                        ? project.completed_at.toLocaleDateString()
                        : '—'}
                    </td>

                    <td>
                      {isTrashView
                        ? project.deleted_at?.toLocaleDateString()
                        : project.updated_at.toLocaleDateString()}
                    </td>

                    <td>
                      <AdminRowActions
                        actions={
                          isDeleted
                            ? [
                                {
                                  type: 'submit',
                                  action: restoreProjectAction.bind(
                                    null,
                                    project.id,
                                  ),
                                  label: t('list.restore'),
                                  Icon: RotateCcw,
                                },
                                {
                                  type: 'submit',
                                  action: hardDeleteProjectAction.bind(
                                    null,
                                    project.id,
                                  ),
                                  label: t('list.hardDelete'),
                                  Icon: Trash2,
                                  confirmMessage: t('list.confirmHardDelete', {
                                    name: project.name,
                                  }),
                                },
                              ]
                            : [
                                {
                                  type: 'link',
                                  href: `/admin/projects/${project.id}`,
                                  label: t('list.edit'),
                                  Icon: Pencil,
                                },
                                {
                                  type: 'submit',
                                  action: softDeleteProjectAction.bind(
                                    null,
                                    project.id,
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