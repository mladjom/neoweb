import { getTranslations } from 'next-intl/server';

import { ContentList } from '@/components/content/ContentList';
import { listPublishedNotes } from '@/lib/db/notes';
import { formatDate } from '@/lib/format/date';
import { getSetting } from '@/lib/db/settings';

export const dynamic = 'force-dynamic';

const DEFAULT_INTRO =
  "Short observations, fixes and things worth remembering that " +
  "don't need a full article.";

export default async function NotesPage() {
  const t = await getTranslations('public.notes');

  const [notes, intro] = await Promise.all([
    listPublishedNotes(),
    getSetting('notes.intro'),
  ]);

  return (
    <div className="content-page">
      <header className="content-reading">
        <div className="meta-line">
          <span>{t('kicker')}</span>
          <span>{notes.length.toString().padStart(2, '0')}</span>
        </div>

        <div className="article-rule" />

        <h1 className="page-title">
          {t('title')}
        </h1>

        <p className="page-introduction">
          {intro ?? DEFAULT_INTRO}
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
