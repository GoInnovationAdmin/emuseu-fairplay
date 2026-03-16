-- Add allow_registration column to site_settings table
-- This controls whether users can create their own accounts

ALTER TABLE site_settings ADD COLUMN allow_registration TEXT DEFAULT 'true';

-- Set default value for existing row
UPDATE site_settings SET allow_registration = 'true' WHERE id = 1;
