import { redirect } from 'next/navigation';
import Link from 'next/link';
import { getTranslations } from 'next-intl/server';

import AdminPageHeader from '@/components/admin/AdminPageHeader';
import AdminForm from '@/components/admin/AdminForm';
import AdminFormActions from '@/components/admin/AdminFormActions';
import SlugField from '@/components/admin/SlugField';

import { requireAdmin } from '@/lib/auth/require-admin';
import { createTag } from '@/lib/db/taxonomy';
import { validate, required } from '@/lib/validation';
import { initialFormState, type FormState } from '@/lib/validation/form-state';

export const dynamic = 'force-dynamic';

const TAG_NEW_FORM_ID = 'tag-new-form';

async function createTagAction(state: FormState, formData: FormData): Promise<FormState> {
  'use server';

  await requireAdmin();

  const name = String(formData.get('name') ?? '').trim();
  const slug = String(formData.get('slug') ?? '').trim();

  const validation = validate({
    name: required(name),
    slug: required(slug),
  });

  if (!validation.valid) {
    return validation;
  }

  const tag = await createTag({ name, slug });

  redirect(`/admin/tags/${tag.id}?saved=1`);
}

export default async function NewTagPage() {
  const t = await getTranslations('admin.tags');

  await requireAdmin();

  return (
    <div className="admin-page">
      <AdminPageHeader
        title={t('new')}
        parent={{ label: t('title'), href: '/admin/tags' }}
        description={t('newDescription')}
        action={
          <div className="admin-page__actions">
            <Link href="/admin/tags" className="button button--secondary">
              {t('cancel')}
            </Link>

            <button type="submit" form={TAG_NEW_FORM_ID} className="button button--primary">
              {t('create')}
            </button>
          </div>
        }
      />

      <AdminForm
        id={TAG_NEW_FORM_ID}
        action={createTagAction}
        initialState={initialFormState}
        className="admin-form"
        errorSummaryMessage={t('form.formError')}
      >
        <section className="admin-form-section">
          <h2>{t('form.tag')}</h2>
          <SlugField
            sourceId="name"
            sourceName="name"
            sourceLabel={t('form.name')}
            slugLabel={t('form.slug')}
            sourceErrorMessages={{ required: t('errors.nameRequired') }}
            slugErrorMessages={{ required: t('errors.slugRequired') }}
          />
        </section>

        <AdminFormActions cancelHref="/admin/tags" cancelLabel={t('cancel')} submitLabel={t('create')} savingLabel={t('form.saving')} />
      </AdminForm>
    </div>
  );
}