-- Migration: Add company, last_login_at and access_expires_at to users table
-- Date: 2026-02-04
-- Description: Adds company field (optional), last login tracking, and access expiration date

ALTER TABLE users ADD COLUMN company TEXT;
ALTER TABLE users ADD COLUMN last_login_at DATETIME;
ALTER TABLE users ADD COLUMN access_expires_at DATE;
