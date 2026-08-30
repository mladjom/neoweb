import { getTranslations } from 'next-intl/server';

import { ActivityFeed } from '@/components/content/ActivityFeed';
import { getRecentActivity } from '@/lib/content/recent-activity';
import { formatDate } from '@/lib/format/date';
import { getSettings } from '@/lib/db/settings';

export const dynamic = 'force-dynamic';

const DEFAULT_HEADLINE =
  'Projects, experiments, repairs and technical notes';

const DEFAULT_INTRO =
  'Hardware, firmware and embedded systems work — built, ' +
  'tested, taken apart and occasionally brought back to life.';

export default async function Home() {
  const t = await getTranslations('public.home');

  const [activity, settings] = await Promise.all([
    getRecentActivity(12),
    getSettings(['home.headline', 'home.intro']),
  ]);

  return (
    <div className="content-page">
      <header className="content-reading">
        <div className="meta-line">
          <span>{t('kicker')}</span>
        </div>

        <div className="article-rule" />

        <h1 className="page-title">
          {settings.get('home.headline') ?? DEFAULT_HEADLINE}
        </h1>

        <p className="page-introduction">
          {settings.get('home.intro') ?? DEFAULT_INTRO}
        </p>
      </header>

      <div className="content-list-section">
        <ActivityFeed
          items={activity.map((item) => ({
            kind: item.kind,
            title: item.title,
            href: item.href,
            excerpt: item.excerpt,
            date: formatDate(item.date),
          }))}
        />
      </div>
    </div>
  );
}
