import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getTranslations } from 'next-intl/server';

import AdminPageHeader from '@/components/admin/AdminPageHeader';
import AdminFormActions from '@/components/admin/AdminFormActions';
import AdminForm from '@/components/admin/AdminForm';
import SlugField from '@/components/admin/SlugField';

import { requireAdmin } from '@/lib/auth/require-admin';

import {
  createProject,
  SlugConflictError,
} from '@/lib/db/projects';

import {
  initialFormState,
  type FormState,
} from '@/lib/validation/form-state';

import {
  validate,
  required,
} from '@/lib/validation';

export const dynamic = 'force-dynamic';

const PROJECT_FORM_ID = 'new-project-form';

async function createProjectAction(
  state: FormState,
  formData: FormData,
): Promise<FormState> {
  'use server';

  const user = await requireAdmin();

  const name = String(
    formData.get('name') ?? '',
  ).trim();

  const slug = String(
    formData.get('slug') ?? '',
  ).trim();

  const validation = validate({
    name: required(name),
    slug: required(slug),
  });

  if (!validation.valid) {
    return validation;
  }

  try {
    const project = await createProject({
      authorId: user.id,
      name,
      slug,
      shortDescription: null,
      description: '',
      status: 'idea',
      // Never public on creation — must be explicitly published
      // on the edit page.
      publishStatus: 'draft',
      startedAt: null,
      completedAt: null,
    });

    redirect(`/admin/projects/${project.id}?saved=1`);
  } catch (error) {
    if (error instanceof SlugConflictError) {
      return {
        errors: {
          slug: 'slugTaken',
        },
      };
    }

    throw error;
  }
}

export default async function NewProjectPage() {
  const t = await getTranslations(
    'admin.projects',
  );

  await requireAdmin();

  return (
    <div className="admin-page">
      <AdminPageHeader
        title={t('new')}
        parent={{ label: t('title'), href: '/admin/projects' }}
        description={t('newDescription')}
        action={
          <div className="admin-page__actions">
            <Link
              href="/admin/projects"
              className="button button--secondary"
            >
              {t('cancel')}
            </Link>

            <button
              type="submit"
              form={PROJECT_FORM_ID}
              className="button button--primary"
            >
              {t('create')}
            </button>
          </div>
        }
      />

      <AdminForm
        id={PROJECT_FORM_ID}
        action={createProjectAction}
        initialState={initialFormState}
        className="admin-form"
        errorSummaryMessage={t('form.formError')}
      >
        <section className="admin-form-section">
          <h2>{t('form.project')}</h2>

          <SlugField
            sourceId="name"
            sourceName="name"
            sourceLabel={t('form.name')}
            slugId="slug"
            slugName="slug"
            slugLabel={t('form.slug')}
            autoGenerate
            autoFocus
            sourceErrorMessages={{
              required: t('errors.nameRequired'),
            }}
            slugErrorMessages={{
              required: t('errors.slugRequired'),
              slugTaken: t('errors.slugTaken'),
            }}
          />
        </section>

        <AdminFormActions
          cancelHref="/admin/projects"
          cancelLabel={t('cancel')}
          submitLabel={t('create')}
          savingLabel={t('form.saving')}
        />
      </AdminForm>
    </div>
  );
}