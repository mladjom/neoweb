import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getTranslations } from 'next-intl/server';

import AdminPageHeader from '@/components/admin/AdminPageHeader';
import AdminForm from '@/components/admin/AdminForm';
import AdminFieldError from '@/components/admin/AdminFieldError';
import AdminFormActions from '@/components/admin/AdminFormActions';
import SlugField from '@/components/admin/SlugField';

import { requireAdmin } from '@/lib/auth/require-admin';
import { createMedia, MediaSlugConflictError } from '@/lib/db/media';

import {
  ImageValidationError,
  cleanupProcessedImage,
  processUploadedImage,
} from '@/lib/media/image-pipeline';

import { validate, required } from '@/lib/validation';

import {
  initialFormState,
  type FormState,
} from '@/lib/validation/form-state';

export const dynamic = 'force-dynamic';

const MEDIA_NEW_FORM_ID = 'media-new-form';

async function uploadMediaAction(
  state: FormState,
  formData: FormData,
): Promise<FormState> {
  'use server';

  const user = await requireAdmin();

  const file = formData.get('file');

  if (!(file instanceof File) || file.size === 0) {
    return { errors: { file: 'fileRequired' } };
  }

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

  const buffer = Buffer.from(await file.arrayBuffer());

  let processed;

  try {
    processed = await processUploadedImage(buffer, file.type, slug);
  } catch (error) {
    if (error instanceof ImageValidationError) {
      return { errors: { file: error.message } };
    }

    console.error('MEDIA ACTION: image processing failed', error);
    return { errors: { file: 'processingFailed' } };
  }

  let media;

  try {
    media = await createMedia({
      uploadedBy: user.id,
      filename: file.name,
      title: title || null,
      slug,
      altText: isDecorative ? '' : altText,
      caption: caption || null,
      variants: processed.variants,
    });
  } catch (error) {
    /*
     * Files have already been generated. If the database
     * transaction fails, remove them so the filesystem and
     * database cannot silently diverge.
     */
    await cleanupProcessedImage(processed);

    if (error instanceof MediaSlugConflictError) {
      return { errors: { slug: 'slugTaken' } };
    }

    console.error('MEDIA ACTION: database operation failed', error);
    return { errors: { file: 'processingFailed' } };
  }

  /*
   * redirect() intentionally throws NEXT_REDIRECT.
   * It must remain outside the try/catch above.
   */
  redirect(`/admin/media/${media.id}?saved=1`);
}

export default async function NewMediaPage() {
  const t = await getTranslations('admin.media');

  await requireAdmin();

  return (
    <div className="admin-page">
      <AdminPageHeader
        title={t('new')}
        parent={{ label: t('title'), href: '/admin/media' }}
        description={t('newDescription')}
        action={
          <div className="admin-page__actions">
            <Link href="/admin/media" className="button button--secondary">
              {t('cancel')}
            </Link>

            <button
              type="submit"
              form={MEDIA_NEW_FORM_ID}
              className="button button--primary"
            >
              {t('form.submit')}
            </button>
          </div>
        }
      />

      <AdminForm
        id={MEDIA_NEW_FORM_ID}
        action={uploadMediaAction}
        initialState={initialFormState}
        className="admin-form"
        successMessage={t('form.saved')}
        errorSummaryMessage={t('form.formError')}
      >
        <section className="admin-form-section">
          <h2>{t('form.upload')}</h2>

          <div className="form-field">
            <label htmlFor="file">{t('form.file')}</label>
            <input
              id="file"
              name="file"
              type="file"
              accept="image/jpeg,image/png,image/webp,image/heic,image/heif"
              required
            />
            <AdminFieldError
              field="file"
              messages={{
                fileRequired: t('errors.fileRequired'),
                fileTooLarge: t('errors.fileTooLarge'),
                unsupportedType: t('errors.unsupportedType'),
                unreadableImage: t('errors.unreadableImage'),
                processingFailed: t('errors.processingFailed'),
              }}
            />
          </div>

          <SlugField
            sourceId="title"
            sourceName="title"
            sourceLabel={t('form.title')}
            slugLabel={t('form.slug')}
            autoGenerate
            autoFocus={false}
            slugErrorMessages={{
              required: t('errors.slugRequired'),
              slugTaken: t('errors.slugTaken'),
            }}
          />

          <div className="form-field">
            <label htmlFor="altText">{t('form.altText')}</label>
            <input id="altText" name="altText" type="text" />
            <AdminFieldError
              field="altText"
              messages={{ altRequired: t('errors.altRequired') }}
            />
          </div>

          <div className="form-field form-field--checkbox">
            <label htmlFor="isDecorative">
              <input id="isDecorative" name="isDecorative" type="checkbox" />
              {t('form.isDecorative')}
            </label>
          </div>

          <div className="form-field">
            <label htmlFor="caption">{t('form.caption')}</label>
            <input id="caption" name="caption" type="text" />
          </div>
        </section>

        <AdminFormActions
          cancelHref="/admin/media"
          cancelLabel={t('cancel')}
          submitLabel={t('form.submit')}
          savingLabel={t('form.saving')}
        />
      </AdminForm>
    </div>
  );
}