import { notFound } from 'next/navigation';
import { getTranslations } from 'next-intl/server';

import { ActivityFeed } from '@/components/content/ActivityFeed';
import {
  getTagArticles,
  getTagBySlug,
  getTagProjects,
} from '@/lib/db/taxonomy';
import { formatDate } from '@/lib/format/date';

export const dynamic = 'force-dynamic';

type TagPageProps = {
  params: Promise<{
    slug: string;
  }>;
};

export default async function TagPage({
  params,
}: TagPageProps) {
  const { slug } = await params;

  const t = await getTranslations('public.tags');

  const tag = await getTagBySlug(slug);

  if (!tag) {
    notFound();
  }

  const [articles, projects] = await Promise.all([
    getTagArticles(tag.id),
    getTagProjects(tag.id),
  ]);

  const items = [
    ...articles.map((article) => ({
      kind: 'ARTICLE',
      title: article.title,
      href: `/articles/${article.slug}`,
      excerpt: article.excerpt,
      date: formatDate(article.published_at),
    })),
    ...projects.map((project) => ({
      kind: 'PROJECT',
      title: project.name,
      href: `/projects/${project.slug}`,
      excerpt: project.short_description,
      date: formatDate(project.created_at),
    })),
  ];

  return (
    <div className="content-page">
      <header className="content-reading">
        <div className="meta-line">
          <span>{t('kicker')}</span>
          <span>{tag.slug}</span>
        </div>

        <div className="article-rule" />

        <h1 className="page-title">
          {tag.name}
        </h1>

        <p className="page-introduction">
          {t('itemCount', {
            count: items.length,
            name: tag.name,
          })}
        </p>
      </header>

      <div className="content-list-section">
        <ActivityFeed items={items} />
      </div>
    </div>
  );
}
