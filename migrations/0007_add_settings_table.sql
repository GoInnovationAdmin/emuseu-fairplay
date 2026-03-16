-- Criar tabela de configurações do site
CREATE TABLE IF NOT EXISTS site_settings (
    id INTEGER PRIMARY KEY CHECK (id = 1), -- Apenas 1 registro
    site_name TEXT DEFAULT 'AbottsPlay',
    logo_url TEXT,
    favicon_url TEXT,
    primary_color TEXT DEFAULT '#e50914',
    secondary_color TEXT DEFAULT '#564d4d',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Inserir configuração padrão
INSERT OR IGNORE INTO site_settings (id, site_name) VALUES (1, 'AbottsPlay');
