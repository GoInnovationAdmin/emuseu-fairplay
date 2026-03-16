-- ============================================
-- AbottsPlay Database - BACKUP COMPLETO
-- ============================================
-- Database Name: abottsplay-db
-- Database ID: 83073d07-82ec-4572-974f-977519f46da0
-- Backup Date: Sun Nov 23 12:35:23 -03 2025
-- Purpose: Migração de Domínio
-- ============================================
-- IMPORTANTE: Este backup contém TUDO:
-- - Todas as tabelas (incluindo sistema)
-- - Todos os dados
-- - Todos os índices
-- - Todas as migrations aplicadas
-- ============================================

PRAGMA foreign_keys=OFF;
BEGIN TRANSACTION;

-- ============================================
-- TABLE SCHEMAS
-- ============================================

CREATE TABLE _cf_KV (
        key TEXT PRIMARY KEY,
        value BLOB
      ) WITHOUT ROWID;

CREATE TABLE banners (
	id INTEGER PRIMARY KEY AUTOINCREMENT,
	title TEXT NOT NULL,
	subtitle TEXT,
	image_url TEXT NOT NULL,
	link_type TEXT, -- 'content', 'external', 'none'
	link_id INTEGER, -- content_id if link_type is 'content'
	link_url TEXT, -- external URL if link_type is 'external'
	display_order INTEGER DEFAULT 0,
	is_active BOOLEAN DEFAULT 1,
	created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
	updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
, image_mobile_url TEXT, banner_title TEXT, banner_description TEXT);

CREATE TABLE categories (
	id INTEGER PRIMARY KEY AUTOINCREMENT,
	name TEXT NOT NULL,
	slug TEXT NOT NULL UNIQUE,
	description TEXT,
	image_url TEXT,
	display_order INTEGER DEFAULT 0,
	created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
	updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE "content" (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    slug TEXT UNIQUE NOT NULL,
    description TEXT,
    long_description TEXT,
    content_type_id INTEGER,
    content_type_label TEXT,
    thumbnail_url TEXT,
    banner_url TEXT,
    video_url TEXT,
    trailer_url TEXT,
    duration INTEGER,
    release_year INTEGER,
    rating TEXT,
    is_featured INTEGER DEFAULT 0,
    is_published INTEGER DEFAULT 0,
    view_count INTEGER DEFAULT 0,
    display_order INTEGER DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
, temp_thumbnail TEXT, seo_title TEXT, seo_description TEXT, seo_keywords TEXT, og_image_url TEXT);

CREATE TABLE content_categories (
	content_id INTEGER NOT NULL,
	category_id INTEGER NOT NULL,
	PRIMARY KEY (content_id, category_id),
	FOREIGN KEY (content_id) REFERENCES content(id) ON DELETE CASCADE,
	FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE CASCADE
);

CREATE TABLE content_types (
	id INTEGER PRIMARY KEY AUTOINCREMENT,
	name TEXT NOT NULL UNIQUE,
	slug TEXT NOT NULL UNIQUE
);

CREATE TABLE d1_migrations(
		id         INTEGER PRIMARY KEY AUTOINCREMENT,
		name       TEXT UNIQUE,
		applied_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL
);

CREATE TABLE episodes (
	id INTEGER PRIMARY KEY AUTOINCREMENT,
	season_id INTEGER NOT NULL,
	episode_number INTEGER NOT NULL,
	title TEXT NOT NULL,
	description TEXT,
	thumbnail_url TEXT,
	video_url TEXT,
	duration INTEGER, -- in seconds
	created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
	FOREIGN KEY (season_id) REFERENCES seasons(id) ON DELETE CASCADE,
	UNIQUE(season_id, episode_number)
);

CREATE TABLE hero_items (
	id INTEGER PRIMARY KEY AUTOINCREMENT,
	title TEXT NOT NULL,
	subtitle TEXT,
	description TEXT,
	media_type TEXT NOT NULL CHECK(media_type IN ('image', 'video')),
	media_url TEXT NOT NULL,
	thumbnail_url TEXT, -- For video preview
	link_type TEXT DEFAULT 'none' CHECK(link_type IN ('none', 'content', 'category', 'url')),
	link_id INTEGER,
	link_url TEXT,
	display_order INTEGER DEFAULT 0,
	duration INTEGER DEFAULT 5000, -- Duration in ms for images (videos play full length)
	is_active INTEGER DEFAULT 1,
	created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
	updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE menu_items (
	id INTEGER PRIMARY KEY AUTOINCREMENT,
	label TEXT NOT NULL,
	type TEXT NOT NULL CHECK(type IN ('category', 'content_type', 'custom_url', 'page')),
	target_id INTEGER, -- category_id or content_type_id
	custom_url TEXT,
	display_order INTEGER DEFAULT 0,
	is_active INTEGER DEFAULT 1,
	created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
	updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
, hide_from_menu BOOLEAN DEFAULT 0, thumb_format TEXT DEFAULT '16:9', randomize_order INTEGER DEFAULT 0, auto_scroll INTEGER DEFAULT 0);

CREATE TABLE pages (
	id INTEGER PRIMARY KEY AUTOINCREMENT,
	title TEXT NOT NULL,
	slug TEXT NOT NULL UNIQUE,
	content TEXT, -- HTML content from WYSIWYG editor
	meta_description TEXT,
	is_published BOOLEAN DEFAULT 1,
	created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
	updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
, page_type TEXT DEFAULT 'standard', gallery_data TEXT, iframe_url TEXT, gallery_groups TEXT, seo_title TEXT, seo_keywords TEXT, og_image_url TEXT);

CREATE TABLE seasons (
	id INTEGER PRIMARY KEY AUTOINCREMENT,
	content_id INTEGER NOT NULL,
	season_number INTEGER NOT NULL,
	title TEXT,
	description TEXT,
	thumbnail_url TEXT,
	created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
	FOREIGN KEY (content_id) REFERENCES content(id) ON DELETE CASCADE,
	UNIQUE(content_id, season_number)
);

CREATE TABLE settings (
	key TEXT PRIMARY KEY,
	value TEXT NOT NULL,
	description TEXT,
	updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE site_settings (
    id INTEGER PRIMARY KEY CHECK (id = 1), -- Apenas 1 registro
    site_name TEXT DEFAULT 'AbottsPlay',
    logo_url TEXT,
    favicon_url TEXT,
    primary_color TEXT DEFAULT '#e50914',
    secondary_color TEXT DEFAULT '#564d4d',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
, site_description TEXT, site_keywords TEXT, og_image_url TEXT, twitter_handle TEXT, organization_name TEXT, organization_url TEXT, organization_logo TEXT, contact_email TEXT, contact_phone TEXT, social_facebook TEXT, social_instagram TEXT, social_linkedin TEXT, social_youtube TEXT, footer_title TEXT, footer_description TEXT);

CREATE TABLE sqlite_sequence(name,seq);

-- ============================================
-- INDEXES
-- ============================================

CREATE INDEX idx_banners_active ON banners(is_active);

CREATE INDEX idx_banners_order ON banners(display_order);

CREATE INDEX idx_categories_slug ON categories(slug);

CREATE INDEX idx_content_display_order ON content(display_order);

CREATE INDEX idx_content_featured ON content(is_featured);

CREATE INDEX idx_content_published ON content(is_published);

CREATE INDEX idx_content_slug ON content(slug);

CREATE INDEX idx_hero_items_active ON hero_items(is_active, display_order);

CREATE INDEX idx_menu_items_active ON menu_items(is_active, display_order);

CREATE INDEX idx_pages_published ON pages(is_published);

CREATE INDEX idx_pages_slug ON pages(slug);

-- Table _cf_KV is empty

-- Table banners is empty

-- Table categories is empty

-- Table content is empty

-- Table content_categories is empty

-- Table content_types is empty

-- Table d1_migrations is empty

-- Table episodes is empty

-- Table hero_items is empty

-- Table menu_items is empty

-- Table pages is empty

-- Table seasons is empty

-- Table settings is empty

-- Table site_settings is empty

-- Table sqlite_sequence is empty


COMMIT;

-- ============================================
-- Backup completed: Sun Nov 23 12:35:37 -03 2025
-- ============================================
