-- Migration: Add Google OAuth settings
-- Date: 2024-12-10

-- Campos para configuração do Google OAuth no site_settings
ALTER TABLE site_settings ADD COLUMN google_oauth_enabled TEXT DEFAULT 'false';
ALTER TABLE site_settings ADD COLUMN google_client_id TEXT;
ALTER TABLE site_settings ADD COLUMN google_client_secret TEXT;
ALTER TABLE site_settings ADD COLUMN google_project_id TEXT;
ALTER TABLE site_settings ADD COLUMN google_redirect_uri TEXT;
ALTER TABLE site_settings ADD COLUMN google_js_origin TEXT;

-- Adicionar coluna google_id na tabela users para vincular contas Google
ALTER TABLE users ADD COLUMN google_id TEXT;
ALTER TABLE users ADD COLUMN avatar_url TEXT;
