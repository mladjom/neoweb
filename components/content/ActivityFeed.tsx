type ActivityFeedItem = {
  kind: string;
  title: string;
  href: string;
  excerpt?: string | null;
  date?: string | null;
};

type ActivityFeedProps = {
  items: ActivityFeedItem[];
  emptyMessage?: string;
};

export function ActivityFeed({
  items,
  emptyMessage = 'Nothing here yet.',
}: ActivityFeedProps) {
  if (items.length === 0) {
    return (
      <p className="content-list-empty">
        {emptyMessage}
      </p>
    );
  }

  return (
    <div className="content-list">
      {items.map((item) => (
        <article
          className="content-list-item"
          key={item.href}
        >
          <div className="content-list-meta">
            {item.kind}
            {item.date ? ` · ${item.date}` : ''}
          </div>

          <h2>
            <a href={item.href}>
              {item.title}
            </a>
          </h2>

          {item.excerpt && (
            <p>{item.excerpt}</p>
          )}
        </article>
      ))}
    </div>
  );
}
