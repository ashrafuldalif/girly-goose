-- 0008: CMS content — banners, homepage sections, navigation, pages, testimonials, settings
PRAGMA foreign_keys = ON;

CREATE TABLE banners (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL,
  eyebrow TEXT,
  image TEXT NOT NULL,
  image_mobile TEXT,
  link_label TEXT,
  link_href TEXT,
  placement TEXT NOT NULL DEFAULT 'home_hero' CHECK (placement IN ('home_hero','home_strip','category')),
  tone TEXT NOT NULL DEFAULT 'dark' CHECK (tone IN ('dark','light','warm')),
  sort_order INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'published' CHECK (status IN ('draft','published')),
  starts_at TEXT,
  ends_at TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

CREATE TABLE homepage_sections (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  key TEXT NOT NULL,                      -- hero | editorial | collection | marquee | flash_sale |
                                          -- best_sellers | new_arrivals | featured | brands |
                                          -- testimonials | newsletter | craft | banner
  eyebrow TEXT,
  title TEXT,
  body TEXT,
  cta_label TEXT,
  cta_href TEXT,
  layout TEXT,                            -- component-specific variant (image-left / image-right / full-bleed …)
  config TEXT,                            -- JSON: component-specific settings (marquee text, grid source, filters)
  image TEXT,
  tone TEXT DEFAULT 'dark',
  sort_order INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'published' CHECK (status IN ('draft','published')),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

CREATE TABLE nav_items (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  menu TEXT NOT NULL DEFAULT 'header',    -- header | footer_col1 | footer_col2 | footer_col3
  label TEXT NOT NULL,
  href TEXT NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_active INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE pages (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  slug TEXT NOT NULL UNIQUE,              -- about | contact | faq | privacy | terms | shipping-returns | care-guide
  title TEXT NOT NULL,
  content TEXT NOT NULL,                  -- JSON blocks [{type:'p'|'h2'|'list'|'qa'|'contact', ...}]
  seo_title TEXT,
  seo_description TEXT,
  status TEXT NOT NULL DEFAULT 'published' CHECK (status IN ('draft','published')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

CREATE TABLE testimonials (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  quotation TEXT NOT NULL,
  name TEXT NOT NULL,
  portrait TEXT,
  is_verified_purchase INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'published' CHECK (status IN ('draft','published')),
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

CREATE TABLE settings (
  key TEXT PRIMARY KEY,                   -- brand.name, contact.email, social.instagram, seo.default_title, vat.rate …
  value TEXT NOT NULL,                    -- string or JSON
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
