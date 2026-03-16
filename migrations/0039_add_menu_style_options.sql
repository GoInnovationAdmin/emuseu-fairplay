-- Migration: Add bold and text_color columns to menu_items table
-- Date: 2024-12-11
-- Description: Allows menu items to have bold text and custom text color

-- Add bold column (0 = normal, 1 = bold)
ALTER TABLE menu_items ADD COLUMN bold INTEGER DEFAULT 0;

-- Add text_color column for custom text color (hex format)
ALTER TABLE menu_items ADD COLUMN text_color TEXT;
