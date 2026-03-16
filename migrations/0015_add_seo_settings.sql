-- Migration: Add SEO settings to site_settings table
-- Date: 2024-11-23

-- Add SEO-related columns
ALTER TABLE site_settings ADD COLUMN site_description TEXT;
ALTER TABLE site_settings ADD COLUMN site_keywords TEXT;
ALTER TABLE site_settings ADD COLUMN og_image_url TEXT;
ALTER TABLE site_settings ADD COLUMN twitter_handle TEXT;
ALTER TABLE site_settings ADD COLUMN organization_name TEXT;
ALTER TABLE site_settings ADD COLUMN organization_url TEXT;
ALTER TABLE site_settings ADD COLUMN organization_logo TEXT;
ALTER TABLE site_settings ADD COLUMN contact_email TEXT;
ALTER TABLE site_settings ADD COLUMN contact_phone TEXT;
ALTER TABLE site_settings ADD COLUMN social_facebook TEXT;
ALTER TABLE site_settings ADD COLUMN social_instagram TEXT;
ALTER TABLE site_settings ADD COLUMN social_linkedin TEXT;
ALTER TABLE site_settings ADD COLUMN social_youtube TEXT;
