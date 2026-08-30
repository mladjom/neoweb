# neoweb

Personal web platform — a hand-built content management system, not a generic CMS.

Built by Mladjo. Neoweb is one of several "neo" projects (alongside neolab, neonodes, and others) under NeoTec.

The site documents real projects and experiments in the author's own voice: electronics salvage, analog electronics, power supplies, audio, microcontrollers, firmware, RF, motors/CNC, Linux, and web development.

The goal is not to publish generic "hacks," but to document the actual path:

    experiment → measurement → failure → debugging → understanding → result

## Stack

- Next.js 16 (App Router, TypeScript, Server Actions)
- PostgreSQL 17
- node-postgres (`pg`) — no ORM
- Nginx
- Docker Compose
- Ubuntu host (`neo1`)
- Next.js standalone production output
- Argon2id for password hashing
- Markdown with `react-markdown` and `remark-gfm`
- `sharp` for image processing (WebP conversion, resizing)
- `next-intl` for i18n

## Infrastructure

    Internet
        │
        ▼
      Nginx
        │
        ├──── /media/  →  served directly from disk
        │
        └──── everything else  →  Next.js
                                       │
                                       ▼
                                  PostgreSQL

Docker Compose services:

    postgres
    app
    nginx

Named volumes:

    media_uploads    — shared between app (writes) and nginx (serves),
                        mounted at /app/media in app and
                        /usr/share/nginx/media (read-only) in nginx

PostgreSQL is intentionally not exposed on a host port. Inside the Compose network it's reachable at `postgres:5432`; the application receives a `DATABASE_URL` pointing there.

Uploaded images are served by nginx directly from the shared volume, bypassing Node entirely for binary data — the app only ever touches the filesystem at upload time, never on read.

TLS/Certbot and final public exposure are deferred until the real domain/deployment path is chosen.

### nginx-specific configuration worth knowing

- `client_max_body_size 12m;` — set explicitly in the `server {}` block. This must stay in sync with `next.config.ts`'s Server Action `bodySizeLimit` and `lib/media/image-pipeline.ts`'s `MAX_UPLOAD_BYTES`. All three are independent gates; if they disagree, the smallest one silently becomes the real limit while the others do nothing.
- `location /media/` — `alias`es straight to the shared volume, with `expires 30d` and `Cache-Control: public, immutable`. Safe to cache aggressively specifically because filenames are UUID-based and never change what they point to.

## Architecture

    Public site
        │
        ├── content presentation
        └── public navigation
              │
              ▼
    Next.js application
              │
        ┌─────┴─────┐
        │           │
      Admin       Public
        │
        ▼
    reusable admin components
        │
        ▼
    server actions / validation
        │
        ▼
    lib/db/*.ts
        │
        ▼
    PostgreSQL

The admin application is intentionally separate from the public presentation layer — separate layout, separate header/footer, separate CSS (`admin.css` vs `site.css`), sharing only `globals.css` tokens.

Database access stays in `lib/db/`. UI components stay in `components/`. Route-specific orchestration stays in `app/`. Validation and form helpers are kept reusable rather than duplicated across every authoring page.

The architecture is deliberately built in layers, and deliberately not over-designed up front. The working approach that's actually held up:

    design → implement → use → notice repetition/friction → refactor → establish reusable pattern → continue

## Project structure

    neoweb/
    ├── AGENTS.md
    ├── CLAUDE.md
    ├── app/
    │   ├── admin/
    │   │   ├── admin.css
    │   │   ├── layout.tsx
    │   │   ├── login/
    │   │   ├── page.tsx
    │   │   ├── articles/
    │   │   │   ├── page.tsx
    │   │   │   ├── new/
    │   │   │   └── [id]/
    │   │   ├── projects/
    │   │   │   ├── page.tsx
    │   │   │   ├── new/
    │   │   │   └── [id]/
    │   │   ├── notes/
    │   │   │   ├── page.tsx
    │   │   │   ├── new/
    │   │   │   └── [id]/
    │   │   ├── categories/
    │   │   │   ├── page.tsx
    │   │   │   ├── new/
    │   │   │   └── [id]/
    │   │   ├── tags/
    │   │   │   ├── page.tsx
    │   │   │   ├── new/
    │   │   │   └── [id]/
    │   │   └── media/
    │   │       └── page.tsx
    │   │
    │   └── (site)/
    │       ├── articles/
    │       ├── projects/
    │       ├── notes/
    │       ├── categories/
    │       ├── tags/
    │       ├── design/
    │       ├── layout.tsx
    │       └── site.css
    │
    ├── components/
    │   ├── admin/
    │   │   ├── AdminCheckboxGroup.tsx
    │   │   ├── AdminFieldError.tsx
    │   │   ├── AdminForm.tsx
    │   │   ├── AdminFormActions.tsx
    │   │   ├── AdminFormError.tsx
    │   │   ├── AdminMetadata.tsx
    │   │   ├── AdminPageHeader.tsx
    │   │   ├── AdminSelect.tsx
    │   │   ├── CopySnippet.tsx
    │   │   ├── Header.tsx
    │   │   ├── Footer.tsx
    │   │   └── SlugField.tsx
    │   ├── content/
    │   │   ├── ArticleHeader.tsx
    │   │   ├── ContentList.tsx
    │   │   ├── Markdown.tsx
    │   │   ├── MarkdownEditor.tsx
    │   │   ├── MetaLine.tsx
    │   │   ├── ProjectHeader.tsx
    │   │   └── TagList.tsx
    │   ├── design/
    │   └── site/
    │
    ├── db/
    │   ├── migrations/
    │   │   ├── 001_initial_schema.sql
    │   │   ├── 002_auth_sessions.sql
    │   │   ├── 003_notes_integration.sql
    │   │   └── 004_media_pipeline.sql
    │   └── seeds/
    │
    ├── lib/
    │   ├── auth/
    │   │   └── require-admin.ts
    │   ├── db/
    │   │   ├── client.ts
    │   │   ├── relations.ts
    │   │   ├── articles.ts
    │   │   ├── projects.ts
    │   │   ├── notes.ts
    │   │   ├── taxonomy.ts
    │   │   ├── media.ts
    │   │   ├── users.ts
    │   │   ├── sessions.ts
    │   │   └── types.ts
    │   ├── media/
    │   │   └── image-pipeline.ts
    │   ├── forms.ts
    │   └── validation/
    │       ├── index.ts
    │       ├── form-state.ts
    │       ├── required.ts
    │       ├── rules.ts
    │       └── types.ts
    │
    ├── scripts/
    │   └── i18n-audit.ts
    ├── i18n/
    │   └── request.ts
    ├── messages/
    │   └── en.json
    ├── nginx/
    │   └── conf.d/
    │       └── neoweb.conf
    ├── docs/
    ├── public/
    ├── Dockerfile
    ├── compose.yaml
    ├── next.config.ts
    ├── package.json
    └── README.md

## Database

PostgreSQL 17 is the source of truth. Schema is SQL-first — SQL migrations are authoritative, no ORM.

    Next.js → lib/db/*.ts → pg → PostgreSQL

### Migrations, in order

    001_schema.sql                    users, sessions, articles, projects, notes,
                                       categories, tags, media, media_variants,
                                       media_redirects, all junction tables, indexes
    002_complete_crud.sql              deleted_at + partial unique slug indexes
                                       (soft-delete support) on articles/projects/
                                       notes/categories/tags
    003_project_publish_status.sql     publish_status (draft/published/archived) on
                                       projects, independent of its lifecycle status
    004_settings.sql                   settings table (key/locale/value) for
                                       editable site copy

Applied via:

    docker compose exec -T postgres \
      psql -U neoweb -d neoweb \
      < db/migrations/00N_name.sql

### Content tables

- `articles`, `projects`, `notes` — the three content types. Articles/Notes/Projects all carry the same `draft/published/archived` visibility status (`status` on articles/notes, `publish_status` on projects — a project is never public until explicitly published, regardless of its lifecycle stage). Projects additionally has its own lifecycle field (`status`: `idea/active/paused/completed/abandoned`) plus `started_at`/`completed_at` date range — orthogonal to publish_status, since "what stage is this project at" and "is this ready to show the world" are independent decisions.
- `categories` — self-referential (`parent_id`), one level of hierarchy supported, cycle prevention is manual (name-only exclusion of self, not full descendant-chain checking — deferred until it's actually needed).
- `tags` — flat, no hierarchy.
- `media` — images only, for now. `storage_path` (full 1600px derivative) and `thumb_path` (320px) are both `NOT NULL UNIQUE`. `alt_text` is `NOT NULL DEFAULT ''` — empty string is legitimate (decorative images), enforced as "must be present, never ambiguous with null," not "must be non-empty." `mime_type` is constrained to always be `'image/webp'`, since the pipeline converts everything on ingest regardless of source format.

### Junction tables

    article_categories, article_tags, article_notes, project_articles
    project_categories, project_tags, project_notes
    article_media, project_media   (schema exists, deliberately unused —
                                     see Media section below)

### Important PostgreSQL / TypeScript decisions

- `BIGINT` → `string` at the `pg` boundary.
- `DATE` columns → JS `Date` at the `pg` boundary, same as `TIMESTAMPTZ` — verified directly against the live DB (no custom type parser is registered in `lib/db/client.ts`, so `pg`'s default `date` parsing applies). `ProjectRow`'s `started_at`/`completed_at: Date | null` is correct as typed; format them with `lib/format/date.ts`'s `formatDate()` rather than hand-rolling `new Date(value).toISOString().slice(0, 10)` at each call site.
- `TIMESTAMPTZ` → JS `Date`.
- All queries use `$1`/`$2` parameters, never string interpolation — except `lib/db/relations.ts`'s `syncRelation`, where `table`/column names are interpolated. That's safe **only** because those values are always hardcoded string literals passed by typed wrapper functions, never user input. See the comment in that file — don't change this function to accept a dynamic table name without re-deriving why the current version is safe.

## Database access layer

- `client.ts` — connection pool
- `relations.ts` — `syncRelation()`, the shared many-to-many write helper (delete-then-reinsert, transactional, optionally ordered via `sort_order`). Used by every `set*` relation function across `articles.ts`/`projects.ts`. Replaced seven near-identical hand-rolled transaction blocks.
- `articles.ts` / `projects.ts` — content CRUD plus the relations each content type owns (categories, tags, notes, and for articles: projects; for projects: articles, media)
- `notes.ts` — note CRUD
- `taxonomy.ts` — category/tag identity (CRUD, get-by-slug) and taxonomy-centric browsing (`getCategoryArticles`, `getTagProjects`, etc.). Does **not** own any relation-mutation functions — those live in the content module on the other side of each relation (see Development Principles).
- `media.ts` — media CRUD (`createMedia`, `listMedia`, `getMediaById`, `updateMediaAltText`)
- `users.ts`, `sessions.ts` — auth

## Authentication

    lib/auth/
    ├── authorization.ts
    ├── current-user.ts
    ├── password.ts
    ├── require-admin.ts
    └── session.ts

Sessions stored server-side in PostgreSQL. Passwords use Argon2id. Roles: `admin`, `author` (only `admin` is actually gated on anywhere yet — `author`'s real permission boundary is an open decision, not yet load-bearing).

`requireAdmin()` consolidates what used to be a repeated four-line get-user/check-null/check-admin/redirect block in every single page — now one call per page/action.

## Reusable admin architecture

    AdminPageHeader     — page title/brand/section/description/action slot
    AdminForm            — wraps useActionState, provides form state via
                            React context (AdminFormStateContext) rather
                            than prop drilling, so field-level errors can
                            be read anywhere inside without passing
                            functions across the server/client boundary
    AdminFieldError       — reads form state from that context, renders
                            a field's error message if present
    AdminFormActions      — cancel link + submit button
    AdminFormError        — form-level (non-field) error display
    AdminCheckboxGroup     — used for every many-to-many relation UI
                            (projects, categories, tags, notes on
                            Articles/Projects). Items need { id, name } —
                            content types whose display field is called
                            something else (title on Article/Note rows)
                            get mapped at the call site, deliberately,
                            so the component stays ignorant of that
                            naming disagreement rather than absorbing it.
    AdminSelect           — labeled select, used for status fields
    AdminMetadata          — read-only key/value display (created/updated/
                            published timestamps)
    SlugField             — paired source+slug inputs with live slugify
    CopySnippet           — click-to-copy markdown snippet (Media page)

The rule, unchanged since it was first written down:

> abstract repeated structure when the repetition becomes real, but keep content-specific logic in the content module.

Content-to-content relations (article↔note, project↔article) live in the *owning* content module (`articles.ts`, `projects.ts`), not in `taxonomy.ts` — taxonomy.ts is reserved for classification concepts (categories, tags), not content-to-content links. This split was made explicit after Notes was added and it became clear "which file owns this relation" needed a real answer, not just a convenient one.

## Media

Images only (JPEG/PNG/WebP/HEIC input accepted). No video, no documents, no audio — deliberately out of scope, not a placeholder.

### Pipeline (`lib/media/image-pipeline.ts`)

On upload:

1. Reject anything over 12MB, or not JPEG/PNG/WebP/HEIC.
2. Auto-orient from EXIF (`.rotate()`), then discard all EXIF metadata (WebP output doesn't carry it forward) — strips phone GPS data unconditionally, no separate step needed.
3. Convert to WebP (quality 80) regardless of source format.
4. Generate four derivatives, all WebP, all sharing one `crypto.randomUUID()`-based name: **480px, 800px, 1600px** (responsive widths) and a **320px thumbnail**. Never upscales past the source's real size.
5. Store the 1600px derivative's path as `storage_path`, the thumbnail's as `thumb_path`. The 480/800 siblings are **not** stored as separate DB columns — they're derived by deterministic filename pattern (`{uuid}-{width}.webp`) via `getResponsiveVariants()`. If `WIDTHS` in the pipeline module ever changes, existing rows' derivatives won't match the new pattern — noted in code, not currently a problem with the small number of images uploaded so far.

### Alt text

Required in spirit, not enforced by a database `CHECK` — `alt_text` is `NOT NULL DEFAULT ''`, and empty string is the *correct* value for genuinely decorative images (screen readers should skip those, not read filler text). The upload form has an explicit "decorative" checkbox; if unchecked, empty alt text blocks submission at the application layer. The database can't distinguish "forgot" from "decorative on purpose," so it doesn't try to.

### Workflow

Upload → media library grid shows a thumbnail, dimensions, alt text, and a ready markdown snippet (`![alt](/media/full/{uuid}-1600.webp)`) with a copy button. Paste that into an article/project's `MarkdownEditor` by hand. No automatic insertion, no picker-from-within-the-editor — deliberately the smallest working version, chosen specifically to find out whether manual copy-paste is actually fine for how the author writes, before building anything fancier.

### `article_media` / `project_media` — schema exists, intentionally not wired up

These junction tables exist from the original schema but have no `set*`/`get*` calls wired into any save action yet. The plan, not yet built: derive them automatically by scanning saved markdown content for `/media/` references and syncing the junction table as a side effect of save — never hand-maintained, always accurate, no separate "attach media" step in the UI. This turns the tables into a derived index (useful for "where is this image used" in the media library, and for safer delete-usage warnings) rather than a second source of truth to keep in sync by hand. Not started.

### Responsive images on the public site

Not yet wired either. The plan: `components/content/Markdown.tsx` post-processes rendered `<img>` tags, recognizing the `{uuid}-1600.webp` naming pattern and rewriting a single `src` into a real `srcset` referencing the 480/800/1600 siblings — string-pattern-based, no DB lookup. Keeps the "paste one URL" authoring workflow unchanged while still shipping real responsive images to visitors.

## Phase 1 — Database Foundation

Complete.

## Phase 2 — Application Structure

Complete. Public routes (`/`, `/articles`, `/articles/[slug]`, `/projects`, `/projects/[slug]`, `/notes`, `/notes/[slug]`, `/categories/[slug]`, `/tags/[slug]`, `/design`) and the admin route skeleton are all in place.

## Phase 3 — Visual Design

Working system, intentionally revisitable after Phase 4 settles.

- Light interface, technical/laboratory influence, warm paper background, ochre/gold + teal accents
- Source Sans 3 (body) / IBM Plex Mono (technical/metadata)
- No rounded corners, no Bootstrap/Tailwind defaults, no unnecessary animation
- Contrast-verified token system in `globals.css` — every accent color has both a "display" shade (buttons, large text, icons) and a separate "text-safe" shade (links, small text), because the raw Solarized-derived accents don't clear AA contrast at body-text size on their own
- Admin chrome (header/footer) uses a dark surface (`--color-ink-bg`) distinct from the public site's paper tone — deliberately: the raw display-shade accents were tuned against a dark base to begin with (they're literally Solarized colors), so the admin's dark chrome is where they were always meant to sit, while the light-safe variants stay for the paper content areas.

## Phase 4 — Content & Administration

In progress.

### Complete

- Authentication (Argon2id, server-side sessions, admin login/logout, `requireAdmin()`)
- Article authoring — full CRUD, Markdown + live preview, relations to projects/categories/tags/notes
- Project authoring — full CRUD, lifecycle status, `publish_status` (draft/published/archived, independent of lifecycle — a project is never public until explicitly published), date range, relations to articles/categories/tags/notes
- Notes authoring — full CRUD, standalone (no taxonomy relations by design — see Development Principles)
- Taxonomy administration — Categories (with parent hierarchy) and Tags, separate list/new/edit pages each, mirroring Articles/Projects
- Reusable admin form system — `AdminForm` + context-based field error display, checkbox groups, select, metadata, slug field, form actions
- `lib/db/relations.ts` — shared `syncRelation()` helper, all many-to-many writes across the codebase now go through it
- Media — upload, WebP conversion, responsive derivative generation, alt-text workflow, media library grid with copy-to-clipboard snippets. Functional end to end, styling and translations deliberately deferred (see Next).
- Responsive `srcset` rendering for markdown-embedded images — `components/content/Markdown.tsx` resolves each pasted `/media/...` URL against `media_variants` (one batched query per render) and emits a real `srcset` from whatever widths actually exist for that image, rather than guessing a fixed 480/800/1600 pattern.

### Not started

- Publishing workflow beyond draft/published/archived status
- SEO/metadata
- Real public content (the flagship LT1074CT1 article)
- Testing/hardening
- `article_media`/`project_media` auto-sync from markdown content
- Category cycle prevention beyond self-reference (A→B→A not currently blocked)
- Media delete (no delete anywhere in the content system yet, by consistent choice, not oversight)

### Phase 4 progression

    4.1  Authentication                         ✓
    4.2  Admin foundation                       ✓
    4.3  Article authoring                      ✓
    4.4  Project authoring                      ✓
    4.5  Notes authoring                        ✓
    4.6  Taxonomy management                    ✓
    4.7  Media management                       ✓ (core) / styling+i18n pending
    4.8  Content relationships                  ✓ (articles/projects ↔ notes)
                                                 → (media auto-attach, not started)
    4.9  Publishing workflow                    →
    4.10 Validation                             ✓ (shared validate/required/oneOf)
    4.11 Authoring UX                           →
    4.12 Real public content                    →
    4.13 SEO / metadata                         →
    4.14 Testing / hardening                    →

Order changes when real implementation reveals a better dependency — this list has already been reordered twice from the original plan.

## i18n

`next-intl`, `messages/en.json`, one namespace per admin section (`admin.articles`, `admin.projects`, `admin.categories`, `admin.tags`, `admin.media`, `admin.settings`, ...). `scripts/i18n-audit.ts` exists to catch missing keys — worth running before considering any admin section "done," since `next-intl` fails loudly (`MISSING_MESSAGE` errors, real 500s) rather than silently rendering blank, and this has caused several real debugging detours this project already.

The public front-end (`app/(site)/`) also uses `next-intl` now, under a `public.*` namespace (`public.articles`, `public.projects`, ...) — short UI labels only (kicker text, section titles). Longer editorial copy (page-introduction paragraphs) deliberately does **not** live in `messages/en.json` — it's in the `settings` table instead (see below), since that's content the site owner edits, not a string a translator would localize. Both public and admin translations stay English-only for now — no locale switcher, no routing changes; real translations for a second language are mostly an insertion into `en.json` (and, for editable copy, more `settings` rows) away when actually needed.

### Settings table

Generic key/value store (`settings(key, locale, value)`, composite primary key) for editable site copy that shouldn't require a redeploy to change — currently the Home/Articles/Projects/Notes page-introduction paragraphs and Home's headline. `locale` defaults to `'en'` and is part of the key even though nothing switches locale yet, specifically so a real second language later is new rows, not a schema change. Edited via `/admin/settings` — one page, one form, no list/CRUD (settings are fixed keys, not user-created records). Public pages fall back to a hardcoded default (the original copy) if a key is ever missing, so a fresh install never renders blank before the settings page has been visited.

## Development principles

- Keep PostgreSQL SQL as the authoritative schema. No ORM without a concrete reason.
- Keep the database access layer separate from UI code. Prefer server-side database access.
- Don't expose PostgreSQL directly to the public network.
- Don't add REST or GraphQL until an actual consumer requires an API.
- Content-to-content relations live in the owning content module; classification (category/tag) relations live in `taxonomy.ts`. Don't blur this — it was blurred once (dead duplicate functions in `taxonomy.ts`) and had to be cleaned up.
- Many-to-many relation writes go through `syncRelation()`, not a hand-rolled transaction block. Seven duplicate blocks is what triggered this extraction — that's the real Rule of Three in practice, not a slogan.
- Avoid premature abstraction; refactor when real repetition appears, not before.
- Don't guess a content type's UI pattern before building it by hand at least once. Categories/Tags were built by hand specifically to find out whether a shared "simple taxonomy form" abstraction was worth it — it wasn't, yet.
- When two or more independent systems enforce the same limit (upload size caps across nginx/Next config/pipeline code; validation across DB constraints and app code), keep them in sync deliberately — mismatches between them are a recurring real source of confusing bugs in this project, not a hypothetical risk.
- Database constraints should encode invariants the database can actually judge (uniqueness, non-null, valid enum). Judgment calls that depend on human intent (is this alt text decorative-on-purpose or forgotten?) belong in the application/UI layer, not a `CHECK` constraint.
- Build the functional system before spending significant effort on visual polish. Revisit polish after real usage provides context — this applied to Phase 3 originally, and applied again to Media's styling/i18n this session.
- Prefer small, verified implementation steps — confirmed by direct testing (a real upload through the real browser, not just a script), not assumed from code review alone.

## Docker commands

Start:

    docker compose up -d

Build and start:

    docker compose up -d --build

Rebuild only the application:

    docker compose up -d --build app

Reload nginx config without a full rebuild:

    docker compose exec nginx nginx -t   # validate first
    docker compose exec nginx nginx -s reload

Logs:

    docker compose logs -f app
    docker compose logs -f nginx

Check services:

    docker compose ps
    docker compose exec postgres pg_isready
    docker compose exec nginx nginx -t

## Database migrations

Apply:

    docker compose exec -T postgres \
      psql -U neoweb -d neoweb \
      < db/migrations/001_schema.sql

### Seeding

Two independent steps — run the first alone for a fresh install with
zero content (just you, registered as admin); run both for local
development with realistic dummy content.

**1. Admin user (required, env-driven)**

Set in `.env`:

    ADMIN_USERNAME=neoweb
    ADMIN_DISPLAY_NAME=Mladjo
    ADMIN_EMAIL=admin@neoweb.local
    ADMIN_PASSWORD=<a real password>

`scripts/seed-admin.ts` hashes `ADMIN_PASSWORD` with Argon2id and
upserts that one admin row — the same hashing path the app itself uses
to verify logins, never a separate one. It needs Node + the project's
`node_modules` (already on the host for `npm run dev`) with network
access to the `postgres` service, so it doesn't run inside the
production `app` container (that image is Next.js's standalone output
only — no scripts, no dev tooling). Run it as a one-off container
against the compose network instead:

    docker run --rm --network neoweb_default --env-file .env \
      -v "$(pwd)":/app -w /app node:22-alpine \
      npx tsx scripts/seed-admin.ts

Safe to re-run: if `ADMIN_USERNAME` already exists, the script leaves
it untouched (including its password) and exits — it's a bootstrap
step, not a password-reset tool.

**2. Dummy content (optional, local dev only)**

    docker compose exec -T postgres \
    psql -U neoweb -d neoweb \
    < db/seeds/001_development.sql

Content only — creates no user. Every article/project/note attaches to
whichever user was created earliest (step 1), regardless of username,
so it works after any admin bootstrap.

Query directly:

    docker compose exec postgres \
    psql -U neoweb -d neoweb \
    -c "
    SELECT 'users' AS table_name, COUNT(*) FROM users
    UNION ALL
    SELECT 'categories', COUNT(*) FROM categories
    UNION ALL
    SELECT 'tags', COUNT(*) FROM tags
    UNION ALL
    SELECT 'articles', COUNT(*) FROM articles
    UNION ALL
    SELECT 'projects', COUNT(*) FROM projects
    UNION ALL
    SELECT 'notes', COUNT(*) FROM notes
    UNION ALL
    SELECT 'article_notes', COUNT(*) FROM article_notes
    UNION ALL
    SELECT 'project_notes', COUNT(*) FROM project_notes
    UNION ALL
    SELECT 'media', COUNT(*) FROM media
    UNION ALL
    SELECT 'media_variants', COUNT(*) FROM media_variants;
    "

(Note: `psql` inside the container needs `-U neoweb -d neoweb` explicitly — relying on host shell env vars like `$POSTGRES_USER` doesn't work, since those are container-internal, not set on the host shell.)

## Local development

    npm run dev                    # normal dev
    docker compose up -d --build   # production-style Docker path
    docker compose logs -f app

Production image uses Next.js standalone output.

## Current checkpoint

- Phases 1–3 complete.
- Phase 4: five content types (Articles, Projects, Notes, Categories, Tags) fully built with create/edit/list, all sharing one reusable admin form/component system.
- Media upload pipeline is functional end-to-end — real browser upload, real WebP conversion, real nginx-served files confirmed working, not just a script-level sanity check.
- `lib/db/relations.ts` refactor complete — no duplicate relation-mutation code left anywhere in the codebase.
- `AdminForm` now supports field-level error display via React context, not just a single form-level message — first exercised for real by Media's conditional alt-text validation.
- Infrastructure notes worth remembering, hard-won this session: Alpine's `adduser --system` does *not* create a same-named group by default (unlike GNU/Debian `adduser`) — the Dockerfile's `nextjs` user's group is `nodejs`, not `nextjs`, and this has already caused one real build failure from assuming otherwise.
- Named Docker volumes are seeded from the image only once, on first mount while empty — rebuilding the image with corrected ownership does **not** retroactively fix a volume that already exists with wrong ownership. Both a Dockerfile fix (for future/fresh volumes) and a direct `chown` on the running container (for the current volume) are needed, and they're not substitutes for each other.

### Next

Not started this session, explicit for next time:

1. Media page styling + i18n (deliberately deferred, not forgotten)
2. `article_media`/`project_media` auto-sync from saved markdown content
3. Responsive `srcset` rendering in `components/content/Markdown.tsx`
4. Publishing workflow
5. Real public content — the flagship LT1074CT1 article
6. SEO/metadata, testing/hardening
7. Decide: is `author` role ever actually going to be used, or is `admin`-only permanent?

The goal remains a clean foundation that survives real use without becoming tangled — not the largest possible CMS.