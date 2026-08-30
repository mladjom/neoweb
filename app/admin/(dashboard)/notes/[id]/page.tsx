import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getTranslations } from 'next-intl/server';

import MarkdownEditor from '@/components/content/MarkdownEditor';
import AdminPageHeader from '@/components/admin/AdminPageHeader';
import AdminSelect from '@/components/admin/AdminSelect';
import AdminFieldError from '@/components/admin/AdminFieldError';
import AdminFormActions from '@/components/admin/AdminFormActions';
import AdminForm from '@/components/admin/AdminForm';
import SlugField from '@/components/admin/SlugField';

import { requireAdmin } from '@/lib/auth/require-admin';

import {
  getNoteById,
  updateNote,
} from '@/lib/db/notes';

import type { ContentStatus } from '@/lib/db/types';

import {
  initialFormState,
  type FormState,
} from '@/lib/validation/form-state';

import {
  validate,
  required,
  oneOf,
} from '@/lib/validation';

export const dynamic = 'force-dynamic';

const NOTE_EDIT_FORM_ID = 'note-edit-form';

const noteStatuses: ContentStatus[] = [
  'draft',
  'published',
  'archived',
];

async function updateNoteAction(
  id: string,
  state: FormState,
  formData: FormData,
): Promise<FormState> {
  'use server';

  await requireAdmin();

  const title = String(
    formData.get('title') ?? '',
  ).trim();

  const slug = String(
    formData.get('slug') ?? '',
  ).trim();

  const content = String(
    formData.get('content') ?? '',
  );

  const status = String(
    formData.get('status') ?? 'draft',
  );

  const validation = validate({
    title: required(title),
    slug: required(slug),
    status: oneOf(
      status,
      noteStatuses,
    ),
  });

  if (!validation.valid) {
    return validation;
  }

  const note = await updateNote(id, {
    title,
    slug,
    content,
    status: status as ContentStatus,
  });

  if (!note) {
    return {
      errors: {
        form: 'notFound',
      },
    };
  }

  redirect(`/admin/notes/${note.id}?saved=1`);
}

type EditNotePageProps = {
  params: Promise<{
    id: string;
  }>;
};

export default async function EditNotePage({
  params,
}: EditNotePageProps) {
  const { id } = await params;

  const t = await getTranslations(
    'admin.notes',
  );

  await requireAdmin();

  const note = await getNoteById(id);

  if (!note) {
    redirect('/admin/notes');
  }

  const action = updateNoteAction.bind(
    null,
    note.id,
  );

  return (
    <div className="admin-page">
      <AdminPageHeader
        title={t('edit')}
        parent={{ label: t('title'), href: '/admin/notes' }}
        description={t('editDescription')}
        action={
          <div className="admin-page__actions">
            <Link href="/admin/notes" className="button button--secondary">
              {t('cancel')}
            </Link>

            <button type="submit" form={NOTE_EDIT_FORM_ID} className="button button--primary">
              {t('saveChanges')}
            </button>
          </div>
        }
      />

      <AdminForm
        id={NOTE_EDIT_FORM_ID}
        action={action}
        initialState={initialFormState}
        className="admin-form"
        successMessage={t('form.saved')}
        errorSummaryMessage={t('form.formError')}
      >
        <section className="admin-form-section">
          <h2>{t('form.note')}</h2>

          <SlugField
            sourceLabel={t('form.title')}
            sourceValue={note.title}
            slugLabel={t('form.slug')}
            slugValue={note.slug}
            autoFocus={false}
            sourceErrorMessages={{ required: t('errors.titleRequired') }}
            slugErrorMessages={{ required: t('errors.slugRequired') }}
          />

          <MarkdownEditor
            id="content"
            name="content"
            rows={24}
            label={t('form.content')}
            sourceLabel={t(
              'form.markdown.source',
            )}
            previewLabel={t(
              'form.markdown.preview',
            )}
            emptyMessage={t(
              'form.markdown.empty',
            )}
            value={note.content}
          />
        </section>

        <AdminSelect
          title={t('form.publishing')}
          id="status"
          name="status"
          label={t('form.status')}
          value={note.status}
          options={noteStatuses.map(
            (status) => ({
              value: status,
              label: t(
                `status.${status}`,
              ),
            }),
          )}
        />

        <AdminFieldError
          field="status"
          messages={{
            invalid: t('errors.invalidStatus'),
          }}
        />

        <AdminFormActions
          cancelHref="/admin/notes"
          cancelLabel={t('cancel')}
          submitLabel={t('saveChanges')}
          savingLabel={t('form.saving')}
        />
      </AdminForm>
    </div>
  );
}