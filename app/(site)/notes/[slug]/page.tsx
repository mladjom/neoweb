import { notFound } from 'next/navigation';

import Markdown from '@/components/content/Markdown';
import { NoteHeader } from '@/components/content/NoteHeader';
import { getPublishedNoteBySlug } from '@/lib/db/notes';
import { formatDate } from '@/lib/format/date';

export const dynamic = 'force-dynamic';

type NotePageProps = {
  params: Promise<{
    slug: string;
  }>;
};

export default async function NotePage({
  params,
}: NotePageProps) {
  const { slug } = await params;

  const note = await getPublishedNoteBySlug(slug);

  if (!note) {
    notFound();
  }

  return (
    <div className="content-page">
      <NoteHeader
        title={note.title}
        publishedAt={formatDate(note.published_at)}
      />

      <Markdown content={note.content} />
    </div>
  );
}
