-- Add require_auth column to menu_items table
-- This allows showing menu items/carousels only to authenticated users

ALTER TABLE menu_items ADD COLUMN require_auth INTEGER DEFAULT 0;

-- Update existing records to show for all users by default
UPDATE menu_items SET require_auth = 0 WHERE require_auth IS NULL;
