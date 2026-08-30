BEGIN;

/*
 * Editable site copy (page-introduction paragraphs, etc.) that
 * shouldn't require a redeploy to change. Generic key/value rather
 * than one column per model, so a new kind of editable text later
 * doesn't need another migration — just a new key.
 *
 * locale is part of the primary key even though there's no locale
 * switcher yet and only 'en' rows exist today: adding real
 * translations later is then just inserting more rows, not an
 * ALTER TABLE.
 */

CREATE TABLE settings (
    key         TEXT NOT NULL,
    locale      TEXT NOT NULL DEFAULT 'en',
    value       TEXT NOT NULL,
    updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    PRIMARY KEY (key, locale)
);

INSERT INTO settings (key, locale, value) VALUES
    ('home.headline', 'en', 'Projects, experiments, repairs and technical notes'),
    ('home.intro', 'en', 'Hardware, firmware and embedded systems work — built, tested, taken apart and occasionally brought back to life.'),
    ('articles.intro', 'en', 'Technical stories, experiments, repairs, discoveries and things worth remembering.'),
    ('projects.intro', 'en', 'Hardware, firmware, tools, repairs and experiments that are being built, tested or explored.'),
    ('notes.intro', 'en', 'Short observations, fixes and things worth remembering that don''t need a full article.');

COMMIT;
