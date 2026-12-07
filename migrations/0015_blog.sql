-- 0015: blog system (Phase 9)
PRAGMA foreign_keys = ON;

CREATE TABLE blog_posts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  excerpt TEXT,
  content TEXT NOT NULL DEFAULT '[]',     -- JSON blocks (same format as CMS pages)
  featured_image TEXT,
  author TEXT NOT NULL DEFAULT 'RAMISA Atelier',
  category TEXT,
  tags TEXT NOT NULL DEFAULT '[]',        -- JSON array
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','published')),
  published_at TEXT,
  seo_title TEXT,
  seo_description TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

CREATE INDEX idx_blog_status ON blog_posts(status, published_at);
CREATE INDEX idx_blog_category ON blog_posts(category);
