import { notFound } from 'next/navigation';

import { ArticleHeader } from '@/components/content/ArticleHeader';
import Markdown from '@/components/content/Markdown';
import { TagList } from '@/components/content/TagList';
import {
  getPublishedArticleBySlug,
  getArticleCategories,
  getArticleProjects,
  getArticleTags,
} from '@/lib/db/articles';
import { formatDate } from '@/lib/format/date';

export const dynamic = 'force-dynamic';

type ArticlePageProps = {
  params: Promise<{
    slug: string;
  }>;
};

export default async function ArticlePage({
  params,
}: ArticlePageProps) {
  const { slug } = await params;

  const article = await getPublishedArticleBySlug(slug);

  if (!article) {
    notFound();
  }

  const [categories, tags, projects] = await Promise.all([
    getArticleCategories(article.id),
    getArticleTags(article.id),
    getArticleProjects(article.id),
  ]);

  const category = categories[0]?.name;

  const publishedAt = formatDate(article.published_at);

  return (
    <div className="content-page">
      <ArticleHeader
        title={article.title}
        excerpt={article.excerpt}
        category={category}
        publishedAt={publishedAt}
      />

      <Markdown content={article.content} />

      {tags.length > 0 && (
        <section className="content-reading article-meta-section">
          <h2>Tags</h2>

          <TagList
            tags={tags.map((tag) => ({
              name: tag.name,
              slug: tag.slug,
            }))}
          />
        </section>
      )}

      {projects.length > 0 && (
        <section className="content-reading article-meta-section">
          <h2>Projects</h2>

          <ul className="related-list">
            {projects.map((project) => (
              <li key={project.id}>
                <a href={`/projects/${project.slug}`}>
                  {project.name}
                </a>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
