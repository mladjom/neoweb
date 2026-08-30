import { listPublishedArticles } from '@/lib/db/articles';
import { listPublishedNotes } from '@/lib/db/notes';
import { listProjects } from '@/lib/db/projects';

export type ActivityItem = {
  kind: 'ARTICLE' | 'PROJECT' | 'NOTE';
  title: string;
  href: string;
  excerpt?: string | null;
  date: Date;
};

// Composes across entities rather than owning one table, so this lives
// outside lib/db/ — the three row types share no common columns or status
// semantics, so this merges three typed, already-publish-filtered queries
// in JS rather than a hand-aliased SQL UNION.
export async function getRecentActivity(limit = 12): Promise<ActivityItem[]> {
  const [articles, notes, projects] = await Promise.all([
    listPublishedArticles(limit),
    listPublishedNotes(limit),
    listProjects(limit),
  ]);

  const items: ActivityItem[] = [
    ...articles
      .filter((article) => article.published_at !== null)
      .map((article) => ({
        kind: 'ARTICLE' as const,
        title: article.title,
        href: `/articles/${article.slug}`,
        excerpt: article.excerpt,
        date: article.published_at as Date,
      })),
    ...notes
      .filter((note) => note.published_at !== null)
      .map((note) => ({
        kind: 'NOTE' as const,
        title: note.title,
        href: `/notes/${note.slug}`,
        date: note.published_at as Date,
      })),
    // Projects have no publish gate — sorted by created_at, not
    // updated_at, so a minor edit doesn't resurface an old project as
    // "new" in the feed.
    ...projects.map((project) => ({
      kind: 'PROJECT' as const,
      title: project.name,
      href: `/projects/${project.slug}`,
      excerpt: project.short_description,
      date: project.created_at,
    })),
  ];

  return items
    .sort((a, b) => b.date.getTime() - a.date.getTime())
    .slice(0, limit);
}
