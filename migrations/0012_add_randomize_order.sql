-- Add randomize_order column to menu_items table
-- Allows randomizing content order when loading a menu item

ALTER TABLE menu_items ADD COLUMN randomize_order INTEGER DEFAULT 0;

-- Update existing records to use default (no randomization)
UPDATE menu_items SET randomize_order = 0 WHERE randomize_order IS NULL;
