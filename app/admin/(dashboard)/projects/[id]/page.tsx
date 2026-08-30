import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getTranslations } from 'next-intl/server';

import MarkdownEditor from '@/components/content/MarkdownEditor';

import AdminPageHeader from '@/components/admin/AdminPageHeader';
import AdminSelect from '@/components/admin/AdminSelect';
import AdminFieldError from '@/components/admin/AdminFieldError';
import AdminFormActions from '@/components/admin/AdminFormActions';
import AdminForm from '@/components/admin/AdminForm';
import AdminMetadata from '@/components/admin/AdminMetadata';
import AdminRelationPicker from '@/components/admin/AdminRelationPicker';
import AdminMediaPicker from '@/components/admin/AdminMediaPicker';
import SlugField from '@/components/admin/SlugField';

import { requireAdmin } from '@/lib/auth/require-admin';
import { formatDate } from '@/lib/format/date';

import {
  getProjectById,
  getProjectArticles,
  getProjectCategories,
  getProjectNotes,
  getProjectTags,
  setProjectArticles,
  setProjectCategories,
  setProjectNotes,
  setProjectTags,
  updateProject,
  getProjectCoverMedia,
  getProjectGalleryMedia,
  setProjectCoverMedia,
  setProjectGalleryMedia,
  SlugConflictError,
} from '@/lib/db/projects';

import { toMediaPickerItem } from '@/lib/media/variant-utils';

import type { ContentStatus, ProjectStatus } from '@/lib/db/types';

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

const PROJECT_EDIT_FORM_ID = 'project-edit-form';

const projectStatuses: ProjectStatus[] = [
  'idea',
  'active',
  'paused',
  'completed',
  'abandoned',
];

const projectPublishStatuses: ContentStatus[] = [
  'draft',
  'published',
  'archived',
];

async function updateProjectAction(
  id: string,
  state: FormState,
  formData: FormData,
): Promise<FormState> {
  'use server';

  await requireAdmin();

  const name = String(
    formData.get('name') ?? '',
  ).trim();

  const slug = String(
    formData.get('slug') ?? '',
  ).trim();

  const shortDescription = String(
    formData.get('shortDescription') ?? '',
  ).trim();

  const description = String(
    formData.get('description') ?? '',
  );

  const status = String(
    formData.get('status') ?? 'idea',
  );

  const publishStatus = String(
    formData.get('publishStatus') ?? 'draft',
  );

  const startedAt = String(
    formData.get('startedAt') ?? '',
  ).trim();

  const completedAt = String(
    formData.get('completedAt') ?? '',
  ).trim();

  const articleIds = getFormIds(formData, 'articleIds');
  const categoryIds = getFormIds(formData, 'categoryIds');
  const tagIds = getFormIds(formData, 'tagIds');
  const noteIds = getFormIds(formData, 'noteIds');
  const galleryMediaIds = getFormIds(formData, 'galleryMediaIds');

  const coverMediaId = String(
    formData.get('coverMediaId') ?? '',
  ).trim();

  const validation = validate({
    name: required(name),
    slug: required(slug),
    status: oneOf(status, projectStatuses),
    publishStatus: oneOf(publishStatus, projectPublishStatuses),
  });

  if (!validation.valid) {
    return { errors: validation.errors };
  }

  if (startedAt && completedAt && completedAt < startedAt) {
    return {
      errors: {
        completedAt: 'completedBeforeStarted',
      },
    };
  }

  try {
    const project = await updateProject(id, {
      name,
      slug,
      shortDescription: shortDescription || null,
      description,
      status: status as ProjectStatus,
      publishStatus: publishStatus as ContentStatus,
      startedAt: startedAt || null,
      completedAt: completedAt || null,
    });

    if (!project) {
      return { errors: { form: 'notFound' } };
    }

    await setProjectArticles(id, articleIds);
    await setProjectCategories(id, categoryIds);
    await setProjectTags(id, tagIds);
    await setProjectNotes(id, noteIds);

    /*
     * Gallery first, cover second — the cover wins if the same
     * media item is selected in both.
     */
    await setProjectGalleryMedia(id, galleryMediaIds);
    await setProjectCoverMedia(id, coverMediaId || null);
  } catch (error) {
    if (error instanceof SlugConflictError) {
      return { errors: { slug: 'slugTaken' } };
    }

    throw error;
  }

  redirect(`/admin/projects/${id}?saved=1`);
}

type EditProjectPageProps = {
  params: Promise<{ id: string }>;
};

export default async function EditProjectPage({
  params,
}: EditProjectPageProps) {
  const { id } = await params;

  const t = await getTranslations('admin.projects');

  await requireAdmin();

  const [
    project,
    projectArticles,
    projectCategories,
    projectTags,
    projectNotes,
    coverMedia,
    galleryMedia,
  ] = await Promise.all([
    getProjectById(id),
    getProjectArticles(id),
    getProjectCategories(id),
    getProjectTags(id),
    getProjectNotes(id),
    getProjectCoverMedia(id),
    getProjectGalleryMedia(id),
  ]);

  if (!project) {
    redirect('/admin/projects');
  }

  const action = updateProjectAction.bind(null, project.id);

  const coverSelected = coverMedia
    ? [toMediaPickerItem(coverMedia)]
    : [];

  const gallerySelected = galleryMedia.map(toMediaPickerItem);

  return (
    <div className="admin-page">
      <AdminPageHeader
        title={t('edit')}
        parent={{ label: t('title'), href: '/admin/projects' }}
        description={t('editDescription')}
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
              form={PROJECT_EDIT_FORM_ID}
              className="button button--primary"
            >
              {t('form.save')}
            </button>
          </div>
        }
      />

      <AdminForm
        id={PROJECT_EDIT_FORM_ID}
        action={action}
        initialState={initialFormState}
        className="admin-form"
        successMessage={t('form.saved')}
        errorSummaryMessage={t('form.formError')}
      >
        <section className="admin-form-section">
          <h2>{t('form.project')}</h2>

          <SlugField
            sourceId="name"
            sourceName="name"
            sourceLabel={t('form.name')}
            sourceValue={project.name}
            slugId="slug"
            slugName="slug"
            slugLabel={t('form.slug')}
            slugValue={project.slug}
            autoFocus={false}
            sourceErrorMessages={{
              required: t('errors.nameRequired'),
            }}
            slugErrorMessages={{
              required: t('errors.slugRequired'),
              slugTaken: t('errors.slugTaken'),
            }}
          />

          <div className="form-field">
            <label htmlFor="shortDescription">
              {t('form.shortDescription')}
            </label>

            <input
              id="shortDescription"
              name="shortDescription"
              type="text"
              defaultValue={project.short_description ?? ''}
            />
          </div>

          <MarkdownEditor
            id="description"
            name="description"
            rows={20}
            label={t('form.description')}
            sourceLabel={t('form.markdown.source')}
            previewLabel={t('form.markdown.preview')}
            emptyMessage={t('form.markdown.empty')}
            value={project.description}
            mediaInsert
            mediaInsertLabel={t('form.markdown.insertMedia')}
            mediaSearchPlaceholder={t(
              'form.markdown.mediaSearchPlaceholder',
            )}
            mediaSearchingLabel={t('form.markdown.mediaSearching')}
            mediaNoResultsMessage={t('form.markdown.mediaNoResults')}
          />
        </section>

        <AdminSelect
          title={t('form.publishing')}
          id="publishStatus"
          name="publishStatus"
          label={t('form.publishStatus')}
          value={project.publish_status}
          options={projectPublishStatuses.map((publishStatus) => ({
            value: publishStatus,
            label: t(`publishStatus.${publishStatus}`),
          }))}
        />

        <AdminFieldError
          field="publishStatus"
          messages={{
            invalid: t('errors.invalidPublishStatus'),
          }}
        />

        <AdminSelect
          title={t('form.lifecycle')}
          id="status"
          name="status"
          label={t('form.status')}
          value={project.status}
          options={projectStatuses.map((status) => ({
            value: status,
            label: t(`status.${status}`),
          }))}
        />

        <AdminFieldError
          field="status"
          messages={{
            invalidStatus: t('errors.invalidStatus'),
          }}
        />

        <section className="admin-form-section">
          <h2>{t('form.dates')}</h2>

          <div className="form-row">
            <div className="form-field">
              <label htmlFor="startedAt">{t('form.startedAt')}</label>

              <input
                id="startedAt"
                name="startedAt"
                type="date"
                defaultValue={formatDate(project.started_at) ?? ''}
              />
            </div>

            <div className="form-field">
              <label htmlFor="completedAt">
                {t('form.completedAt')}
              </label>

              <input
                id="completedAt"
                name="completedAt"
                type="date"
                defaultValue={formatDate(project.completed_at) ?? ''}
              />

              <AdminFieldError
                field="completedAt"
                messages={{
                  completedBeforeStarted: t(
                    'errors.completedBeforeStarted',
                  ),
                }}
              />
            </div>
          </div>
        </section>

        <AdminMetadata
          title={t('form.metadata')}
          items={[
            {
              label: t('form.createdAt'),
              value: project.created_at.toLocaleString(),
            },
            {
              label: t('form.updatedAt'),
              value: project.updated_at.toLocaleString(),
            },
          ]}
        />

        <AdminRelationPicker
          name="articleIds"
          type="article"
          label={t('form.articles')}
          initialSelected={projectArticles.map((article) => ({
            id: article.id,
            label: article.title,
            sublabel: article.slug,
          }))}
          emptyMessage={t('form.noArticles')}
        />

        <AdminRelationPicker
          name="categoryIds"
          type="category"
          label={t('form.categories')}
          initialSelected={projectCategories.map((category) => ({
            id: category.id,
            label: category.name,
            sublabel: category.slug,
          }))}
          emptyMessage={t('form.noCategories')}
          creatable
        />

        <AdminRelationPicker
          name="tagIds"
          type="tag"
          label={t('form.tags')}
          initialSelected={projectTags.map((tag) => ({
            id: tag.id,
            label: tag.name,
            sublabel: tag.slug,
          }))}
          emptyMessage={t('form.noTags')}
          creatable
        />

        <AdminRelationPicker
          name="noteIds"
          type="note"
          label={t('form.notes')}
          initialSelected={projectNotes.map((note) => ({
            id: note.id,
            label: note.title,
            sublabel: note.slug,
          }))}
          emptyMessage={t('form.noNotes')}
        />

        <AdminMediaPicker
          name="coverMediaId"
          mode="single"
          label={t('form.cover')}
          initialSelected={coverSelected}
          emptyMessage={t('form.noCover')}
        />

        <AdminMediaPicker
          name="galleryMediaIds"
          mode="multi"
          label={t('form.gallery')}
          initialSelected={gallerySelected}
          emptyMessage={t('form.noGallery')}
        />

        <AdminFormActions
          cancelHref="/admin/projects"
          cancelLabel={t('cancel')}
          submitLabel={t('saveChanges')}
          savingLabel={t('form.saving')}
        />
      </AdminForm>
    </div>
  );
}