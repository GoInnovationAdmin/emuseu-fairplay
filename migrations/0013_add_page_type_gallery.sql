-- Migration: Add page_type and gallery_data to pages table
-- Date: 2024-11-21

-- Add page_type column (standard or gallery)
ALTER TABLE pages ADD COLUMN page_type TEXT DEFAULT 'standard';

-- Add gallery_data column (JSON string)
ALTER TABLE pages ADD COLUMN gallery_data TEXT;
