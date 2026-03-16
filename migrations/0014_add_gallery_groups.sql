-- Migration: Add gallery_groups to pages table
-- Date: 2024-11-23

-- Add gallery_groups column (JSON array of group names)
ALTER TABLE pages ADD COLUMN gallery_groups TEXT;
