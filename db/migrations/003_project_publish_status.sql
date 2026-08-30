BEGIN;

/*
 * Projects had only a lifecycle status (idea/active/paused/completed/
 * abandoned) — a real-world "what stage is this at" concept, separate
 * from "is this ready for me to show the public." A brand-new project
 * (default lifecycle 'idea') was publicly visible immediately, with no
 * way to work on it privately before announcing it. publish_status adds
 * that gate, mirroring articles/notes' existing draft/published/archived
 * status exactly. Defaults to 'draft' so no existing or future project
 * goes public without an explicit publish.
 */

ALTER TABLE projects
    ADD COLUMN publish_status TEXT NOT NULL DEFAULT 'draft';

ALTER TABLE projects
    ADD CONSTRAINT projects_publish_status_check
        CHECK (publish_status IN ('draft', 'published', 'archived'));

CREATE INDEX idx_projects_publish_status
    ON projects(publish_status);

COMMIT;
