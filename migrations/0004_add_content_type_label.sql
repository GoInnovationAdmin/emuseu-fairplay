-- Migration: Add content_type_label for dynamic content types
-- Created: 2025-11-20

-- Add new column for custom content type label
ALTER TABLE content ADD COLUMN content_type_label TEXT;

-- Update existing content with their type names
UPDATE content SET content_type_label = (
	SELECT name FROM content_types WHERE content_types.id = content.content_type_id
);
