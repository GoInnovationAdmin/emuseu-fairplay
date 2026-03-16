-- Adicionar campo display_order à tabela content
ALTER TABLE content ADD COLUMN display_order INTEGER DEFAULT 0;

-- Definir ordem inicial baseada no ID (mais antigos primeiro)
UPDATE content SET display_order = id;

-- Criar índice para melhorar performance de ordenação
CREATE INDEX idx_content_display_order ON content(display_order);
