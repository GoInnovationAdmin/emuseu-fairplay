-- Migration: Add country and tags fields to content table
-- These fields are optional and will be used for future search functionality

ALTER TABLE content ADD COLUMN country TEXT;
ALTER TABLE content ADD COLUMN tags TEXT;
-- Tags will be stored as JSON array string, e.g. '["tag1", "tag2", "tag3"]'
