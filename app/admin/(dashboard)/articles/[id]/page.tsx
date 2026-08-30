import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getTranslations } from 'next-intl/server';

import MarkdownEditor from '@/components/content/MarkdownEditor';
import AdminPageHeader from '@/components/admin/AdminPageHeader';
import AdminRelationPicker from '@/components/admin/AdminRelationPicker';
import AdminSelect from '@/components/admin/AdminSelect';
import AdminFieldError from '@/components/admin/AdminFieldError';
import AdminFormActions from '@/components/admin/AdminFormActions';
import AdminForm from '@/components/admin/AdminForm';
import AdminMetadata from '@/components/admin/AdminMetadata';
import SlugField from '@/components/admin/SlugField';

import { requireAdmin } from '@/lib/auth/require-admin';

import {
  getArticleById,
  getArticleCategories,
  getArticleNotes,
  getArticleProjects,
  getArticleTags,
  setArticleCategories,
  setArticleNotes,
  setArticleProjects,
  setArticleTags,
  updateArticle,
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

const ARTICLE_EDIT_FORM_ID = 'article-edit-form';

const articleStatuses: ContentStatus[] = [
  'draft',
  'published',
  'archived',
];

async function updateArticleAction(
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

  const excerpt = String(
    formData.get('excerpt') ?? '',
  ).trim();

  const content = String(
    formData.get('content') ?? '',
  );

  const status = String(
    formData.get('status') ?? 'draft',
  );

  // IDs read from the submitted form — not to be confused with
  // the pre-selected Sets built below in the page component.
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

  const article = await updateArticle(id, {
    title,
    slug,
    excerpt: excerpt || null,
    content,
    status: status as ContentStatus,
  });

  if (!article) {
    return {
      errors: {
        form: 'notFound',
      },
    };
  }

  await setArticleProjects(
    id,
    projectIds,
  );

  await setArticleCategories(
    id,
    categoryIds,
  );

  await setArticleTags(
    id,
    tagIds,
  );

  await setArticleNotes(
    id,
    submittedNoteIds,
  );

  redirect(`/admin/articles/${id}?saved=1`);
}

type EditArticlePageProps = {
  params: Promise<{
    id: string;
  }>;
};

export default async function EditArticlePage({
  params,
}: EditArticlePageProps) {
  const { id } = await params;

  const t = await getTranslations(
    'admin.articles',
  );

  await requireAdmin();

  const [
    article,
    articleProjects,
    articleCategories,
    articleTags,
    articleNotes,
  ] = await Promise.all([
    getArticleById(id),
    getArticleProjects(id),
    getArticleCategories(id),
    getArticleTags(id),
    getArticleNotes(id),
  ]);

  if (!article) {
    redirect('/admin/articles');
  }

  const action = updateArticleAction.bind(
    null,
    article.id,
  );

  return (
    <div className="admin-page">
      <AdminPageHeader
        title={t('edit')}
        parent={{ label: t('title'), href: '/admin/articles' }}
        description={t('editDescription')}
        action={
          <div className="admin-page__actions">
            <Link
              href="/admin/articles"
              className="button button--secondary"
            >
              {t('cancel')}
            </Link>

            <button
              type="submit"
              form={ARTICLE_EDIT_FORM_ID}
              className="button button--primary"
            >
              {t('saveChanges')}
            </button>
          </div>
        }
      />

      <AdminForm
        id={ARTICLE_EDIT_FORM_ID}
        action={action}
        initialState={initialFormState}
        className="admin-form"
        successMessage={t('form.saved')}
        errorSummaryMessage={t('form.formError')}
      >
        <section className="admin-form-section">
          <h2>{t('form.article')}</h2>

          <SlugField
            sourceLabel={t('form.title')}
            sourceValue={article.title}
            slugLabel={t('form.slug')}
            slugValue={article.slug}
            autoFocus={false}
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
              defaultValue={
                article.excerpt ?? ''
              }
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
            value={article.content}
          />
        </section>

        <AdminSelect
          title={t('form.publishing')}
          id="status"
          name="status"
          label={t('form.status')}
          value={article.status}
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

        <AdminMetadata
          title={t('form.metadata')}
          items={[
            {
              label: t('form.createdAt'),
              value:
                article.created_at.toLocaleString(),
            },
            {
              label: t('form.updatedAt'),
              value:
                article.updated_at.toLocaleString(),
            },
            {
              label: t('form.publishedAt'),
              value:
                article.published_at
                  ? article.published_at.toLocaleString()
                  : '—',
            },
          ]}
        />

        <AdminRelationPicker
          name="projectIds"
          type="project"
          label={t('form.projects')}
          initialSelected={articleProjects.map((project) => ({
            id: project.id,
            label: project.name,
            sublabel: project.slug,
          }))}
          emptyMessage={t('form.noProjects')}
        />

        <AdminRelationPicker
          name="categoryIds"
          type="category"
          label={t('form.categories')}
          initialSelected={articleCategories.map((category) => ({
            id: category.id,
            label: category.name,
            sublabel: category.slug,
          }))}
          emptyMessage={t('form.noCategories')}
        />

        <AdminRelationPicker
          name="tagIds"
          type="tag"
          label={t('form.tags')}
          initialSelected={articleTags.map((tag) => ({
            id: tag.id,
            label: tag.name,
            sublabel: tag.slug,
          }))}
          emptyMessage={t('form.noTags')}
        />

        <AdminRelationPicker
          name="noteIds"
          type="note"
          label={t('form.notes')}
          initialSelected={articleNotes.map((note) => ({
            id: note.id,
            label: note.title,
            sublabel: note.slug,
          }))}
          emptyMessage={t('form.noNotes')}
        />

        <AdminFormActions
          cancelHref="/admin/articles"
          cancelLabel={t('cancel')}
          submitLabel={t('saveChanges')}
          savingLabel={t('form.saving')}
        />
      </AdminForm>
    </div>
  );
}