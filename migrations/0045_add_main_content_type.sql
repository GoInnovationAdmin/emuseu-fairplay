-- Add main_content_type column to content table
-- This column stores the type of content: 'video', 'image', 'page', 'file'
-- Default is 'video' for backward compatibility

ALTER TABLE content ADD COLUMN main_content_type TEXT DEFAULT 'video';
