import { ContentList } from '@/components/content/ContentList';
import { listPublishedNotes } from '@/lib/db/notes';
import { formatDate } from '@/lib/format/date';

export const dynamic = 'force-dynamic';

export default async function NotesPage() {
  const notes = await listPublishedNotes();

  return (
    <div className="content-page">
      <header className="content-reading">
        <div className="meta-line">
          <span>NOTES / LOG</span>
          <span>{notes.length.toString().padStart(2, '0')}</span>
        </div>

        <div className="article-rule" />

        <h1 className="page-title">
          Notes
        </h1>

        <p className="page-introduction">
          Short observations, fixes and things worth
          remembering that don't need a full article.
        </p>
      </header>

      <div className="content-list-section">
        <ContentList
          items={notes.map((note) => ({
            title: note.title,
            href: `/notes/${note.slug}`,
            meta: formatDate(note.published_at) ?? undefined,
          }))}
        />
      </div>
    </div>
  );
}
