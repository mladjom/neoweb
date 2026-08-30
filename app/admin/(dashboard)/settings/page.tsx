import { redirect } from 'next/navigation';
import { getTranslations } from 'next-intl/server';

import AdminPageHeader from '@/components/admin/AdminPageHeader';
import AdminForm from '@/components/admin/AdminForm';
import AdminFormActions from '@/components/admin/AdminFormActions';

import { requireAdmin } from '@/lib/auth/require-admin';

import { getAllSettings, upsertSettings } from '@/lib/db/settings';

import {
  initialFormState,
  type FormState,
} from '@/lib/validation/form-state';

export const dynamic = 'force-dynamic';

const SETTINGS_FORM_ID = 'settings-form';

// One entry per editable key — the form field name IS the settings
// key, so the action can read formData generically instead of
// hand-listing each one twice.
const SETTINGS_FIELDS = [
  { key: 'home.headline', labelKey: 'homeHeadline', multiline: false },
  { key: 'home.intro', labelKey: 'homeIntro', multiline: true },
  { key: 'articles.intro', labelKey: 'articlesIntro', multiline: true },
  { key: 'projects.intro', labelKey: 'projectsIntro', multiline: true },
  { key: 'notes.intro', labelKey: 'notesIntro', multiline: true },
] as const;

async function updateSettingsAction(
  state: FormState,
  formData: FormData,
): Promise<FormState> {
  'use server';

  await requireAdmin();

  const entries = SETTINGS_FIELDS.map((field) => ({
    key: field.key,
    value: String(formData.get(field.key) ?? '').trim(),
  }));

  await upsertSettings(entries);

  redirect('/admin/settings?saved=1');
}

export default async function SettingsPage() {
  const t = await getTranslations('admin.settings');

  await requireAdmin();

  const settings = await getAllSettings();
  const valueByKey = new Map(
    settings.map((setting) => [setting.key, setting.value]),
  );

  return (
    <div className="admin-page">
      <AdminPageHeader
        title={t('title')}
        description={t('description')}
        action={
          <button
            type="submit"
            form={SETTINGS_FORM_ID}
            className="button button--primary"
          >
            {t('form.save')}
          </button>
        }
      />

      <AdminForm
        id={SETTINGS_FORM_ID}
        action={updateSettingsAction}
        initialState={initialFormState}
        className="admin-form"
        successMessage={t('form.saved')}
        errorSummaryMessage={t('form.formError')}
      >
        <section className="admin-form-section">
          {SETTINGS_FIELDS.map((field) => (
            <div className="form-field" key={field.key}>
              <label htmlFor={field.key}>
                {t(`form.${field.labelKey}`)}
              </label>

              {field.multiline ? (
                <textarea
                  id={field.key}
                  name={field.key}
                  rows={3}
                  defaultValue={valueByKey.get(field.key) ?? ''}
                />
              ) : (
                <input
                  id={field.key}
                  name={field.key}
                  type="text"
                  defaultValue={valueByKey.get(field.key) ?? ''}
                />
              )}
            </div>
          ))}
        </section>

        <AdminFormActions
          cancelHref="/admin"
          cancelLabel={t('cancel')}
          submitLabel={t('form.save')}
          savingLabel={t('form.saving')}
        />
      </AdminForm>
    </div>
  );
}
