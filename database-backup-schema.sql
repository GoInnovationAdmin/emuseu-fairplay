-- ============================================================================
-- BACKUP DO SCHEMA - AbottsPlay Database
-- ============================================================================
-- Database: abottsplay-db
-- Database ID: 83073d07-82ec-4572-974f-977519f46da0
-- Data do Backup: 2025-11-24 14:56:03
-- Account ID: 9968332d64c09b683aa94f2361af9019
-- ============================================================================

-- NOTA: Este arquivo documenta a estrutura do banco de dados.
-- Para backup completo dos dados, veja: backups/db-backup-YYYYMMDD_HHMMSS/

-- ============================================================================
-- TABELAS EXISTENTES NO BANCO
-- ============================================================================

-- 1. _cf_KV (Cloudflare internal)
-- 2. banners - Banners promocionais do hero
-- 3. categories - Categorias de conteúdo
-- 4. content - Conteúdos (vídeos, podcasts, etc)
-- 5. content_categories - Relação N:N entre content e categories
-- 6. content_types - Tipos de conteúdo (Filme, Série, etc)
-- 7. d1_migrations - Controle de migrations aplicadas
-- 8. episodes - Episódios de séries
-- 9. hero_items - Items do carrossel hero
-- 10. menu_items - Items do menu de navegação
-- 11. pages - Páginas customizadas (text, gallery, team, iframe)
-- 12. seasons - Temporadas de séries
-- 13. settings - Configurações gerais (key-value)
-- 14. site_settings - Configurações do site
-- 15. sqlite_sequence - SQLite internal

-- ============================================================================
-- ESTRUTURA DAS TABELAS PRINCIPAIS
-- ============================================================================

-- ----------------------------------------------------------------------------
-- content - Tabela principal de conteúdos
-- ----------------------------------------------------------------------------
-- Campos principais:
-- - id, title, slug, description, long_description
-- - content_type_id, content_type_label (custom label para trilhos)
-- - thumbnail_url, banner_url, video_url, trailer_url
-- - duration, release_year, rating
-- - is_featured, is_published, view_count
-- - display_order (para ordenação customizada)
-- - created_at, updated_at

-- ----------------------------------------------------------------------------
-- categories - Categorias de conteúdo
-- ----------------------------------------------------------------------------
-- Campos: id, name, slug, description, image_url, display_order

-- ----------------------------------------------------------------------------
-- banners - Banners promocionais
-- ----------------------------------------------------------------------------
-- Campos: id, title, subtitle, image_url, mobile_image_url
--         link_type, link_id, link_url, display_order, is_active
--         title_text, subtitle_text, button_text, button_link

-- ----------------------------------------------------------------------------
-- hero_items - Items do carrossel hero
-- ----------------------------------------------------------------------------
-- Campos: id, title, subtitle, description, image_url, video_url
--         cta_text, cta_link, display_order, is_active

-- ----------------------------------------------------------------------------
-- menu_items - Menu de navegação e trilhos
-- ----------------------------------------------------------------------------
-- Campos: id, label, url, icon, display_order, is_active
--         type (content_type, category, custom)
--         content_type_id, category_id
--         thumb_format (16:9, 9:16, mini-16:9)
--         randomize_order (boolean)
--         auto_scroll (boolean)
--         hide_from_menu (boolean)

-- ----------------------------------------------------------------------------
-- pages - Páginas customizadas
-- ----------------------------------------------------------------------------
-- Campos: id, title, slug, content, is_published, display_order
--         page_type (text, gallery, team, iframe)
--         gallery_data, iframe_url, gallery_groups
--         seo_title, seo_keywords, og_image_url

-- ----------------------------------------------------------------------------
-- site_settings - Configurações do site
-- ----------------------------------------------------------------------------
-- Campos: id, site_name, site_description, logo_url, favicon_url
--         primary_color, secondary_color, default_og_image
--         google_analytics_id, footer_text, footer_links

-- ----------------------------------------------------------------------------
-- settings - Configurações gerais (key-value)
-- ----------------------------------------------------------------------------
-- Campos: key, value, description, updated_at

-- ============================================================================
-- MIGRATIONS APLICADAS (20 arquivos)
-- ============================================================================
-- 0001_initial_schema.sql
-- 0002_hero_section.sql
-- 0003_menu_items.sql
-- 0004_add_content_type_label.sql
-- 0005_add_display_order.sql
-- 0006_remove_content_type_fk.sql
-- 0007_add_settings_table.sql
-- 0008_add_auto_scroll_menu.sql
-- 0008_add_hide_from_menu.sql
-- 0009_add_thumb_format.sql
-- 0010_add_banner_mobile_image.sql
-- 0011_add_pages_table.sql
-- 0012_add_randomize_order.sql
-- 0013_add_page_type_gallery.sql
-- 0014_add_gallery_groups.sql
-- 0015_add_seo_settings.sql
-- 0016_add_seo_to_content.sql
-- 0017_add_seo_to_pages.sql
-- 0018_add_banner_text_fields.sql
-- 0019_add_footer_text_fields.sql
-- 0020_add_google_analytics.sql

-- ============================================================================
-- COMANDOS PARA BACKUP COMPLETO
-- ============================================================================

-- Exportar todas as tabelas:
-- wrangler d1 execute abottsplay-db --remote --command "SELECT * FROM [tabela]" --json > [tabela].json

-- Tabelas para exportar:
-- - content
-- - content_types
-- - categories
-- - content_categories
-- - seasons
-- - episodes
-- - banners
-- - hero_items
-- - menu_items
-- - site_settings
-- - settings
-- - pages

-- ============================================================================
-- ÚLTIMO BACKUP COMPLETO
-- ============================================================================
-- Localização: backups/db-backup-20251124_145416/
-- Tamanho: 1.5M
-- Arquivos: 15 arquivos JSON + README.md

-- ============================================================================
