-- Adicionar colunas de cores de texto na tabela site_settings
ALTER TABLE site_settings ADD COLUMN header_text_color TEXT DEFAULT '#ffffff';
ALTER TABLE site_settings ADD COLUMN footer_text_color TEXT DEFAULT '#ffffff';
ALTER TABLE site_settings ADD COLUMN body_text_color TEXT DEFAULT '#ffffff';
