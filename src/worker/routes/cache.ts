import { errorResponse, successResponse } from '../utils/cors'
import { requireAuth } from '../utils/auth'
import { CacheManager } from '../cache'

interface Env {
	DB: D1Database
	MEDIA_BUCKET: R2Bucket
	ADMIN_SECRET_KEY?: string
}

export async function handleCacheRoutes(request: Request, env: Env): Promise<Response> {
	const url = new URL(request.url)
	const path = url.pathname
	const method = request.method

	// POST /api/cache/clear - Clear all cache (admin only)
	if (path === '/api/cache/clear' && method === 'POST') {
		const authError = await requireAuth(request, env, 'settings')
		if (authError) return authError
		return clearAllCache(env)
	}

	return errorResponse('Route not found', 404)
}

async function clearAllCache(env: Env): Promise<Response> {
	const cache = new CacheManager(env.MEDIA_BUCKET)
	
	// Invalidar todos os caches principais
	const cacheKeys = [
		'content_list',
		'content_by_slug',
		'content_by_id',
		'content_all_types',
		'content_search',
		'menu_items',
		'menu_items_all',
		'categories',
		'category_by_slug',
		'banners',
		'hero_items',
		'site_settings',
	]

	for (const key of cacheKeys) {
		await cache.invalidateAll(key)
	}

	return successResponse(null, 'All cache cleared successfully')
}
