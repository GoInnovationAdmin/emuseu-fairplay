-- Migration: Add title and description fields to banners table
-- Date: 2024-11-23

-- Add text fields for banners
ALTER TABLE banners ADD COLUMN banner_title TEXT;
ALTER TABLE banners ADD COLUMN banner_description TEXT;
