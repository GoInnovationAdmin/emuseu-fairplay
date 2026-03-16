-- Migration: Add SEO fields to pages table
-- Date: 2024-11-23

-- Add SEO-related columns to pages
ALTER TABLE pages ADD COLUMN seo_title TEXT;
ALTER TABLE pages ADD COLUMN seo_keywords TEXT;
ALTER TABLE pages ADD COLUMN og_image_url TEXT;
