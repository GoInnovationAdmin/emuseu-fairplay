-- Migration: Add color settings for header, footer and hero
-- Created: 2024-11-25

ALTER TABLE site_settings ADD COLUMN header_bg_color TEXT DEFAULT NULL;
ALTER TABLE site_settings ADD COLUMN footer_bg_color TEXT DEFAULT NULL;
ALTER TABLE site_settings ADD COLUMN hero_bg_color TEXT DEFAULT NULL;
