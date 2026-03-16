-- Migration: Add iframe_scroll column to pages table
-- Date: 2024-12-11
-- Description: Allows iframe pages to have scrollable content

-- Add iframe_scroll column (0 = no scroll, 1 = allow scroll)
ALTER TABLE pages ADD COLUMN iframe_scroll INTEGER DEFAULT 0;
