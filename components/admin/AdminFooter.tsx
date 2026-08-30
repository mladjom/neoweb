import { getTranslations } from 'next-intl/server';

export default async function AdminFooter() {
  const t = await getTranslations('admin.common');
  const year = new Date().getFullYear();

  return (
    <footer className="admin-footer">
      <span>
        {t('brand')} · {year}
      </span>
    </footer>
  );
}