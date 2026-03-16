-- Migration: Add Resend email configuration settings
-- Date: 2025-12-11
-- Description: Adds columns for configurable Resend API settings in site_settings

ALTER TABLE site_settings ADD COLUMN resend_api_key TEXT;
ALTER TABLE site_settings ADD COLUMN resend_from_email TEXT;
ALTER TABLE site_settings ADD COLUMN resend_from_name TEXT;
