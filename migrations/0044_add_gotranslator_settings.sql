-- Add Go Translator settings columns to site_settings
ALTER TABLE site_settings ADD COLUMN gotranslator_enabled TEXT DEFAULT 'false';
ALTER TABLE site_settings ADD COLUMN gotranslator_api_key TEXT;
