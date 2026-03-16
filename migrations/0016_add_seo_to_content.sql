-- Migration: Add SEO fields to content table
-- Date: 2024-11-23

-- Add SEO-related columns to content
ALTER TABLE content ADD COLUMN seo_title TEXT;
ALTER TABLE content ADD COLUMN seo_description TEXT;
ALTER TABLE content ADD COLUMN seo_keywords TEXT;
ALTER TABLE content ADD COLUMN og_image_url TEXT;
