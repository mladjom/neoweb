import { listPublishedArticles } from '@/lib/db/articles';
import { ContentList } from '@/components/content/ContentList';
import { formatDate } from '@/lib/format/date';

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
            meta: formatDate(article.published_at) ?? undefined,
          }))}
        />
      </div>
    </div>
  );
}
