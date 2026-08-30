import { ContentList } from '@/components/content/ContentList';
import { listPublishedProjects } from '@/lib/db/projects';

export const dynamic = 'force-dynamic';

export default async function ProjectsPage() {
  const projects = await listPublishedProjects();

  return (
    <div className="content-page">
      <header className="content-reading">
        <div className="meta-line">
          <span>PROJECTS / WORKSHOP</span>
          <span>
            {projects.length.toString().padStart(2, '0')}
          </span>
        </div>

        <div className="article-rule" />

        <h1 className="page-title">
          Projects
        </h1>

        <p className="page-introduction">
          Hardware, firmware, tools, repairs and experiments
          that are being built, tested or explored.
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
