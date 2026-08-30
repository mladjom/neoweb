import { getTranslations } from 'next-intl/server';

import { ContentList } from '@/components/content/ContentList';
import { listPublishedProjects } from '@/lib/db/projects';
import { getSetting } from '@/lib/db/settings';

export const dynamic = 'force-dynamic';

const DEFAULT_INTRO =
  'Hardware, firmware, tools, repairs and experiments that are ' +
  'being built, tested or explored.';

export default async function ProjectsPage() {
  const t = await getTranslations('public.projects');

  const [projects, intro] = await Promise.all([
    listPublishedProjects(),
    getSetting('projects.intro'),
  ]);

  return (
    <div className="content-page">
      <header className="content-reading">
        <div className="meta-line">
          <span>{t('kicker')}</span>
          <span>
            {projects.length.toString().padStart(2, '0')}
          </span>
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
          items={projects.map((project) => ({
            title: project.name,
            href: `/projects/${project.slug}`,
            excerpt: project.short_description,
            meta: project.status.toUpperCase(),
          }))}
        />
      </div>
    </div>
  );
}
