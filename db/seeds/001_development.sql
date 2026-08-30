BEGIN;

-- ============================================================
-- Content only — no user is created here. Run `npm run
-- seed:admin` first (see README) so at least one user exists;
-- every author_id below attaches to whichever user was created
-- earliest, regardless of username.
-- ============================================================

-- ============================================================
-- Categories
-- ============================================================

INSERT INTO categories (
    name,
    slug,
    description
)
VALUES
    (
        'Electronics',
        'electronics',
        'Electronic circuits, components, measurements and experiments.'
    ),
    (
        'Embedded',
        'embedded',
        'Microcontrollers, firmware and embedded systems.'
    ),
    (
        'Power Electronics',
        'power-electronics',
        'Power supplies, regulators, converters and power control.'
    ),
    (
        'Audio',
        'audio',
        'Audio electronics, guitar electronics and amplifiers.'
    ),
    (
        'RF',
        'rf',
        'Radio frequency electronics, signals, antennas and communications.'
    ),
    (
        'Salvage',
        'salvage',
        'Reverse engineering and reuse of discarded electronic equipment.'
    )
ON CONFLICT (slug) WHERE deleted_at IS NULL DO UPDATE
SET
    name = EXCLUDED.name,
    description = EXCLUDED.description,
    updated_at = NOW();


-- Embedded subcategory

INSERT INTO categories (
    parent_id,
    name,
    slug,
    description
)
SELECT
    id,
    'Microcontrollers',
    'microcontrollers',
    'Microcontrollers, development boards and MCU experiments.'
FROM categories
WHERE slug = 'embedded'
ON CONFLICT (slug) WHERE deleted_at IS NULL DO UPDATE
SET
    name = EXCLUDED.name,
    parent_id = EXCLUDED.parent_id,
    description = EXCLUDED.description,
    updated_at = NOW();


-- ============================================================
-- Tags
-- ============================================================

INSERT INTO tags (name, slug)
VALUES
    ('LT1074', 'lt1074'),
    ('TL431', 'tl431'),
    ('LM358', 'lm358'),
    ('Switching Regulator', 'switching-regulator'),
    ('Bench PSU', 'bench-psu'),
    ('AVR', 'avr'),
    ('EFM32', 'efm32'),
    ('ESP32', 'esp32'),
    ('KiCad', 'kicad'),
    ('Firmware', 'firmware')
ON CONFLICT (slug) WHERE deleted_at IS NULL DO UPDATE
SET
    name = EXCLUDED.name,
    updated_at = NOW();


-- ============================================================
-- Projects
-- ============================================================

INSERT INTO projects (
    author_id,
    name,
    slug,
    short_description,
    description,
    status,
    started_at
)
SELECT
    id,
    'LT1074 Adjustable CV/CC Bench Supply',
    'lt1074-bench-supply',
    'Adjustable switching-regulator bench supply with constant-voltage and constant-current control.',
    'A switching-regulator bench supply built around the LT1074CT1. The project documents the circuit, experiments, failures, measurements and debugging process.',
    'active',
    '2026-01-01'
FROM users
ORDER BY id ASC
LIMIT 1
ON CONFLICT (slug) WHERE deleted_at IS NULL DO UPDATE
SET
    name = EXCLUDED.name,
    short_description = EXCLUDED.short_description,
    description = EXCLUDED.description,
    status = EXCLUDED.status,
    updated_at = NOW();


INSERT INTO projects (
    author_id,
    name,
    slug,
    short_description,
    description,
    status,
    started_at
)
SELECT
    id,
    'NeoLab Firmware Platform',
    'neolab-firmware',
    'A growing firmware platform for laboratory hardware and experiments.',
    'Firmware work covering microcontrollers, displays, buses, drivers, measurement equipment and experimental laboratory hardware.',
    'active',
    '2026-01-01'
FROM users
ORDER BY id ASC
LIMIT 1
ON CONFLICT (slug) WHERE deleted_at IS NULL DO UPDATE
SET
    name = EXCLUDED.name,
    short_description = EXCLUDED.short_description,
    description = EXCLUDED.description,
    status = EXCLUDED.status,
    updated_at = NOW();


INSERT INTO projects (
    author_id,
    name,
    slug,
    short_description,
    description,
    status,
    started_at,
    completed_at
)
SELECT
    id,
    'BornHack 2019 Badge',
    'bornhack-2019-badge',
    'Recovering and reprogramming a discarded BornHack 2019 badge.',
    'A discarded 2019 conference badge found at Myrorna became an embedded reverse-engineering and firmware project based on the Silicon Labs EFM32HG322F64.',
    'completed',
    '2026-07-01',
    '2026-08-01'
FROM users
ORDER BY id ASC
LIMIT 1
ON CONFLICT (slug) WHERE deleted_at IS NULL DO UPDATE
SET
    name = EXCLUDED.name,
    short_description = EXCLUDED.short_description,
    description = EXCLUDED.description,
    status = EXCLUDED.status,
    started_at = EXCLUDED.started_at,
    completed_at = EXCLUDED.completed_at,
    updated_at = NOW();


-- ============================================================
-- Articles
-- ============================================================

INSERT INTO articles (
    author_id,
    title,
    slug,
    excerpt,
    content,
    status,
    published_at
)
SELECT
    id,
    'Building an LT1074 Switching Bench Supply',
    'building-lt1074-switching-bench-supply',
    'Why build another adjustable bench supply, and why this one uses a switching regulator instead of the usual LM317 or LM723?',
    '# Building an LT1074 Switching Bench Supply

This is the development story of an adjustable CV/CC bench supply based on the LT1074CT1.

The goal is not to reproduce a textbook circuit, but to document the actual hardware, measurements, mistakes and debugging process.

The project is still evolving.',
    'published',
    '2026-08-01T10:00:00+02:00'
FROM users
ORDER BY id ASC
LIMIT 1
ON CONFLICT (slug) WHERE deleted_at IS NULL DO UPDATE
SET
    title = EXCLUDED.title,
    excerpt = EXCLUDED.excerpt,
    content = EXCLUDED.content,
    status = EXCLUDED.status,
    published_at = EXCLUDED.published_at,
    updated_at = NOW();


INSERT INTO articles (
    author_id,
    title,
    slug,
    excerpt,
    content,
    status,
    published_at
)
SELECT
    id,
    'The Reverse-Power Mistake',
    'lt1074-reverse-power-mistake',
    'A bench-supply debugging story involving reverse power and the lessons that followed.',
    '# The Reverse-Power Mistake

Power electronics has a way of making small mistakes very expensive.

This note documents one of the failures encountered while developing the LT1074 bench supply and how the circuit was investigated afterward.',
    'published',
    '2026-08-03T10:00:00+02:00'
FROM users
ORDER BY id ASC
LIMIT 1
ON CONFLICT (slug) WHERE deleted_at IS NULL DO UPDATE
SET
    title = EXCLUDED.title,
    excerpt = EXCLUDED.excerpt,
    content = EXCLUDED.content,
    status = EXCLUDED.status,
    published_at = EXCLUDED.published_at,
    updated_at = NOW();


INSERT INTO articles (
    author_id,
    title,
    slug,
    excerpt,
    content,
    status,
    published_at
)
SELECT
    id,
    'Bringing a Discarded BornHack 2019 Badge Back to Life',
    'bornhack-2019-badge',
    'A discarded conference badge from Myrorna became a programmable embedded platform.',
    '# Bringing a Discarded BornHack 2019 Badge Back to Life

I found this badge discarded at Myrorna.

Instead of treating it as electronic waste, I identified the hardware, investigated the EFM32HG322F64 MCU and started building firmware for it.

This is the story of that process.',
    'published',
    '2026-08-05T10:00:00+02:00'
FROM users
ORDER BY id ASC
LIMIT 1
ON CONFLICT (slug) WHERE deleted_at IS NULL DO UPDATE
SET
    title = EXCLUDED.title,
    excerpt = EXCLUDED.excerpt,
    content = EXCLUDED.content,
    status = EXCLUDED.status,
    published_at = EXCLUDED.published_at,
    updated_at = NOW();


INSERT INTO articles (
    author_id,
    title,
    slug,
    excerpt,
    content,
    status
)
SELECT
    id,
    'Bringing Up the ST7789 Display',
    'st7789-display-bringup',
    'The first steps toward a reusable display layer for the NeoLab firmware platform.',
    '# Bringing Up the ST7789 Display

The NeoLab firmware platform needs a display layer.

This article documents the hardware mapping, USART configuration and incremental bring-up of the ST7789 display.',
    'draft'
FROM users
ORDER BY id ASC
LIMIT 1
ON CONFLICT (slug) WHERE deleted_at IS NULL DO UPDATE
SET
    title = EXCLUDED.title,
    excerpt = EXCLUDED.excerpt,
    content = EXCLUDED.content,
    status = EXCLUDED.status,
    updated_at = NOW();


INSERT INTO articles (
    author_id,
    title,
    slug,
    excerpt,
    content,
    status
)
SELECT
    id,
    'Decoding Old TV Button Boards',
    'decoding-old-tv-button-boards',
    'An early step toward treating discarded electronics as systems that can be understood and reused.',
    '# Decoding Old TV Button Boards

Before looking for sophisticated interfaces, I started with something much simpler: old TV button boards.

Buttons, displays and unknown connectors become interesting once we stop treating the board as a black box.',
    'draft'
FROM users
ORDER BY id ASC
LIMIT 1
ON CONFLICT (slug) WHERE deleted_at IS NULL DO UPDATE
SET
    title = EXCLUDED.title,
    excerpt = EXCLUDED.excerpt,
    content = EXCLUDED.content,
    status = EXCLUDED.status,
    updated_at = NOW();


-- ============================================================
-- Notes
-- ============================================================

INSERT INTO notes (
    author_id,
    title,
    slug,
    content,
    status,
    published_at
)
SELECT
    id,
    'TL431 measured at 2.516 V',
    'tl431-measured-2-516v',
    'Measured TL431 reference voltage: approximately 2.516 V.',
    'published',
    '2026-08-06T09:00:00+02:00'
FROM users
ORDER BY id ASC
LIMIT 1
ON CONFLICT (slug) WHERE deleted_at IS NULL DO UPDATE
SET
    title = EXCLUDED.title,
    content = EXCLUDED.content,
    status = EXCLUDED.status,
    published_at = EXCLUDED.published_at,
    updated_at = NOW();


INSERT INTO notes (
    author_id,
    title,
    slug,
    content,
    status,
    published_at
)
SELECT
    id,
    'ST7789 USART pin mapping',
    'st7789-usart-pin-mapping',
    'DISP_SDA = PC1 / USART1_TX. DISP_SCL = PC3 / USART1_CLK. DISP_DC = PA2. DISP_RES = PC2. DISP_BLK = PA1.',
    'published',
    '2026-08-07T09:00:00+02:00'
FROM users
ORDER BY id ASC
LIMIT 1
ON CONFLICT (slug) WHERE deleted_at IS NULL DO UPDATE
SET
    title = EXCLUDED.title,
    content = EXCLUDED.content,
    status = EXCLUDED.status,
    published_at = EXCLUDED.published_at,
    updated_at = NOW();


INSERT INTO notes (
    author_id,
    title,
    slug,
    content,
    status
)
SELECT
    id,
    'Salvage: microwave EMI filter',
    'salvage-microwave-emi-filter',
    'Recovered an EMI filter from a discarded microwave. Potentially useful for future mains-powered laboratory equipment.',
    'draft'
FROM users
ORDER BY id ASC
LIMIT 1
ON CONFLICT (slug) WHERE deleted_at IS NULL DO UPDATE
SET
    title = EXCLUDED.title,
    content = EXCLUDED.content,
    status = EXCLUDED.status,
    updated_at = NOW();


-- ============================================================
-- Article <-> Categories
-- ============================================================

INSERT INTO article_categories (article_id, category_id)
SELECT a.id, c.id
FROM articles a
CROSS JOIN categories c
WHERE a.slug = 'building-lt1074-switching-bench-supply'
  AND c.slug IN ('electronics', 'power-electronics')
ON CONFLICT DO NOTHING;


INSERT INTO article_categories (article_id, category_id)
SELECT a.id, c.id
FROM articles a
CROSS JOIN categories c
WHERE a.slug = 'lt1074-reverse-power-mistake'
  AND c.slug IN ('electronics', 'power-electronics')
ON CONFLICT DO NOTHING;


INSERT INTO article_categories (article_id, category_id)
SELECT a.id, c.id
FROM articles a
CROSS JOIN categories c
WHERE a.slug = 'bornhack-2019-badge'
  AND c.slug IN ('embedded', 'microcontrollers', 'salvage')
ON CONFLICT DO NOTHING;


INSERT INTO article_categories (article_id, category_id)
SELECT a.id, c.id
FROM articles a
CROSS JOIN categories c
WHERE a.slug = 'st7789-display-bringup'
  AND c.slug IN ('embedded', 'microcontrollers')
ON CONFLICT DO NOTHING;


INSERT INTO article_categories (article_id, category_id)
SELECT a.id, c.id
FROM articles a
CROSS JOIN categories c
WHERE a.slug = 'decoding-old-tv-button-boards'
  AND c.slug IN ('electronics', 'embedded', 'salvage')
ON CONFLICT DO NOTHING;


-- ============================================================
-- Article <-> Tags
-- ============================================================

INSERT INTO article_tags (article_id, tag_id)
SELECT a.id, t.id
FROM articles a
CROSS JOIN tags t
WHERE a.slug = 'building-lt1074-switching-bench-supply'
  AND t.slug IN ('lt1074', 'switching-regulator', 'bench-psu')
ON CONFLICT DO NOTHING;


INSERT INTO article_tags (article_id, tag_id)
SELECT a.id, t.id
FROM articles a
CROSS JOIN tags t
WHERE a.slug = 'lt1074-reverse-power-mistake'
  AND t.slug IN ('lt1074', 'switching-regulator', 'bench-psu')
ON CONFLICT DO NOTHING;


INSERT INTO article_tags (article_id, tag_id)
SELECT a.id, t.id
FROM articles a
CROSS JOIN tags t
WHERE a.slug = 'bornhack-2019-badge'
  AND t.slug IN ('efm32', 'firmware')
ON CONFLICT DO NOTHING;


INSERT INTO article_tags (article_id, tag_id)
SELECT a.id, t.id
FROM articles a
CROSS JOIN tags t
WHERE a.slug = 'st7789-display-bringup'
  AND t.slug IN ('efm32', 'firmware')
ON CONFLICT DO NOTHING;


INSERT INTO article_tags (article_id, tag_id)
SELECT a.id, t.id
FROM articles a
CROSS JOIN tags t
WHERE a.slug = 'decoding-old-tv-button-boards'
  AND t.slug IN ('firmware')
ON CONFLICT DO NOTHING;


-- ============================================================
-- Project <-> Categories
-- ============================================================

INSERT INTO project_categories (project_id, category_id)
SELECT p.id, c.id
FROM projects p
CROSS JOIN categories c
WHERE p.slug = 'lt1074-bench-supply'
  AND c.slug IN ('electronics', 'power-electronics')
ON CONFLICT DO NOTHING;


INSERT INTO project_categories (project_id, category_id)
SELECT p.id, c.id
FROM projects p
CROSS JOIN categories c
WHERE p.slug = 'neolab-firmware'
  AND c.slug IN ('embedded', 'microcontrollers')
ON CONFLICT DO NOTHING;


INSERT INTO project_categories (project_id, category_id)
SELECT p.id, c.id
FROM projects p
CROSS JOIN categories c
WHERE p.slug = 'bornhack-2019-badge'
  AND c.slug IN ('embedded', 'microcontrollers', 'salvage')
ON CONFLICT DO NOTHING;


-- ============================================================
-- Project <-> Tags
-- ============================================================

INSERT INTO project_tags (project_id, tag_id)
SELECT p.id, t.id
FROM projects p
CROSS JOIN tags t
WHERE p.slug = 'lt1074-bench-supply'
  AND t.slug IN ('lt1074', 'switching-regulator', 'bench-psu', 'tl431', 'lm358')
ON CONFLICT DO NOTHING;


INSERT INTO project_tags (project_id, tag_id)
SELECT p.id, t.id
FROM projects p
CROSS JOIN tags t
WHERE p.slug = 'neolab-firmware'
  AND t.slug IN ('efm32', 'esp32', 'avr', 'firmware', 'kicad')
ON CONFLICT DO NOTHING;


INSERT INTO project_tags (project_id, tag_id)
SELECT p.id, t.id
FROM projects p
CROSS JOIN tags t
WHERE p.slug = 'bornhack-2019-badge'
  AND t.slug IN ('efm32', 'firmware')
ON CONFLICT DO NOTHING;


-- ============================================================
-- Project <-> Articles
-- ============================================================

INSERT INTO project_articles (project_id, article_id, sort_order)
SELECT p.id, a.id, 0
FROM projects p
CROSS JOIN articles a
WHERE p.slug = 'lt1074-bench-supply'
  AND a.slug = 'building-lt1074-switching-bench-supply'
ON CONFLICT DO NOTHING;


INSERT INTO project_articles (project_id, article_id, sort_order)
SELECT p.id, a.id, 1
FROM projects p
CROSS JOIN articles a
WHERE p.slug = 'lt1074-bench-supply'
  AND a.slug = 'lt1074-reverse-power-mistake'
ON CONFLICT DO NOTHING;


INSERT INTO project_articles (project_id, article_id, sort_order)
SELECT p.id, a.id, 0
FROM projects p
CROSS JOIN articles a
WHERE p.slug = 'neolab-firmware'
  AND a.slug = 'st7789-display-bringup'
ON CONFLICT DO NOTHING;


INSERT INTO project_articles (project_id, article_id, sort_order)
SELECT p.id, a.id, 0
FROM projects p
CROSS JOIN articles a
WHERE p.slug = 'bornhack-2019-badge'
  AND a.slug = 'bornhack-2019-badge'
ON CONFLICT DO NOTHING;


-- ============================================================
-- Article <-> Notes
-- ============================================================

INSERT INTO article_notes (article_id, note_id)
SELECT a.id, n.id
FROM articles a
CROSS JOIN notes n
WHERE a.slug = 'building-lt1074-switching-bench-supply'
  AND n.slug = 'tl431-measured-2-516v'
ON CONFLICT DO NOTHING;


INSERT INTO article_notes (article_id, note_id)
SELECT a.id, n.id
FROM articles a
CROSS JOIN notes n
WHERE a.slug = 'st7789-display-bringup'
  AND n.slug = 'st7789-usart-pin-mapping'
ON CONFLICT DO NOTHING;


INSERT INTO article_notes (article_id, note_id)
SELECT a.id, n.id
FROM articles a
CROSS JOIN notes n
WHERE a.slug = 'decoding-old-tv-button-boards'
  AND n.slug = 'salvage-microwave-emi-filter'
ON CONFLICT DO NOTHING;


-- ============================================================
-- Project <-> Notes
-- ============================================================

INSERT INTO project_notes (project_id, note_id)
SELECT p.id, n.id
FROM projects p
CROSS JOIN notes n
WHERE p.slug = 'lt1074-bench-supply'
  AND n.slug = 'tl431-measured-2-516v'
ON CONFLICT DO NOTHING;


INSERT INTO project_notes (project_id, note_id)
SELECT p.id, n.id
FROM projects p
CROSS JOIN notes n
WHERE p.slug = 'neolab-firmware'
  AND n.slug = 'st7789-usart-pin-mapping'
ON CONFLICT DO NOTHING;


INSERT INTO project_notes (project_id, note_id)
SELECT p.id, n.id
FROM projects p
CROSS JOIN notes n
WHERE p.slug = 'bornhack-2019-badge'
  AND n.slug = 'salvage-microwave-emi-filter'
ON CONFLICT DO NOTHING;


COMMIT;