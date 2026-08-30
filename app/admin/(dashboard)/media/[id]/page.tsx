import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { getTranslations } from 'next-intl/server';

import AdminPageHeader from '@/components/admin/AdminPageHeader';
import AdminForm from '@/components/admin/AdminForm';
import AdminFieldError from '@/components/admin/AdminFieldError';
import AdminFormActions from '@/components/admin/AdminFormActions';
import AdminMetadata from '@/components/admin/AdminMetadata';

import { requireAdmin } from '@/lib/auth/require-admin';

import {
  getMediaByIdIncludingDeleted,
  getMediaUsage,
  updateMedia,
  MediaSlugConflictError,
} from '@/lib/db/media';

import { getLargestFullVariant } from '@/lib/media/variant-utils';

import { validate, required } from '@/lib/validation';

import {
  initialFormState,
  type FormState,
} from '@/lib/validation/form-state';

export const dynamic = 'force-dynamic';

const MEDIA_EDIT_FORM_ID = 'media-edit-form';

async function updateMediaAction(
  id: string,
  state: FormState,
  formData: FormData,
): Promise<FormState> {
  'use server';

  await requireAdmin();

  const title = String(formData.get('title') ?? '').trim();
  const slug = String(formData.get('slug') ?? '').trim();
  const altText = String(formData.get('altText') ?? '').trim();
  const isDecorative = formData.get('isDecorative') === 'on';
  const caption = String(formData.get('caption') ?? '').trim();

  const validation = validate({
    slug: required(slug),
  });

  if (!validation.valid) {
    return validation;
  }

  if (!isDecorative && !altText) {
    return { errors: { altText: 'altRequired' } };
  }

  let media;

  try {
    media = await updateMedia(id, {
      title: title || null,
      slug,
      altText: isDecorative ? '' : altText,
      caption: caption || null,
    });
  } catch (error) {
    if (error instanceof MediaSlugConflictError) {
      return { errors: { slug: 'slugTaken' } };
    }

    console.error('MEDIA UPDATE: database operation failed', error);
    return { errors: { form: 'processingFailed' } };
  }

  if (!media) {
    return { errors: { form: 'notFound' } };
  }

  redirect(`/admin/media/${media.id}?saved=1`);
}

type EditMediaPageProps = {
  params: Promise<{ id: string }>;
};

export default async function EditMediaPage({
  params,
}: EditMediaPageProps) {
  const { id } = await params;

  const t = await getTranslations('admin.media');

  await requireAdmin();

  const [media, usage] = await Promise.all([
    getMediaByIdIncludingDeleted(id),
    getMediaUsage(id),
  ]);

  if (!media) {
    notFound();
  }

  const largest = getLargestFullVariant(media.variants);
  const isInUse = usage.articles.length > 0 || usage.projects.length > 0;
  const updateAction = updateMediaAction.bind(null, id);

  return (
    <div className="admin-page">
      <AdminPageHeader
        title={t('edit')}
        parent={{ label: t('title'), href: '/admin/media' }}
        description={media.filename}
        action={
          <div className="admin-page__actions">
            <Link href="/admin/media" className="button button--secondary">
              {t('cancel')}
            </Link>

            <button
              type="submit"
              form={MEDIA_EDIT_FORM_ID}
              className="button button--primary"
            >
              {t('form.save')}
            </button>
          </div>
        }
      />

      {largest && (
        <img
          src={`/media/${largest.storage_path}`}
          alt={media.alt_text}
          className="media-edit-preview"
        />
      )}

      <AdminForm
        id={MEDIA_EDIT_FORM_ID}
        action={updateAction}
        initialState={initialFormState}
        className="admin-form"
        successMessage={t('form.saved')}
        errorSummaryMessage={t('form.formError')}
      >
        <section className="admin-form-section">
          <h2>{t('form.details')}</h2>

          <div className="form-field">
            <label htmlFor="title">{t('form.title')}</label>
            <input
              id="title"
              name="title"
              type="text"
              defaultValue={media.title ?? ''}
            />
          </div>

          <div className="form-field">
            <label htmlFor="slug">{t('form.slug')}</label>
            <input
              id="slug"
              name="slug"
              type="text"
              defaultValue={media.slug ?? ''}
              required
            />
            <AdminFieldError
              field="slug"
              messages={{
                slugRequired: t('errors.slugRequired'),
                slugTaken: t('errors.slugTaken'),
              }}
            />
          </div>

          <div className="form-field">
            <label htmlFor="altText">{t('form.altText')}</label>
            <input
              id="altText"
              name="altText"
              type="text"
              defaultValue={media.alt_text}
            />
            <AdminFieldError
              field="altText"
              messages={{ altRequired: t('errors.altRequired') }}
            />
          </div>

          <div className="form-field form-field--checkbox">
            <label htmlFor="isDecorative">
              <input
                id="isDecorative"
                name="isDecorative"
                type="checkbox"
                defaultChecked={!media.alt_text}
              />
              {t('form.isDecorative')}
            </label>
          </div>

          <div className="form-field">
            <label htmlFor="caption">{t('form.caption')}</label>
            <input
              id="caption"
              name="caption"
              type="text"
              defaultValue={media.caption ?? ''}
            />
          </div>
        </section>

        <AdminMetadata
          title={t('form.metadata')}
          items={[
            {
              label: t('form.createdAt'),
              value: media.created_at.toLocaleString(),
            },
            {
              label: t('form.updatedAt'),
              value: media.updated_at.toLocaleString(),
            },
            {
              label: t('form.usage'),
              value: isInUse
                ? t('form.usageCount', {
                    articles: usage.articles.length,
                    projects: usage.projects.length,
                  })
                : t('form.usageNone'),
            },
          ]}
        />

        <AdminFormActions
          cancelHref="/admin/media"
          cancelLabel={t('cancel')}
          submitLabel={t('form.save')}
          savingLabel={t('form.saving')}
        />
      </AdminForm>
    </div>
  );
}