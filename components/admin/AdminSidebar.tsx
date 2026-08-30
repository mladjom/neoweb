// components/admin/AdminSidebar.tsx
'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useTranslations } from 'next-intl';
import {
  LayoutDashboard,
  FileText,
  FolderKanban,
  StickyNote,
  FolderTree,
  Tag,
  Image as ImageIcon,
  Settings,
} from 'lucide-react';

const NAV_ITEMS = [
  { href: '/admin', key: 'common.nav.dashboard', Icon: LayoutDashboard },
  { href: '/admin/articles', key: 'articles.section', Icon: FileText },
  { href: '/admin/projects', key: 'projects.section', Icon: FolderKanban },
  { href: '/admin/notes', key: 'notes.section', Icon: StickyNote },
  { href: '/admin/categories', key: 'categories.section', Icon: FolderTree },
  { href: '/admin/tags', key: 'tags.section', Icon: Tag },
  { href: '/admin/media', key: 'media.section', Icon: ImageIcon },
  { href: '/admin/settings', key: 'settings.section', Icon: Settings },
] as const;

function isActive(pathname: string, href: string): boolean {
  if (href === '/admin') {
    return pathname === '/admin';
  }
  return pathname === href || pathname.startsWith(`${href}/`);
}

export default function AdminSidebar() {
  const t = useTranslations('admin');
  const pathname = usePathname();

  return (
    <aside className="admin-sidebar">
      <nav className="admin-sidebar__nav" aria-label={t('common.nav.label')}>
        <ul>
          {NAV_ITEMS.map((item) => {
            const active = isActive(pathname, item.href);
            const Icon = item.Icon;

            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className={
                    active
                      ? 'admin-sidebar__link is-active'
                      : 'admin-sidebar__link'
                  }
                  aria-current={active ? 'page' : undefined}
                >
                  <Icon size={18} aria-hidden="true" />
                  <span>{t(item.key)}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </aside>
  );
}
