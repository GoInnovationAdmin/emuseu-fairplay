-- Corrigir ordem das colunas que foi trocada na migração
-- content_type_label está com thumbnail_url e vice-versa

-- Criar coluna temporária
ALTER TABLE content ADD COLUMN temp_thumbnail TEXT;

-- Copiar content_type_label (que tem thumbnail) para temp
UPDATE content SET temp_thumbnail = content_type_label;

-- Limpar content_type_label e definir como 'Podcasts'
UPDATE content SET content_type_label = 'Podcasts';

-- Copiar temp para thumbnail_url
UPDATE content SET thumbnail_url = temp_thumbnail;

-- Remover coluna temp (SQLite não suporta DROP COLUMN facilmente, então deixamos)
-- A coluna temp_thumbnail ficará lá mas não será usada
