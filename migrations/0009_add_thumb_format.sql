-- Add thumb_format column to menu_items table
-- Allows selecting thumbnail aspect ratio: 16:9 (landscape) or 9:16 (portrait)

ALTER TABLE menu_items ADD COLUMN thumb_format TEXT DEFAULT '16:9';

-- Update existing records to use default 16:9 format
UPDATE menu_items SET thumb_format = '16:9' WHERE thumb_format IS NULL;
