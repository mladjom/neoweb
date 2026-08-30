import { MetaLine } from './MetaLine';

type ArticleHeaderProps = {
  title: string;
  excerpt?: string | null;
  category?: string;
  publishedAt?: string | null;
};

export function ArticleHeader({
  title,
  excerpt,
  category,
  publishedAt,
}: ArticleHeaderProps) {
  return (
    <header className="article-header">
      <MetaLine
        type="ARTICLE"
        category={category}
        date={publishedAt ?? undefined}
      />

      <div className="article-rule" />

      <h1>{title}</h1>

      {excerpt && (
        <p className="article-excerpt">
          {excerpt}
        </p>
      )}
    </header>
  );
}
