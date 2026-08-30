import { getTranslations } from 'next-intl/server';

import { listPublishedArticles } from '@/lib/db/articles';
import { ContentList } from '@/components/content/ContentList';
import { formatDate } from '@/lib/format/date';
import { getSetting } from '@/lib/db/settings';

export const dynamic = 'force-dynamic';

const DEFAULT_INTRO =
  'Technical stories, experiments, repairs, discoveries and ' +
  'things worth remembering.';

export default async function ArticlesPage() {
  const t = await getTranslations('public.articles');

  const [articles, intro] = await Promise.all([
    listPublishedArticles(),
    getSetting('articles.intro'),
  ]);

  return (
    <div className="content-page">
      <header className="content-reading">
        <div className="meta-line">
          <span>{t('kicker')}</span>
          <span>{articles.length.toString().padStart(2, '0')}</span>
        </div>

        <div className="article-rule" />

        <h1 className="page-title">
          {t('title')}
        </h1>

        <p className="page-introduction">
          {intro ?? DEFAULT_INTRO}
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
