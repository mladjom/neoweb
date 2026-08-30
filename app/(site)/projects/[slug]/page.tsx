import { notFound } from 'next/navigation';

import Markdown from '@/components/content/Markdown';
import { ProjectHeader } from '@/components/content/ProjectHeader';
import { TagList } from '@/components/content/TagList';
import {
  getPublishedProjectBySlug,
  getProjectArticles,
  getProjectCategories,
  getProjectTags,
} from '@/lib/db/projects';
import { formatDate } from '@/lib/format/date';

export const dynamic = 'force-dynamic';

type ProjectPageProps = {
  params: Promise<{
    slug: string;
  }>;
};

export default async function ProjectPage({
  params,
}: ProjectPageProps) {
  const { slug } = await params;

  const project = await getPublishedProjectBySlug(slug);

  if (!project) {
    notFound();
  }

  const [articles, categories, tags] = await Promise.all([
    getProjectArticles(project.id),
    getProjectCategories(project.id),
    getProjectTags(project.id),
  ]);

  const startedAt = formatDate(project.started_at);

  return (
    <div className="content-page">
      <ProjectHeader
        name={project.name}
        shortDescription={project.short_description}
        status={project.status}
        startedAt={startedAt}
      />

      <Markdown content={project.description} />

      {articles.length > 0 && (
        <section className="content-reading article-meta-section">
          <h2>Articles</h2>

          <ul className="related-list">
            {articles.map((article) => (
              <li key={article.id}>
                <a href={`/articles/${article.slug}`}>
                  {article.title}
                </a>
              </li>
            ))}
          </ul>
        </section>
      )}

      {categories.length > 0 && (
        <section className="content-reading article-meta-section">
          <h2>Categories</h2>

          <ul className="related-list">
            {categories.map((category) => (
              <li key={category.id}>
                <a href={`/categories/${category.slug}`}>
                  {category.name}
                </a>
              </li>
            ))}
          </ul>
        </section>
      )}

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
    </div>
  );
}
