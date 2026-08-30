import { MetaLine } from './MetaLine';

type ProjectHeaderProps = {
  name: string;
  shortDescription?: string | null;
  status?: string;
  startedAt?: string | null;
};

export function ProjectHeader({
  name,
  shortDescription,
  status,
  startedAt,
}: ProjectHeaderProps) {
  return (
    <header className="project-header-content">
      <MetaLine
        type="PROJECT"
        category={status}
        date={startedAt ?? undefined}
      />

      <div className="article-rule" />

      <h1>{name}</h1>

      {shortDescription && (
        <p className="project-excerpt">
          {shortDescription}
        </p>
      )}
    </header>
  );
}
