import { listPublishedArticles } from '@/lib/db/articles';
import { ContentList } from '@/components/content/ContentList';

export const dynamic = 'force-dynamic';

export default async function ArticlesPage() {
  const articles = await listPublishedArticles();

  return (
    <div className="content-page">
      <header className="content-reading">
        <div className="meta-line">
          <span>ARTICLES / JOURNAL</span>
          <span>{articles.length.toString().padStart(2, '0')}</span>
        </div>

        <div className="article-rule" />

        <h1 className="page-title">
          Articles
        </h1>

        <p className="page-introduction">
          Technical stories, experiments, repairs,
          discoveries and things worth remembering.
        </p>
      </header>

      <div className="content-list-section">
        <ContentList
          items={articles.map((article) => ({
            title: article.title,
            href: `/articles/${article.slug}`,
            excerpt: article.excerpt,
            meta: article.published_at
              ? new Date(article.published_at).toISOString().slice(0, 10)
              : undefined,
          }))}
        />
      </div>
    </div>
  );
}
