type ContentListItem = {
  title: string;
  href: string;
  excerpt?: string | null;
  meta?: string;
};

type ContentListProps = {
  items: ContentListItem[];
};

export function ContentList({
  items,
}: ContentListProps) {
  if (items.length === 0) {
    return (
      <p className="content-list-empty">
        Nothing here yet.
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
          {item.meta && (
            <div className="content-list-meta">
              {item.meta}
            </div>
          )}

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
