-- Add require_auth column to pages table
-- This allows showing pages only to authenticated users

ALTER TABLE pages ADD COLUMN require_auth INTEGER DEFAULT 0;

-- Update existing records to show for all users by default
UPDATE pages SET require_auth = 0 WHERE require_auth IS NULL;
