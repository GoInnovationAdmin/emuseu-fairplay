-- Add allow_registration setting
-- This controls whether users can create their own accounts or only admins can add users

INSERT INTO settings (key, value, description) 
VALUES ('allow_registration', 'true', 'Permitir usuários criarem conta')
ON CONFLICT(key) DO UPDATE SET 
	value = 'true',
	description = 'Permitir usuários criarem conta',
	updated_at = CURRENT_TIMESTAMP;
