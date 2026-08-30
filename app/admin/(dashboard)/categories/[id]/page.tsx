import { redirect } from 'next/navigation';
import Link from 'next/link';
import { getTranslations } from 'next-intl/server';

import AdminPageHeader from '@/components/admin/AdminPageHeader';
import AdminForm from '@/components/admin/AdminForm';
import AdminFormActions from '@/components/admin/AdminFormActions';
import AdminSelect from '@/components/admin/AdminSelect';
import AdminMetadata from '@/components/admin/AdminMetadata';
import SlugField from '@/components/admin/SlugField';

import { requireAdmin } from '@/lib/auth/require-admin';
import { getCategoryById, listCategories, updateCategory } from '@/lib/db/taxonomy';
import { validate, required } from '@/lib/validation';
import { initialFormState, type FormState } from '@/lib/validation/form-state';

export const dynamic = 'force-dynamic';

const CATEGORY_EDIT_FORM_ID = 'category-edit-form';

async function updateCategoryAction(
  id: string,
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

  if (parentId === id) {
    return { errors: { form: 'selfReference' } };
  }

  const category = await updateCategory(id, {
    name,
    slug,
    parentId: parentId || null,
    description: description || null,
  });

  if (!category) {
    return { errors: { form: 'notFound' } };
  }

  redirect(`/admin/categories/${id}?saved=1`);
}

type EditCategoryPageProps = {
  params: Promise<{ id: string }>;
};

export default async function EditCategoryPage({ params }: EditCategoryPageProps) {
  const { id } = await params;
  const t = await getTranslations('admin.categories');

  await requireAdmin();

  const [category, categories] = await Promise.all([
    getCategoryById(id),
    listCategories(),
  ]);

  if (!category) {
    redirect('/admin/categories');
  }

  const parentOptions = categories.filter((c) => c.id !== id);
  const action = updateCategoryAction.bind(null, category.id);

  return (
    <div className="admin-page">
      <AdminPageHeader
        title={t('edit')}
        parent={{ label: t('title'), href: '/admin/categories' }}
        description={t('editDescription')}
        action={
          <div className="admin-page__actions">
            <Link href="/admin/categories" className="button button--secondary">
              {t('cancel')}
            </Link>

            <button type="submit" form={CATEGORY_EDIT_FORM_ID} className="button button--primary">
              {t('saveChanges')}
            </button>
          </div>
        }
      />

      <AdminForm
        id={CATEGORY_EDIT_FORM_ID}
        action={action}
        initialState={initialFormState}
        className="admin-form"
        successMessage={t('form.saved')}
        errorSummaryMessage={t('form.formError')}
      >
        <section className="admin-form-section">
          <h2>{t('form.category')}</h2>

          <SlugField
            sourceId="name"
            sourceName="name"
            sourceLabel={t('form.name')}
            sourceValue={category.name}
            slugLabel={t('form.slug')}
            slugValue={category.slug}
            autoFocus={false}
            sourceErrorMessages={{ required: t('errors.nameRequired') }}
            slugErrorMessages={{ required: t('errors.slugRequired') }}
          />

          <div className="form-field">
            <label htmlFor="description">{t('form.description')}</label>
            <input id="description" name="description" type="text" defaultValue={category.description ?? ''} />
          </div>
        </section>

        <AdminSelect
          title={t('form.hierarchy')}
          id="parentId"
          name="parentId"
          label={t('form.parent')}
          value={category.parent_id ?? ''}
          options={[
            { value: '', label: t('form.noParent') },
            ...parentOptions.map((c) => ({ value: c.id, label: c.name })),
          ]}
        />

        <AdminMetadata
          title={t('form.metadata')}
          items={[
            { label: t('form.createdAt'), value: category.created_at.toLocaleString() },
            { label: t('form.updatedAt'), value: category.updated_at.toLocaleString() },
          ]}
        />

        <AdminFormActions cancelHref="/admin/categories" cancelLabel={t('cancel')} submitLabel={t('saveChanges')} savingLabel={t('form.saving')} />
      </AdminForm>
    </div>
  );
}