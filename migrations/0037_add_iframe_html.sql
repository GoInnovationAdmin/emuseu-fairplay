-- Migration: Add iframe_html column to pages table
-- Date: 2024-12-11
-- Description: Allows pages of type iframe to use HTML code instead of URL

-- Add iframe_html column for storing HTML code
ALTER TABLE pages ADD COLUMN iframe_html TEXT;
