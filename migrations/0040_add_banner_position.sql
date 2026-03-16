-- Migration: Add position_after_rail column to banners table
-- Date: 2024-12-11
-- Description: Allows banners to be positioned after specific rails/menu items

-- Add position_after_rail column (stores menu_item id, NULL = show at top with all banners)
ALTER TABLE banners ADD COLUMN position_after_rail INTEGER;
