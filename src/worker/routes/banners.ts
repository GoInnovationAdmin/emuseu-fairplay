import type { Banner } from '../../types'
import { errorResponse, successResponse } from '../utils/cors'
import { requireAuth } from '../utils/auth'
import { CacheManager } from '../cache'

interface Env {
	DB: D1Database
	MEDIA_BUCKET: R2Bucket
	ADMIN_SECRET_KEY?: string
}

export async function handleBannerRoutes(request: Request, env: Env): Promise<Response> {
	const url = new URL(request.url)
	const path = url.pathname
	const method = request.method

	// GET /api/banners - List active banners
	if (path === '/api/banners' && method === 'GET') {
		return getBanners(url, env)
	}

	// POST /api/banners - Create banner (admin only)
	if (path === '/api/banners' && method === 'POST') {
		const authError = await requireAuth(request, env, 'banners')
		if (authError) return authError
		return createBanner(request, env)
	}

	// PUT /api/banners/:id - Update banner (admin only)
	if (path.match(/^\/api\/banners\/\d+$/) && method === 'PUT') {
		const authError = await requireAuth(request, env, 'banners')
		if (authError) return authError
		const id = parseInt(path.split('/').pop()!)
		return updateBanner(id, request, env)
	}

	// DELETE /api/banners/:id - Delete banner (admin only)
	if (path.match(/^\/api\/banners\/\d+$/) && method === 'DELETE') {
		const authError = await requireAuth(request, env, 'banners')
		if (authError) return authError
		const id = parseInt(path.split('/').pop()!)
		return deleteBanner(id, env)
	}

	return errorResponse('Route not found', 404)
}

async function getBanners(url: URL, env: Env): Promise<Response> {
	const cache = new CacheManager(env.MEDIA_BUCKET)
	const includeInactive = url.searchParams.get('all') === 'true'
	
	const data = await cache.getOrFetch('banners', async () => {
		let query = 'SELECT * FROM banners'
		if (!includeInactive) {
			query += ' WHERE is_active = 1'
		}
		query += ' ORDER BY display_order'

		const { results } = await env.DB.prepare(query).all()
		return results
	}, { all: includeInactive.toString() })
	
	return successResponse(data)
}

async function createBanner(request: Request, env: Env): Promise<Response> {
	const data = await request.json() as Partial<Banner>

	const { results } = await env.DB.prepare(`
		INSERT INTO banners (
			title, subtitle, image_url, image_mobile_url, link_type, link_id, link_url,
			display_order, is_active, banner_title, banner_description, position_after_rail
		) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
		RETURNING *
	`).bind(
		data.title,
		data.subtitle || null,
		data.image_url,
		(data as any).image_mobile_url || data.image_url,
		data.link_type || 'none',
		data.link_id || null,
		data.link_url || null,
		data.display_order || 0,
		data.is_active ? 1 : 0,
		(data as any).banner_title || null,
		(data as any).banner_description || null,
		(data as any).position_after_rail || null,
	).all()

	if (!results || !results[0]) {
		return errorResponse('Failed to create banner', 500)
	}

	// Invalidar cache
	const cache = new CacheManager(env.MEDIA_BUCKET)
	await cache.invalidateAll('banners')
	await cache.invalidateAll('content_all_types') // Invalidar cache da home page

	return successResponse(results[0], 'Banner created successfully')
}

async function updateBanner(id: number, request: Request, env: Env): Promise<Response> {
	const data = await request.json() as Partial<Banner>

	await env.DB.prepare(`
		UPDATE banners SET
			title = ?, subtitle = ?, image_url = ?, image_mobile_url = ?, link_type = ?,
			link_id = ?, link_url = ?, display_order = ?, is_active = ?,
			banner_title = ?, banner_description = ?, position_after_rail = ?,
			updated_at = CURRENT_TIMESTAMP
		WHERE id = ?
	`).bind(
		data.title,
		data.subtitle || null,
		data.image_url,
		(data as any).image_mobile_url || data.image_url,
		data.link_type || 'none',
		data.link_id || null,
		data.link_url || null,
		data.display_order || 0,
		data.is_active ? 1 : 0,
		(data as any).banner_title || null,
		(data as any).banner_description || null,
		(data as any).position_after_rail || null,
		id,
	).run()

	// Invalidar cache
	const cache = new CacheManager(env.MEDIA_BUCKET)
	await cache.invalidateAll('banners')
	await cache.invalidateAll('content_all_types') // Invalidar cache da home page

	return successResponse(null, 'Banner updated successfully')
}

async function deleteBanner(id: number, env: Env): Promise<Response> {
	await env.DB.prepare('DELETE FROM banners WHERE id = ?').bind(id).run()
	
	// Invalidar cache
	const cache = new CacheManager(env.MEDIA_BUCKET)
	await cache.invalidateAll('banners')
	await cache.invalidateAll('content_all_types') // Invalidar cache da home page
	
	return successResponse(null, 'Banner deleted successfully')
}
