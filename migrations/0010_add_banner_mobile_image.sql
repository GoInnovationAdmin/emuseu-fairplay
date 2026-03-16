-- Add mobile image field to banners table
-- This allows different images for desktop and mobile views

ALTER TABLE banners ADD COLUMN image_mobile_url TEXT;

-- Update existing banners to use the same image for mobile (optional)
UPDATE banners SET image_mobile_url = image_url WHERE image_mobile_url IS NULL;
