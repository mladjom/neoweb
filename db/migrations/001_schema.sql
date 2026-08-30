BEGIN;

CREATE TABLE users (
    id              BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    username        TEXT NOT NULL UNIQUE,
    display_name    TEXT NOT NULL,
    email           TEXT NOT NULL UNIQUE,
    password_hash   TEXT NOT NULL,
    role            TEXT NOT NULL DEFAULT 'author',
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT users_role_check
        CHECK (role IN ('admin', 'author'))
);


CREATE TABLE articles (
    id              BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    author_id       BIGINT NOT NULL REFERENCES users(id),

    title           TEXT NOT NULL,
    slug            TEXT NOT NULL UNIQUE,
    excerpt         TEXT,
    content         TEXT NOT NULL DEFAULT '',

    status          TEXT NOT NULL DEFAULT 'draft',
    published_at    TIMESTAMPTZ,

    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT articles_status_check
        CHECK (status IN ('draft', 'published', 'archived')),

    CONSTRAINT articles_published_check
        CHECK (
            status <> 'published'
            OR published_at IS NOT NULL
        )
);


CREATE TABLE projects (
    id                  BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    author_id           BIGINT NOT NULL REFERENCES users(id),

    name                TEXT NOT NULL,
    slug                TEXT NOT NULL UNIQUE,
    short_description   TEXT,
    description         TEXT NOT NULL DEFAULT '',

    status              TEXT NOT NULL DEFAULT 'idea',

    started_at          DATE,
    completed_at        DATE,

    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT projects_status_check
        CHECK (status IN (
            'idea',
            'active',
            'paused',
            'completed',
            'abandoned'
        )),

    CONSTRAINT projects_dates_check
        CHECK (
            completed_at IS NULL
            OR started_at IS NULL
            OR completed_at >= started_at
        )
);


CREATE TABLE notes (
    id              BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    author_id       BIGINT NOT NULL REFERENCES users(id),

    title           TEXT NOT NULL,
    slug            TEXT NOT NULL UNIQUE,
    content         TEXT NOT NULL DEFAULT '',

    status          TEXT NOT NULL DEFAULT 'draft',
    published_at    TIMESTAMPTZ,

    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT notes_status_check
        CHECK (status IN ('draft', 'published', 'archived')),

    CONSTRAINT notes_published_check
        CHECK (
            status <> 'published'
            OR published_at IS NOT NULL
        )
);


CREATE TABLE categories (
    id              BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    parent_id       BIGINT REFERENCES categories(id) ON DELETE SET NULL,

    name            TEXT NOT NULL,
    slug            TEXT NOT NULL UNIQUE,
    description     TEXT,

    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT categories_name_check
        CHECK (LENGTH(TRIM(name)) > 0)
);


CREATE TABLE tags (
    id              BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

    name            TEXT NOT NULL,
    slug            TEXT NOT NULL UNIQUE,

    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT tags_name_check
        CHECK (LENGTH(TRIM(name)) > 0)
);


CREATE TABLE article_categories (
    article_id      BIGINT NOT NULL REFERENCES articles(id) ON DELETE CASCADE,
    category_id     BIGINT NOT NULL REFERENCES categories(id) ON DELETE CASCADE,

    PRIMARY KEY (article_id, category_id)
);


CREATE TABLE article_tags (
    article_id      BIGINT NOT NULL REFERENCES articles(id) ON DELETE CASCADE,
    tag_id          BIGINT NOT NULL REFERENCES tags(id) ON DELETE CASCADE,

    PRIMARY KEY (article_id, tag_id)
);


CREATE TABLE project_categories (
    project_id      BIGINT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    category_id     BIGINT NOT NULL REFERENCES categories(id) ON DELETE CASCADE,

    PRIMARY KEY (project_id, category_id)
);


CREATE TABLE project_tags (
    project_id      BIGINT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    tag_id          BIGINT NOT NULL REFERENCES tags(id) ON DELETE CASCADE,

    PRIMARY KEY (project_id, tag_id)
);


CREATE TABLE project_articles (
    project_id      BIGINT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    article_id      BIGINT NOT NULL REFERENCES articles(id) ON DELETE CASCADE,

    sort_order      INTEGER NOT NULL DEFAULT 0,

    PRIMARY KEY (project_id, article_id),

    CONSTRAINT project_articles_sort_order_check
        CHECK (sort_order >= 0)
);


CREATE TABLE media (
    id              BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    uploaded_by     BIGINT NOT NULL REFERENCES users(id),

    filename        TEXT NOT NULL,

    storage_path    TEXT UNIQUE,
    thumb_path      TEXT UNIQUE,
    mime_type       TEXT,

    width           INTEGER,
    height          INTEGER,
    size_bytes      BIGINT,

    alt_text        TEXT NOT NULL DEFAULT '',
    caption         TEXT,

    title           TEXT,
    slug            TEXT,
    deleted_at      TIMESTAMPTZ,

    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT media_dimensions_check
        CHECK (
            (width IS NULL AND height IS NULL)
            OR
            (width > 0 AND height > 0)
        ),

    CONSTRAINT media_size_check
        CHECK (
            size_bytes IS NULL
            OR size_bytes >= 0
        ),

    CONSTRAINT media_mime_type_check
        CHECK (
            mime_type IS NULL
            OR mime_type = 'image/webp'
        )
);


CREATE TABLE article_media (
    article_id      BIGINT NOT NULL REFERENCES articles(id) ON DELETE CASCADE,
    media_id        BIGINT NOT NULL REFERENCES media(id) ON DELETE CASCADE,

    sort_order      INTEGER NOT NULL DEFAULT 0,
    role            TEXT NOT NULL DEFAULT 'gallery',

    PRIMARY KEY (article_id, media_id),

    CONSTRAINT article_media_sort_order_check
        CHECK (sort_order >= 0),

    CONSTRAINT article_media_role_check
        CHECK (role IN ('gallery', 'cover', 'inline'))
);


CREATE TABLE project_media (
    project_id      BIGINT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    media_id        BIGINT NOT NULL REFERENCES media(id) ON DELETE CASCADE,

    sort_order      INTEGER NOT NULL DEFAULT 0,
    role            TEXT NOT NULL DEFAULT 'gallery',

    PRIMARY KEY (project_id, media_id),

    CONSTRAINT project_media_sort_order_check
        CHECK (sort_order >= 0),

    CONSTRAINT project_media_role_check
        CHECK (role IN ('gallery', 'cover', 'inline'))
);


CREATE TABLE sessions (
    id              TEXT PRIMARY KEY,
    user_id         BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,

    expires_at      TIMESTAMPTZ NOT NULL,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    last_used_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);


CREATE TABLE article_notes (
    article_id      BIGINT NOT NULL REFERENCES articles(id) ON DELETE CASCADE,
    note_id         BIGINT NOT NULL REFERENCES notes(id) ON DELETE CASCADE,

    PRIMARY KEY (article_id, note_id)
);


CREATE TABLE project_notes (
    project_id      BIGINT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    note_id         BIGINT NOT NULL REFERENCES notes(id) ON DELETE CASCADE,

    PRIMARY KEY (project_id, note_id)
);


CREATE TABLE media_variants (
    id              BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    media_id        BIGINT NOT NULL
                    REFERENCES media(id)
                    ON DELETE CASCADE,

    variant         TEXT NOT NULL,
    width           INTEGER NOT NULL,
    height          INTEGER NOT NULL,

    storage_path    TEXT NOT NULL UNIQUE,
    mime_type       TEXT NOT NULL DEFAULT 'image/webp',
    size_bytes      BIGINT NOT NULL,

    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT media_variants_variant_check
        CHECK (variant IN ('thumb', 'full')),

    CONSTRAINT media_variants_width_check
        CHECK (width > 0),

    CONSTRAINT media_variants_height_check
        CHECK (height > 0),

    CONSTRAINT media_variants_size_check
        CHECK (size_bytes >= 0),

    CONSTRAINT media_variants_mime_type_check
        CHECK (mime_type = 'image/webp'),

    CONSTRAINT media_variants_unique_size
        UNIQUE (media_id, variant, width)
);


CREATE TABLE media_redirects (
    id                  BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    media_id            BIGINT NOT NULL
                        REFERENCES media(id)
                        ON DELETE CASCADE,

    variant             TEXT NOT NULL,
    width               INTEGER NOT NULL,
    old_storage_path    TEXT NOT NULL UNIQUE,

    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);


CREATE INDEX idx_articles_author_id
    ON articles(author_id);

CREATE INDEX idx_articles_status
    ON articles(status);

CREATE INDEX idx_articles_published_at
    ON articles(published_at DESC);


CREATE INDEX idx_projects_author_id
    ON projects(author_id);

CREATE INDEX idx_projects_status
    ON projects(status);


CREATE INDEX idx_notes_author_id
    ON notes(author_id);

CREATE INDEX idx_notes_status
    ON notes(status);

CREATE INDEX idx_notes_published_at
    ON notes(published_at DESC);


CREATE INDEX idx_categories_parent_id
    ON categories(parent_id);


CREATE INDEX idx_article_categories_category_id
    ON article_categories(category_id);

CREATE INDEX idx_article_tags_tag_id
    ON article_tags(tag_id);


CREATE INDEX idx_project_categories_category_id
    ON project_categories(category_id);

CREATE INDEX idx_project_tags_tag_id
    ON project_tags(tag_id);

CREATE INDEX idx_project_articles_article_id
    ON project_articles(article_id);


CREATE INDEX idx_article_media_media_id
    ON article_media(media_id);

CREATE INDEX idx_project_media_media_id
    ON project_media(media_id);


CREATE INDEX idx_media_uploaded_by
    ON media(uploaded_by);

CREATE UNIQUE INDEX media_slug_unique
    ON media(slug)
    WHERE slug IS NOT NULL;

CREATE INDEX idx_media_deleted_at
    ON media(deleted_at);


CREATE INDEX idx_sessions_user_id
    ON sessions(user_id);

CREATE INDEX idx_sessions_expires_at
    ON sessions(expires_at);


CREATE INDEX idx_article_notes_note_id
    ON article_notes(note_id);

CREATE INDEX idx_project_notes_note_id
    ON project_notes(note_id);


CREATE INDEX idx_media_variants_media_id
    ON media_variants(media_id);

CREATE INDEX idx_media_variants_lookup
    ON media_variants(media_id, variant, width);


CREATE INDEX idx_media_redirects_old_path
    ON media_redirects(old_storage_path);


CREATE UNIQUE INDEX idx_project_media_one_cover
    ON project_media(project_id)
    WHERE role = 'cover';

CREATE UNIQUE INDEX idx_article_media_one_cover
    ON article_media(article_id)
    WHERE role = 'cover';


COMMIT;