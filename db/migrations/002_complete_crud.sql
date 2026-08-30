BEGIN;

-- ============================================================
-- Soft delete + active-slug-uniqueness for Articles, Projects,
-- Notes, Categories, Tags.
--
-- Media already has deleted_at and title/slug from the earlier
-- media rework — only its slug-uniqueness index needs correcting
-- here (see below), not the deleted_at/title/slug columns
-- themselves.
--
-- Pattern for each model:
--   1. add deleted_at
--   2. drop the old plain UNIQUE(slug) constraint
--   3. replace it with a partial unique index that only applies
--      to active (deleted_at IS NULL) rows — this is what allows
--      a trashed record and a new active record to share a slug,
--      per the CRUD doc's explicit rule.
--   4. index deleted_at for trash/active filtering
-- ============================================================

-- Articles
ALTER TABLE articles
    ADD COLUMN deleted_at TIMESTAMPTZ;

ALTER TABLE articles
    DROP CONSTRAINT articles_slug_key;

CREATE UNIQUE INDEX articles_slug_unique_active
    ON articles(slug)
    WHERE deleted_at IS NULL;

CREATE INDEX idx_articles_deleted_at
    ON articles(deleted_at);


-- Projects
ALTER TABLE projects
    ADD COLUMN deleted_at TIMESTAMPTZ;

ALTER TABLE projects
    DROP CONSTRAINT projects_slug_key;

CREATE UNIQUE INDEX projects_slug_unique_active
    ON projects(slug)
    WHERE deleted_at IS NULL;

CREATE INDEX idx_projects_deleted_at
    ON projects(deleted_at);


-- Notes
ALTER TABLE notes
    ADD COLUMN deleted_at TIMESTAMPTZ;

ALTER TABLE notes
    DROP CONSTRAINT notes_slug_key;

CREATE UNIQUE INDEX notes_slug_unique_active
    ON notes(slug)
    WHERE deleted_at IS NULL;

CREATE INDEX idx_notes_deleted_at
    ON notes(deleted_at);


-- Categories
ALTER TABLE categories
    ADD COLUMN deleted_at TIMESTAMPTZ;

ALTER TABLE categories
    DROP CONSTRAINT categories_slug_key;

CREATE UNIQUE INDEX categories_slug_unique_active
    ON categories(slug)
    WHERE deleted_at IS NULL;

CREATE INDEX idx_categories_deleted_at
    ON categories(deleted_at);


-- Tags
ALTER TABLE tags
    ADD COLUMN deleted_at TIMESTAMPTZ;

ALTER TABLE tags
    DROP CONSTRAINT tags_slug_key;

CREATE UNIQUE INDEX tags_slug_unique_active
    ON tags(slug)
    WHERE deleted_at IS NULL;

CREATE INDEX idx_tags_deleted_at
    ON tags(deleted_at);


-- ============================================================
-- Media: fix the slug-uniqueness index carried over from the
-- earlier media rework. The original only excluded NULL slugs —
-- it never accounted for deleted_at, so a soft-deleted media
-- row's slug would incorrectly block reuse of that slug by any
-- future active upload.
-- ============================================================

DROP INDEX media_slug_unique;

CREATE UNIQUE INDEX media_slug_unique_active
    ON media(slug)
    WHERE slug IS NOT NULL
      AND deleted_at IS NULL;

COMMIT;