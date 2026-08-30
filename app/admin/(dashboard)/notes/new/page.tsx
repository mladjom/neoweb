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

import { createNote } from '@/lib/db/notes';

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

const NOTE_NEW_FORM_ID = 'note-new-form';

const noteStatuses: ContentStatus[] = [
  'draft',
  'published',
  'archived',
];

async function createNoteAction(
  state: FormState,
  formData: FormData,
): Promise<FormState> {
  'use server';

  const user = await requireAdmin();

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

  const note = await createNote({
    authorId: user.id,
    title,
    slug,
    content,
    status: status as ContentStatus,
  });

  redirect(`/admin/notes/${note.id}?saved=1`);
}

export default async function NewNotePage() {
  const t = await getTranslations(
    'admin.notes',
  );

  await requireAdmin();

  const action = createNoteAction.bind(
    null,
  );

  return (
    <div className="admin-page">
      <AdminPageHeader
        title={t('new')}
        parent={{ label: t('title'), href: '/admin/notes' }}
        description={t('newDescription')}
        action={
          <div className="admin-page__actions">
            <Link href="/admin/notes" className="button button--secondary">
              {t('cancel')}
            </Link>

            <button type="submit" form={NOTE_NEW_FORM_ID} className="button button--primary">
              {t('create')}
            </button>
          </div>
        }
      />

      <AdminForm
        id={NOTE_NEW_FORM_ID}
        action={action}
        initialState={initialFormState}
        className="admin-form"
        errorSummaryMessage={t('form.formError')}
      >
        <section className="admin-form-section">
          <h2>{t('form.note')}</h2>

          <SlugField
            sourceLabel={t('form.title')}
            slugLabel={t('form.slug')}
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
          />
        </section>

        <AdminSelect
          title={t('form.publishing')}
          id="status"
          name="status"
          label={t('form.status')}
          value="draft"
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
          submitLabel={t('create')}
          savingLabel={t('form.saving')}
        />
      </AdminForm>
    </div>
  );
}