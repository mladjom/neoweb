import Link from 'next/link';
import { getTranslations } from 'next-intl/server';

import { getCurrentUser } from '@/lib/auth/current-user';

import AdminUserMenu from '@/components/admin/AdminUserMenu';

export default async function AdminHeader() {
  const t = await getTranslations('admin.common');
  const user = await getCurrentUser();

  return (
    <header className="admin-header">
      <Link href="/admin" className="admin-header__brand">
        <span className="admin-header__brand-mark" aria-hidden="true">
          {t('brand').charAt(0)}
        </span>
        <span className="admin-header__brand-text">{t('brand')}</span>
      </Link>

      {user && <AdminUserMenu user={user} logoutLabel={t('nav.logout')} />}
    </header>
  );
}
