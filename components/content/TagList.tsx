type Tag = {
  name: string;
  slug: string;
};

type TagListProps = {
  tags: Tag[];
};

export function TagList({ tags }: TagListProps) {
  if (tags.length === 0) {
    return null;
  }

  return (
    <ul className="tag-list">
      {tags.map((tag) => (
        <li key={tag.slug}>
          <a href={`/tags/${tag.slug}`}>
            {tag.name}
          </a>
        </li>
      ))}
    </ul>
  );
}
