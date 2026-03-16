-- Migration: Add footer title and description fields to site_settings table
-- Date: 2024-11-23

-- Add footer text fields
ALTER TABLE site_settings ADD COLUMN footer_title TEXT;
ALTER TABLE site_settings ADD COLUMN footer_description TEXT;
