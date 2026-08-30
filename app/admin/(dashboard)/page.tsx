import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import {
  FileText,
  FolderKanban,
  StickyNote,
  FolderTree,
  Tag,
  Image as ImageIcon,
} from 'lucide-react';

import { requireAdmin } from '@/lib/auth/require-admin';
import AdminPageHeader from '@/components/admin/AdminPageHeader';

import { countArticles } from '@/lib/db/articles';
import { countProjects } from '@/lib/db/projects';
import { countNotes } from '@/lib/db/notes';
import { countCategories, countTags } from '@/lib/db/taxonomy';
import { countMedia } from '@/lib/db/media';

export const dynamic = 'force-dynamic';

export default async function AdminPage() {
  const user = await requireAdmin();
  const t = await getTranslations('admin');

  const [
    articles,
    projects,
    notes,
    categories,
    tags,
    media,
  ] = await Promise.all([
    countArticles(),
    countProjects(),
    countNotes(),
    countCategories(),
    countTags(),
    countMedia(),
  ]);

  const stats = [
    { href: '/admin/articles', count: articles, label: t('dashboard.stats.articles'), Icon: FileText, tint: 'blue' },
    { href: '/admin/projects', count: projects, label: t('dashboard.stats.projects'), Icon: FolderKanban, tint: 'brand' },
    { href: '/admin/notes', count: notes, label: t('dashboard.stats.notes'), Icon: StickyNote, tint: 'success' },
    { href: '/admin/categories', count: categories, label: t('dashboard.stats.categories'), Icon: FolderTree, tint: 'info' },
    { href: '/admin/tags', count: tags, label: t('dashboard.stats.tags'), Icon: Tag, tint: 'warning' },
    { href: '/admin/media', count: media, label: t('dashboard.stats.media'), Icon: ImageIcon, tint: 'blue' },
  ];

  return (
    <div className="admin-page">
      <AdminPageHeader
        title={t('title')}
        description={t('welcomeBack', { name: user.display_name })}
      />

      <div className="admin-dashboard__stats">
        {stats.map((stat) => (
          <Link key={stat.href} href={stat.href} className="stat-tile">
            <span className={`stat-tile__icon stat-tile__icon--${stat.tint}`}>
              <stat.Icon size={20} aria-hidden="true" />
            </span>

            <span className="stat-tile__text">
              <span className="stat-tile__label">{stat.label}</span>
              <span className="stat-tile__count">{stat.count}</span>
            </span>
          </Link>
        ))}
      </div>
    </div>
  );
}
