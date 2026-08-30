type MetaLineProps = {
  type: string;
  category?: string;
  date?: string;
};

export function MetaLine({
  type,
  category,
  date,
}: MetaLineProps) {
  return (
    <div className="meta-line">
      <span>
        {type}
        {category ? ` / ${category}` : ''}
      </span>

      {date && <time>{date}</time>}
    </div>
  );
}
