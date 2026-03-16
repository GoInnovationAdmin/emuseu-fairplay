-- Add require_auth column to hero_items table
-- This allows showing hero items only to authenticated users

ALTER TABLE hero_items ADD COLUMN require_auth INTEGER DEFAULT 0;

-- Update existing records to show for all users by default
UPDATE hero_items SET require_auth = 0 WHERE require_auth IS NULL;
