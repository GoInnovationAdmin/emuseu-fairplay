-- Add button_text column to hero_items table
-- This allows customizing the button text for each hero item

ALTER TABLE hero_items ADD COLUMN button_text TEXT DEFAULT NULL;

-- Default value will be NULL, which means "Saiba Mais" will be used as default
