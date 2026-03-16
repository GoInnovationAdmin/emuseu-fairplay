-- Criar tabela de arquivos
-- Similar à tabela de páginas, mas para upload de arquivos que geram URLs
CREATE TABLE IF NOT EXISTS files (
	id INTEGER PRIMARY KEY AUTOINCREMENT,
	title TEXT NOT NULL,
	slug TEXT NOT NULL UNIQUE,
	description TEXT,
	file_url TEXT NOT NULL,
	file_name TEXT NOT NULL,
	file_type TEXT,
	file_size INTEGER,
	is_published BOOLEAN DEFAULT 1,
	created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
	updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Criar índice para slug
CREATE INDEX IF NOT EXISTS idx_files_slug ON files(slug);

-- Criar índice para arquivos publicados
CREATE INDEX IF NOT EXISTS idx_files_published ON files(is_published);
