import { notFound } from 'next/navigation';
import { getTranslations } from 'next-intl/server';

import { ActivityFeed } from '@/components/content/ActivityFeed';
import {
  getCategoryArticles,
  getCategoryBySlug,
  getCategoryProjects,
  listChildCategories,
} from '@/lib/db/taxonomy';
import { formatDate } from '@/lib/format/date';

export const dynamic = 'force-dynamic';

type CategoryPageProps = {
  params: Promise<{
    slug: string;
  }>;
};

export default async function CategoryPage({
  params,
}: CategoryPageProps) {
  const { slug } = await params;

  const t = await getTranslations('public.categories');

  const category = await getCategoryBySlug(slug);

  if (!category) {
    notFound();
  }

  const [children, articles, projects] = await Promise.all([
    listChildCategories(category.id),
    getCategoryArticles(category.id),
    getCategoryProjects(category.id),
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
          <span>{category.slug}</span>
        </div>

        <div className="article-rule" />

        <h1 className="page-title">
          {category.name}
        </h1>

        {category.description && (
          <p className="page-introduction">
            {category.description}
          </p>
        )}
      </header>

      {children.length > 0 && (
        <section className="content-reading article-meta-section">
          <h2>Subcategories</h2>

          <ul className="related-list">
            {children.map((child) => (
              <li key={child.id}>
                <a href={`/categories/${child.slug}`}>
                  {child.name}
                </a>

                {child.description && (
                  <p className="taxonomy-description">
                    {child.description}
                  </p>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="content-reading article-meta-section">
        <h2>Content</h2>

        <ActivityFeed items={items} />
      </section>
    </div>
  );
}
