-- Add require_auth column to content table
-- This allows marking individual content as requiring authentication

ALTER TABLE content ADD COLUMN require_auth INTEGER DEFAULT 0;

-- Update existing content to not require auth by default
UPDATE content SET require_auth = 0 WHERE require_auth IS NULL;
