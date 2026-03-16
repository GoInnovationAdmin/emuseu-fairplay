import { errorResponse, successResponse } from '../utils/cors'
import { requireAuth } from '../utils/auth'
import { CacheManager } from '../cache'

interface Env {
	DB: D1Database
	MEDIA_BUCKET: R2Bucket
	ADMIN_SECRET_KEY?: string
}

export async function handleHeroRoutes(request: Request, env: Env): Promise<Response> {
	const url = new URL(request.url)
	const path = url.pathname
	const method = request.method

	// GET /api/hero - Get all active hero items
	if (path === '/api/hero' && method === 'GET') {
		return getHeroItems(env)
	}

	// POST /api/hero - Create hero item (admin only)
	if (path === '/api/hero' && method === 'POST') {
		const authError = await requireAuth(request, env, 'hero')
		if (authError) return authError
		return createHeroItem(request, env)
	}

	// PUT /api/hero/:id - Update hero item (admin only)
	if (path.match(/^\/api\/hero\/\d+$/) && method === 'PUT') {
		const authError = await requireAuth(request, env, 'hero')
		if (authError) return authError
		const id = parseInt(path.split('/').pop()!)
		return updateHeroItem(id, request, env)
	}

	// POST /api/hero/reorder - Reorder hero items (admin only)
	if (path === '/api/hero/reorder' && method === 'POST') {
		const authError = await requireAuth(request, env, 'hero')
		if (authError) return authError
		return reorderHeroItems(request, env)
	}

	// DELETE /api/hero/:id - Delete hero item (admin only)
	if (path.match(/^\/api\/hero\/\d+$/) && method === 'DELETE') {
		const authError = await requireAuth(request, env, 'hero')
		if (authError) return authError
		const id = parseInt(path.split('/').pop()!)
		return deleteHeroItem(id, env)
	}

	return errorResponse('Route not found', 404)
}

async function getHeroItems(env: Env): Promise<Response> {
	const cache = new CacheManager(env.MEDIA_BUCKET)

	const data = await cache.getOrFetch('hero_items', async () => {
		const { results } = await env.DB.prepare(`
			SELECT * FROM hero_items 
			WHERE is_active = 1 
			ORDER BY display_order ASC
		`).all()

		return results || []
	})

	return successResponse(data)
}

async function createHeroItem(request: Request, env: Env): Promise<Response> {
	const data = await request.json() as {
		title: string
		subtitle?: string
		description?: string
		media_type: 'image' | 'video'
		media_url: string
		thumbnail_url?: string
		link_type?: string
		link_id?: number
		link_url?: string
		button_text?: string
		display_order?: number
		duration?: number
		is_active?: boolean
		require_auth?: boolean
	}

	const { results } = await env.DB.prepare(`
		INSERT INTO hero_items (
			title, subtitle, description, media_type, media_url, thumbnail_url,
			link_type, link_id, link_url, button_text, display_order, duration, is_active, require_auth
		) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
		RETURNING *
	`).bind(
		data.title,
		data.subtitle || null,
		data.description || null,
		data.media_type,
		data.media_url,
		data.thumbnail_url || null,
		data.link_type || 'none',
		data.link_id || null,
		data.link_url || null,
		data.button_text || null,
		data.display_order || 0,
		data.duration || 5000,
		data.is_active ? 1 : 0,
		data.require_auth ? 1 : 0
	).all()

	if (!results || !results[0]) {
		return errorResponse('Failed to create hero item', 500)
	}

	// Invalidar cache
	const cache = new CacheManager(env.MEDIA_BUCKET)
	await cache.invalidateAll('hero_items')

	return successResponse(results[0], 'Hero item created successfully')
}

async function updateHeroItem(id: number, request: Request, env: Env): Promise<Response> {
	const data = await request.json() as Partial<{
		title: string
		subtitle: string
		description: string
		media_type: 'image' | 'video'
		media_url: string
		thumbnail_url: string
		link_type: string
		link_id: number
		link_url: string
		button_text: string
		display_order: number
		duration: number
		is_active: boolean
		require_auth: boolean
	}>

	await env.DB.prepare(`
		UPDATE hero_items SET
			title = ?, subtitle = ?, description = ?, media_type = ?,
			media_url = ?, thumbnail_url = ?, link_type = ?, link_id = ?,
			link_url = ?, button_text = ?, display_order = ?, duration = ?, is_active = ?, require_auth = ?,
			updated_at = CURRENT_TIMESTAMP
		WHERE id = ?
	`).bind(
		data.title,
		data.subtitle || null,
		data.description || null,
		data.media_type,
		data.media_url,
		data.thumbnail_url || null,
		data.link_type || 'none',
		data.link_id || null,
		data.link_url || null,
		data.button_text || null,
		data.display_order || 0,
		data.duration || 5000,
		data.is_active ? 1 : 0,
		data.require_auth ? 1 : 0,
		id,
	).run()

	// Invalidar cache
	const cache = new CacheManager(env.MEDIA_BUCKET)
	await cache.invalidateAll('hero_items')

	return successResponse(null, 'Hero item updated successfully')
}

async function reorderHeroItems(request: Request, env: Env): Promise<Response> {
	const data = await request.json() as { items: Array<{ id: number; display_order: number }> }

	// Atualizar a ordem de cada item
	for (const item of data.items) {
		await env.DB.prepare(`
			UPDATE hero_items SET display_order = ? WHERE id = ?
		`).bind(item.display_order, item.id).run()
	}

	// Invalidar cache
	const cache = new CacheManager(env.MEDIA_BUCKET)
	await cache.invalidateAll('hero_items')

	return successResponse(null, 'Hero items reordered successfully')
}

async function deleteHeroItem(id: number, env: Env): Promise<Response> {
	await env.DB.prepare('DELETE FROM hero_items WHERE id = ?').bind(id).run()
	
	// Invalidar cache
	const cache = new CacheManager(env.MEDIA_BUCKET)
	await cache.invalidateAll('hero_items')
	
	return successResponse(null, 'Hero item deleted successfully')
}
