import { MetaLine } from './MetaLine';

type NoteHeaderProps = {
  title: string;
  publishedAt?: string | null;
};

export function NoteHeader({
  title,
  publishedAt,
}: NoteHeaderProps) {
  return (
    <header className="note-header">
      <MetaLine
        type="NOTE"
        date={publishedAt ?? undefined}
      />

      <div className="article-rule" />

      <h1>{title}</h1>
    </header>
  );
}
