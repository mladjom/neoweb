import { ActivityFeed } from '@/components/content/ActivityFeed';
import { getRecentActivity } from '@/lib/content/recent-activity';
import { formatDate } from '@/lib/format/date';

export const dynamic = 'force-dynamic';

export default async function Home() {
  const activity = await getRecentActivity(12);

  return (
    <div className="content-page">
      <header className="content-reading">
        <div className="meta-line">
          <span>NEOWEB / WORKSHOP LOG</span>
        </div>

        <div className="article-rule" />

        <h1 className="page-title">
          Projects, experiments, repairs and technical notes
        </h1>

        <p className="page-introduction">
          Hardware, firmware and embedded systems work — built,
          tested, taken apart and occasionally brought back to
          life.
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
