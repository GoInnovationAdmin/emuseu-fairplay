-- Adicionar campo auto_scroll na tabela menu_items
ALTER TABLE menu_items ADD COLUMN auto_scroll INTEGER DEFAULT 0;
