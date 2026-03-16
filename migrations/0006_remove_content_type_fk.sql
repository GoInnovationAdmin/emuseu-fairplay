-- Remover constraint de foreign key para content_type_id
-- Isso permite usar content_type_label dinâmico sem precisar de entrada em content_types

-- SQLite não suporta DROP CONSTRAINT diretamente, então vamos:
-- 1. Criar nova tabela sem a constraint
-- 2. Copiar dados
-- 3. Dropar tabela antiga
-- 4. Renomear nova tabela

-- Criar tabela temporária sem FK
CREATE TABLE content_new (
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
);

-- Copiar todos os dados
INSERT INTO content_new SELECT * FROM content;

-- Dropar tabela antiga
DROP TABLE content;

-- Renomear nova tabela
ALTER TABLE content_new RENAME TO content;

-- Recriar índices
CREATE INDEX idx_content_slug ON content(slug);
CREATE INDEX idx_content_published ON content(is_published);
CREATE INDEX idx_content_featured ON content(is_featured);
CREATE INDEX idx_content_display_order ON content(display_order);
