import { redirect } from 'next/navigation';
import Link from 'next/link';
import { getTranslations } from 'next-intl/server';

import AdminPageHeader from '@/components/admin/AdminPageHeader';
import AdminForm from '@/components/admin/AdminForm';
import AdminFormActions from '@/components/admin/AdminFormActions';
import AdminMetadata from '@/components/admin/AdminMetadata';
import SlugField from '@/components/admin/SlugField';

import { requireAdmin } from '@/lib/auth/require-admin';
import { getTagById, updateTag } from '@/lib/db/taxonomy';
import { validate, required } from '@/lib/validation';
import { initialFormState, type FormState } from '@/lib/validation/form-state';

export const dynamic = 'force-dynamic';

const TAG_EDIT_FORM_ID = 'tag-edit-form';

async function updateTagAction(id: string, state: FormState, formData: FormData): Promise<FormState> {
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

  const tag = await updateTag(id, { name, slug });

  if (!tag) {
    return { errors: { form: 'notFound' } };
  }

  redirect(`/admin/tags/${id}?saved=1`);
}

type EditTagPageProps = {
  params: Promise<{ id: string }>;
};

export default async function EditTagPage({ params }: EditTagPageProps) {
  const { id } = await params;
  const t = await getTranslations('admin.tags');

  await requireAdmin();

  const tag = await getTagById(id);

  if (!tag) {
    redirect('/admin/tags');
  }

  const action = updateTagAction.bind(null, tag.id);

  return (
    <div className="admin-page">
      <AdminPageHeader
        title={t('edit')}
        parent={{ label: t('title'), href: '/admin/tags' }}
        description={t('editDescription')}
        action={
          <div className="admin-page__actions">
            <Link href="/admin/tags" className="button button--secondary">
              {t('cancel')}
            </Link>

            <button type="submit" form={TAG_EDIT_FORM_ID} className="button button--primary">
              {t('saveChanges')}
            </button>
          </div>
        }
      />

      <AdminForm
        id={TAG_EDIT_FORM_ID}
        action={action}
        initialState={initialFormState}
        className="admin-form"
        successMessage={t('form.saved')}
        errorSummaryMessage={t('form.formError')}
      >
        <section className="admin-form-section">
          <h2>{t('form.tag')}</h2>
          <SlugField
            sourceId="name"
            sourceName="name"
            sourceLabel={t('form.name')}
            sourceValue={tag.name}
            slugLabel={t('form.slug')}
            slugValue={tag.slug}
            autoFocus={false}
            sourceErrorMessages={{ required: t('errors.nameRequired') }}
            slugErrorMessages={{ required: t('errors.slugRequired') }}
          />
        </section>

        <AdminMetadata
          title={t('form.metadata')}
          items={[
            { label: t('form.createdAt'), value: tag.created_at.toLocaleString() },
            { label: t('form.updatedAt'), value: tag.updated_at.toLocaleString() },
          ]}
        />

        <AdminFormActions cancelHref="/admin/tags" cancelLabel={t('cancel')} submitLabel={t('saveChanges')} savingLabel={t('form.saving')} />
      </AdminForm>
    </div>
  );
}