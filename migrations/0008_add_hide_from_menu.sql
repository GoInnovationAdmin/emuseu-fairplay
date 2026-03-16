-- Add hide_from_menu column to menu_items table
-- This allows creating content type carousels that don't appear in the menu

ALTER TABLE menu_items ADD COLUMN hide_from_menu BOOLEAN DEFAULT 0;

-- Update existing records to show in menu by default
UPDATE menu_items SET hide_from_menu = 0 WHERE hide_from_menu IS NULL;
