-- Migration: Add menu items configuration
-- Created: 2025-11-20

-- Create menu_items table
CREATE TABLE IF NOT EXISTS menu_items (
	id INTEGER PRIMARY KEY AUTOINCREMENT,
	label TEXT NOT NULL,
	type TEXT NOT NULL CHECK(type IN ('category', 'content_type', 'custom_url', 'page')),
	target_id INTEGER, -- category_id or content_type_id
	custom_url TEXT,
	display_order INTEGER DEFAULT 0,
	is_active INTEGER DEFAULT 1,
	created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
	updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Create index for active items
CREATE INDEX idx_menu_items_active ON menu_items(is_active, display_order);

-- Insert default menu items
INSERT INTO menu_items (label, type, display_order, is_active) VALUES
('Início', 'page', 0, 1),
('Filmes', 'content_type', 1, 1),
('Séries', 'content_type', 2, 1),
('Documentários', 'content_type', 3, 1);
