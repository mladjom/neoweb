import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getTranslations } from 'next-intl/server';

import MarkdownEditor from '@/components/content/MarkdownEditor';
import SlugField from '@/components/admin/SlugField';
import AdminPageHeader from '@/components/admin/AdminPageHeader';
import AdminRelationPicker from '@/components/admin/AdminRelationPicker';
import AdminSelect from '@/components/admin/AdminSelect';
import AdminFieldError from '@/components/admin/AdminFieldError';
import AdminFormActions from '@/components/admin/AdminFormActions';
import AdminForm from '@/components/admin/AdminForm';

import { requireAdmin } from '@/lib/auth/require-admin';

import {
  createArticle,
  setArticleCategories,
  setArticleNotes,
  setArticleProjects,
  setArticleTags,
} from '@/lib/db/articles';

import type { ContentStatus } from '@/lib/db/types';

import { getFormIds } from '@/lib/forms';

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

const ARTICLE_NEW_FORM_ID = 'article-new-form';

const articleStatuses: ContentStatus[] = [
  'draft',
  'published',
  'archived',
];

async function createArticleAction(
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

  const excerpt = String(
    formData.get('excerpt') ?? '',
  ).trim();

  const content = String(
    formData.get('content') ?? '',
  );

  const status = String(
    formData.get('status') ?? 'draft',
  );

  const projectIds = getFormIds(
    formData,
    'projectIds',
  );

  const categoryIds = getFormIds(
    formData,
    'categoryIds',
  );

  const tagIds = getFormIds(
    formData,
    'tagIds',
  );

  const submittedNoteIds = getFormIds(
    formData,
    'noteIds',
  );

  const validation = validate({
    title: required(title),
    slug: required(slug),
    status: oneOf(
      status,
      articleStatuses,
    ),
  });

  if (!validation.valid) {
    return validation;
  }

  const article = await createArticle({
    authorId: user.id,
    title,
    slug,
    excerpt: excerpt || null,
    content,
    status: status as ContentStatus,
  });

  await setArticleProjects(
    article.id,
    projectIds,
  );

  await setArticleCategories(
    article.id,
    categoryIds,
  );

  await setArticleTags(
    article.id,
    tagIds,
  );

  await setArticleNotes(
    article.id,
    submittedNoteIds,
  );

  redirect(`/admin/articles/${article.id}?saved=1`);
}

export default async function NewArticlePage() {
  const t = await getTranslations(
    'admin.articles',
  );

  await requireAdmin();

  return (
    <div className="admin-page">
      <AdminPageHeader
        title={t('new')}
        parent={{ label: t('title'), href: '/admin/articles' }}
        description={t('newDescription')}
        action={
          <div className="admin-page__actions">
            <Link href="/admin/articles" className="button button--secondary">
              {t('cancel')}
            </Link>

            <button
              type="submit"
              form={ARTICLE_NEW_FORM_ID}
              className="button button--primary"
            >
              {t('create')}
            </button>
          </div>
        }
      />

      <AdminForm
        id={ARTICLE_NEW_FORM_ID}
        action={createArticleAction}
        initialState={initialFormState}
        className="admin-form"
        errorSummaryMessage={t('form.formError')}
      >
        <section className="admin-form-section">
          <h2>{t('form.article')}</h2>

          <SlugField
            sourceLabel={t('form.title')}
            slugLabel={t('form.slug')}
            sourceErrorMessages={{ required: t('errors.titleRequired') }}
            slugErrorMessages={{ required: t('errors.slugRequired') }}
          />

          <div className="form-field">
            <label htmlFor="excerpt">
              {t('form.excerpt')}
            </label>

            <input
              id="excerpt"
              name="excerpt"
              type="text"
            />
          </div>

          <MarkdownEditor
            id="content"
            name="content"
            rows={20}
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
          options={articleStatuses.map(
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

        <AdminRelationPicker
          name="projectIds"
          type="project"
          label={t('form.projects')}
          initialSelected={[]}
          emptyMessage={t('form.noProjects')}
        />

        <AdminRelationPicker
          name="categoryIds"
          type="category"
          label={t('form.categories')}
          initialSelected={[]}
          emptyMessage={t('form.noCategories')}
        />

        <AdminRelationPicker
          name="tagIds"
          type="tag"
          label={t('form.tags')}
          initialSelected={[]}
          emptyMessage={t('form.noTags')}
        />

        <AdminRelationPicker
          name="noteIds"
          type="note"
          label={t('form.notes')}
          initialSelected={[]}
          emptyMessage={t('form.noNotes')}
        />

        <AdminFormActions
          cancelHref="/admin/articles"
          cancelLabel={t('cancel')}
          submitLabel={t('create')}
          savingLabel={t('form.saving')}
        />
      </AdminForm>
    </div>
  );
}