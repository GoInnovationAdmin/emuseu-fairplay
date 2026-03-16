import { errorResponse, successResponse } from '../utils/cors'
import { requireAuth } from '../utils/auth'
import { CacheManager } from '../cache'

interface Env {
	DB: D1Database
	MEDIA_BUCKET: R2Bucket
	ADMIN_SECRET_KEY?: string
}

export async function handleSettingsRoutes(request: Request, env: Env): Promise<Response> {
	const url = new URL(request.url)
	const path = url.pathname
	const method = request.method
	const origin = request.headers.get('Origin')

	// GET /api/settings - Get all settings
	if (path === '/api/settings' && method === 'GET') {
		return getSettings(env, origin)
	}

	// PUT /api/settings - Update settings (admin only)
	if (path === '/api/settings' && method === 'PUT') {
		const authError = await requireAuth(request, env, 'settings')
		if (authError) return authError
		return updateSettings(request, env, origin)
	}

	return errorResponse('Route not found', 404, origin)
}

async function getSettings(env: Env, origin: string | null): Promise<Response> {
	const cache = new CacheManager(env.MEDIA_BUCKET)

	const data = await cache.getOrFetch('site_settings', async () => {
		const { results } = await env.DB.prepare('SELECT * FROM site_settings WHERE id = 1').all()
		return results && results[0] ? results[0] : {}
	})
	
	return successResponse(data, undefined, origin)
}

async function updateSettings(request: Request, env: Env, origin: string | null): Promise<Response> {
	try {
		console.log('updateSettings: Starting...')
		const data = await request.json() as Record<string, string | undefined>
		console.log('updateSettings: Data received:', JSON.stringify(Object.keys(data)))

	// Lista de campos permitidos
	const allowedFields = [
		'site_name', 'logo_url', 'favicon_url', 'primary_color', 'secondary_color',
		'header_bg_color', 'footer_bg_color', 'hero_bg_color', 'site_description',
		'site_keywords', 'og_image_url', 'twitter_handle', 'organization_name',
		'organization_url', 'organization_logo', 'contact_email', 'contact_phone',
		'social_facebook', 'social_instagram', 'social_linkedin', 'social_youtube',
		'footer_title', 'footer_description', 'google_analytics_id', 'allow_registration',
		'conveythis_enabled', 'conveythis_api_key', 'allow_direct_upload',
		'gotranslator_enabled', 'gotranslator_api_key',
		'header_text_color', 'footer_text_color', 'body_text_color',
		// Google OAuth settings
		'google_oauth_enabled', 'google_client_id', 'google_client_secret',
		'google_project_id', 'google_redirect_uri', 'google_js_origin',
		// Resend Email settings
		'resend_api_key', 'resend_from_email', 'resend_from_name'
	]

	// Construir UPDATE dinâmico apenas com campos enviados
	const updates: string[] = []
	const values: (string | null)[] = []

	for (const field of allowedFields) {
		if (field in data) {
			updates.push(`${field} = ?`)
			values.push(data[field] ?? null)
		}
	}

	if (updates.length === 0) {
		return errorResponse('No fields to update', 400, origin)
	}

	// Adicionar updated_at
	updates.push('updated_at = CURRENT_TIMESTAMP')

	const sql = `UPDATE site_settings SET ${updates.join(', ')} WHERE id = 1`
	console.log('updateSettings: SQL:', sql)
	console.log('updateSettings: Values count:', values.length)
	await env.DB.prepare(sql).bind(...values).run()
	console.log('updateSettings: DB update complete')

	// Invalidar cache
	const cache = new CacheManager(env.MEDIA_BUCKET)
	await cache.invalidateAll('site_settings')

	return successResponse(null, 'Settings updated successfully', origin)
	} catch (error) {
		console.error('Error updating settings:', error)
		return errorResponse(
			error instanceof Error ? error.message : 'Internal server error',
			500,
			origin
		)
	}
}
