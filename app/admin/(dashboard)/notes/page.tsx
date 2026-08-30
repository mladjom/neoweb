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
  listNotes,
  listAllNotes,
  listDeletedNotes,
  softDeleteNote,
  restoreNote,
  hardDeleteNote,
  RestoreConflictError,
} from '@/lib/db/notes';

export const dynamic = 'force-dynamic';

type NotesPageProps = {
  searchParams: Promise<{
    filter?: string;
    restored?: string;
    error?: string;
  }>;
};

async function softDeleteNoteAction(id: string): Promise<void> {
  'use server';

  await requireAdmin();
  await softDeleteNote(id);
  redirect('/admin/notes?filter=active');
}

async function restoreNoteAction(id: string): Promise<void> {
  'use server';

  await requireAdmin();

  try {
    await restoreNote(id);
    redirect('/admin/notes?filter=trash&restored=1');
  } catch (error) {
    if (error instanceof RestoreConflictError) {
      redirect('/admin/notes?filter=trash&error=slugConflict');
    }
    throw error;
  }
}

async function hardDeleteNoteAction(id: string): Promise<void> {
  'use server';

  await requireAdmin();
  await hardDeleteNote(id);
  redirect('/admin/notes?filter=trash');
}

export default async function NotesPage({
  searchParams,
}: NotesPageProps) {
  const { filter, restored, error } = await searchParams;

  const t = await getTranslations(
    'admin.notes',
  );

  await requireAdmin();

  const deletionFilter = getDeletionFilter(filter);

  const notes =
    deletionFilter === 'trash'
      ? await listDeletedNotes()
      : deletionFilter === 'all'
        ? await listAllNotes()
        : await listNotes();

  const isTrashView = deletionFilter === 'trash';

  return (
    <div className="admin-page">
      <AdminPageHeader

        title={t('title')}
        description={t('description')}
        action={
          <Link
            href="/admin/notes/new"
            className="button button--primary"
          >
            {t('new')}
          </Link>
        }
      />

      <AdminTabs
        basePath="/admin/notes"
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
        {notes.length === 0 ? (
          <p>
            {isTrashView ? t('list.noDeletedNotes') : t('list.noNotes')}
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
              {notes.map((note) => {
                const isDeleted = note.deleted_at !== null;

                return (
                  <tr key={note.id}>
                    <td>
                      {isDeleted ? (
                        <span className="admin-page__deleted-label">
                          {note.title}
                        </span>
                      ) : (
                        <Link
                          href={`/admin/notes/${note.id}`}
                        >
                          {note.title}
                        </Link>
                      )}

                      <div>
                        <code>{note.slug}</code>
                      </div>
                    </td>

                    <td>
                      <span className={`content-status content-status--${note.status}`}>
                        {t(
                          `status.${note.status}`,
                        )}
                      </span>

                      {isDeleted && (
                        <span className="admin-badge admin-badge--deleted">
                          {t('list.deletedBadge')}
                        </span>
                      )}
                    </td>

                    <td>
                      {note.published_at
                        ? note.published_at.toLocaleDateString()
                        : '—'}
                    </td>

                    <td>
                      {isTrashView
                        ? note.deleted_at?.toLocaleDateString()
                        : (
                          <time
                            dateTime={
                              note.updated_at.toISOString()
                            }
                          >
                            {note.updated_at.toLocaleDateString()}
                          </time>
                        )}
                    </td>

                    <td>
                      <AdminRowActions
                        actions={
                          isDeleted
                            ? [
                                {
                                  type: 'submit',
                                  action: restoreNoteAction.bind(
                                    null,
                                    note.id,
                                  ),
                                  label: t('list.restore'),
                                  Icon: RotateCcw,
                                },
                                {
                                  type: 'submit',
                                  action: hardDeleteNoteAction.bind(
                                    null,
                                    note.id,
                                  ),
                                  label: t('list.hardDelete'),
                                  Icon: Trash2,
                                  confirmMessage: t('list.confirmHardDelete', {
                                    name: note.title,
                                  }),
                                },
                              ]
                            : [
                                {
                                  type: 'link',
                                  href: `/admin/notes/${note.id}`,
                                  label: t('list.edit'),
                                  Icon: Pencil,
                                },
                                {
                                  type: 'submit',
                                  action: softDeleteNoteAction.bind(
                                    null,
                                    note.id,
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
