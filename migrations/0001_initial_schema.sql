-- Categories table
CREATE TABLE IF NOT EXISTS categories (
	id INTEGER PRIMARY KEY AUTOINCREMENT,
	name TEXT NOT NULL,
	slug TEXT NOT NULL UNIQUE,
	description TEXT,
	image_url TEXT,
	display_order INTEGER DEFAULT 0,
	created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
	updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Content types: movie, series, documentary, etc
CREATE TABLE IF NOT EXISTS content_types (
	id INTEGER PRIMARY KEY AUTOINCREMENT,
	name TEXT NOT NULL UNIQUE,
	slug TEXT NOT NULL UNIQUE
);

-- Main content table (videos, series, etc)
CREATE TABLE IF NOT EXISTS content (
	id INTEGER PRIMARY KEY AUTOINCREMENT,
	title TEXT NOT NULL,
	slug TEXT NOT NULL UNIQUE,
	description TEXT,
	long_description TEXT,
	content_type_id INTEGER NOT NULL,
	thumbnail_url TEXT,
	banner_url TEXT,
	video_url TEXT,
	trailer_url TEXT,
	duration INTEGER, -- in seconds
	release_year INTEGER,
	rating TEXT, -- PG, PG-13, R, etc
	is_featured BOOLEAN DEFAULT 0,
	is_published BOOLEAN DEFAULT 1,
	view_count INTEGER DEFAULT 0,
	created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
	updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
	FOREIGN KEY (content_type_id) REFERENCES content_types(id)
);

-- Content categories relationship (many-to-many)
CREATE TABLE IF NOT EXISTS content_categories (
	content_id INTEGER NOT NULL,
	category_id INTEGER NOT NULL,
	PRIMARY KEY (content_id, category_id),
	FOREIGN KEY (content_id) REFERENCES content(id) ON DELETE CASCADE,
	FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE CASCADE
);

-- Seasons (for series)
CREATE TABLE IF NOT EXISTS seasons (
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

-- Episodes (for series)
CREATE TABLE IF NOT EXISTS episodes (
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

-- Banners/Carousels for homepage
CREATE TABLE IF NOT EXISTS banners (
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
);

-- Site settings
CREATE TABLE IF NOT EXISTS settings (
	key TEXT PRIMARY KEY,
	value TEXT NOT NULL,
	description TEXT,
	updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Insert default content types
INSERT INTO content_types (name, slug) VALUES 
	('Filme', 'movie'),
	('Série', 'series'),
	('Documentário', 'documentary'),
	('Curta-metragem', 'short');

-- Insert default settings
INSERT INTO settings (key, value, description) VALUES
	('site_name', 'AbottsPlay', 'Nome da plataforma'),
	('site_logo_url', '', 'URL do logo do site'),
	('site_description', 'Sua plataforma de streaming favorita', 'Descrição do site'),
	('hero_title', 'Bem-vindo ao AbottsPlay', 'Título do hero da homepage'),
	('hero_subtitle', 'Assista aos melhores conteúdos', 'Subtítulo do hero da homepage'),
	('hero_background_url', '', 'URL do background do hero');

-- Create indexes for better performance
CREATE INDEX idx_content_slug ON content(slug);
CREATE INDEX idx_content_type ON content(content_type_id);
CREATE INDEX idx_content_featured ON content(is_featured);
CREATE INDEX idx_content_published ON content(is_published);
CREATE INDEX idx_categories_slug ON categories(slug);
CREATE INDEX idx_banners_active ON banners(is_active);
CREATE INDEX idx_banners_order ON banners(display_order);
