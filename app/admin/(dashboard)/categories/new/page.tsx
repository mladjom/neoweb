import { redirect } from 'next/navigation';
import Link from 'next/link';
import { getTranslations } from 'next-intl/server';

import AdminPageHeader from '@/components/admin/AdminPageHeader';
import AdminForm from '@/components/admin/AdminForm';
import AdminFormActions from '@/components/admin/AdminFormActions';
import AdminSelect from '@/components/admin/AdminSelect';
import SlugField from '@/components/admin/SlugField';

import { requireAdmin } from '@/lib/auth/require-admin';
import { createCategory, listCategories } from '@/lib/db/taxonomy';
import { validate, required } from '@/lib/validation';
import { initialFormState, type FormState } from '@/lib/validation/form-state';

export const dynamic = 'force-dynamic';

const CATEGORY_NEW_FORM_ID = 'category-new-form';

async function createCategoryAction(
  state: FormState,
  formData: FormData,
): Promise<FormState> {
  'use server';

  await requireAdmin();

  const name = String(formData.get('name') ?? '').trim();
  const slug = String(formData.get('slug') ?? '').trim();
  const description = String(formData.get('description') ?? '').trim();
  const parentId = String(formData.get('parentId') ?? '').trim();

  const validation = validate({
    name: required(name),
    slug: required(slug),
  });

  if (!validation.valid) {
    return validation;
  }

  const category = await createCategory({
    name,
    slug,
    parentId: parentId || null,
    description: description || null,
  });

  redirect(`/admin/categories/${category.id}?saved=1`);
}

export default async function NewCategoryPage() {
  const t = await getTranslations('admin.categories');

  await requireAdmin();

  const categories = await listCategories();

  return (
    <div className="admin-page">
      <AdminPageHeader
        title={t('new')}
        parent={{ label: t('title'), href: '/admin/categories' }}
        description={t('newDescription')}
        action={
          <div className="admin-page__actions">
            <Link href="/admin/categories" className="button button--secondary">
              {t('cancel')}
            </Link>

            <button type="submit" form={CATEGORY_NEW_FORM_ID} className="button button--primary">
              {t('create')}
            </button>
          </div>
        }
      />

      <AdminForm
        id={CATEGORY_NEW_FORM_ID}
        action={createCategoryAction}
        initialState={initialFormState}
        className="admin-form"
        errorSummaryMessage={t('form.formError')}
      >
        <section className="admin-form-section">
          <h2>{t('form.category')}</h2>

          <SlugField
            sourceId="name"
            sourceName="name"
            sourceLabel={t('form.name')}
            slugLabel={t('form.slug')}
            sourceErrorMessages={{ required: t('errors.nameRequired') }}
            slugErrorMessages={{ required: t('errors.slugRequired') }}
          />

          <div className="form-field">
            <label htmlFor="description">{t('form.description')}</label>
            <input id="description" name="description" type="text" />
          </div>
        </section>

        <AdminSelect
          title={t('form.hierarchy')}
          id="parentId"
          name="parentId"
          label={t('form.parent')}
          value=""
          options={[
            { value: '', label: t('form.noParent') },
            ...categories.map((c) => ({ value: c.id, label: c.name })),
          ]}
        />

        <AdminFormActions cancelHref="/admin/categories" cancelLabel={t('cancel')} submitLabel={t('create')} savingLabel={t('form.saving')} />
      </AdminForm>
    </div>
  );
}