-- Migration: Add Google Analytics tracking ID to site_settings
-- Date: 2024-11-23

-- Add Google Analytics field
ALTER TABLE site_settings ADD COLUMN google_analytics_id TEXT;
