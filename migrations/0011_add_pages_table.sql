-- Criar tabela de páginas customizadas
CREATE TABLE IF NOT EXISTS pages (
	id INTEGER PRIMARY KEY AUTOINCREMENT,
	title TEXT NOT NULL,
	slug TEXT NOT NULL UNIQUE,
	content TEXT, -- HTML content from WYSIWYG editor
	meta_description TEXT,
	is_published BOOLEAN DEFAULT 1,
	created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
	updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Criar índice para slug
CREATE INDEX idx_pages_slug ON pages(slug);

-- Criar índice para páginas publicadas
CREATE INDEX idx_pages_published ON pages(is_published);
