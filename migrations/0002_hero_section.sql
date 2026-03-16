-- Migration: Add hero section support
-- Created: 2025-11-20

-- Create hero_items table for hero section media
CREATE TABLE IF NOT EXISTS hero_items (
	id INTEGER PRIMARY KEY AUTOINCREMENT,
	title TEXT NOT NULL,
	subtitle TEXT,
	description TEXT,
	media_type TEXT NOT NULL CHECK(media_type IN ('image', 'video')),
	media_url TEXT NOT NULL,
	thumbnail_url TEXT, -- For video preview
	link_type TEXT DEFAULT 'none' CHECK(link_type IN ('none', 'content', 'category', 'url')),
	link_id INTEGER,
	link_url TEXT,
	display_order INTEGER DEFAULT 0,
	duration INTEGER DEFAULT 5000, -- Duration in ms for images (videos play full length)
	is_active INTEGER DEFAULT 1,
	created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
	updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Create index for active items
CREATE INDEX idx_hero_items_active ON hero_items(is_active, display_order);

-- Insert sample hero item
INSERT INTO hero_items (title, subtitle, description, media_type, media_url, display_order, is_active) 
VALUES (
	'Bem-vindo ao AbottsPlay',
	'Sua plataforma de streaming',
	'Assista aos melhores filmes, séries e documentários',
	'image',
	'https://images.unsplash.com/photo-1536440136628-849c177e76a1?w=1920&h=1080&fit=crop',
	0,
	1
);
