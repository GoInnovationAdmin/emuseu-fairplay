import type { Category } from '../../types'
import { errorResponse, successResponse } from '../utils/cors'
import { requireAuth } from '../utils/auth'
import { CacheManager } from '../cache'

interface Env {
	DB: D1Database
	MEDIA_BUCKET: R2Bucket
	ADMIN_SECRET_KEY?: string
}

export async function handleCategoryRoutes(request: Request, env: Env): Promise<Response> {
	const url = new URL(request.url)
	const path = url.pathname
	const method = request.method

	// GET /api/categories - List all categories
	if (path === '/api/categories' && method === 'GET') {
		return getCategories(env)
	}

	// GET /api/categories/:slug - Get single category
	if (path.match(/^\/api\/categories\/[^/]+$/) && method === 'GET') {
		const slug = path.split('/').pop()!
		return getCategoryBySlug(slug, env)
	}

	// POST /api/categories - Create category (admin only)
	if (path === '/api/categories' && method === 'POST') {
		const authError = await requireAuth(request, env, 'content')
		if (authError) return authError
		return createCategory(request, env)
	}

	// PUT /api/categories/:id - Update category (admin only)
	if (path.match(/^\/api\/categories\/\d+$/) && method === 'PUT') {
		const authError = await requireAuth(request, env, 'content')
		if (authError) return authError
		const id = parseInt(path.split('/').pop()!)
		return updateCategory(id, request, env)
	}

	// DELETE /api/categories/:id - Delete category (admin only)
	if (path.match(/^\/api\/categories\/\d+$/) && method === 'DELETE') {
		const authError = await requireAuth(request, env, 'content')
		if (authError) return authError
		const id = parseInt(path.split('/').pop()!)
		return deleteCategory(id, env)
	}

	return errorResponse('Route not found', 404)
}

async function getCategories(env: Env): Promise<Response> {
	const cache = new CacheManager(env.MEDIA_BUCKET)

	const data = await cache.getOrFetch('categories', async () => {
		const { results } = await env.DB.prepare(`
			SELECT * FROM categories ORDER BY display_order, name
		`).all()

		return results
	})

	return successResponse(data)
}

async function getCategoryBySlug(slug: string, env: Env): Promise<Response> {
	const cache = new CacheManager(env.MEDIA_BUCKET)

	const data = await cache.getOrFetch('category_by_slug', async () => {
		const { results } = await env.DB.prepare(`
			SELECT * FROM categories WHERE slug = ?
		`).bind(slug).all()

		if (!results || results.length === 0) {
			return null
		}

		return results[0]
	}, { slug })

	if (!data) {
		return errorResponse('Category not found', 404)
	}

	return successResponse(data)
}

async function createCategory(request: Request, env: Env): Promise<Response> {
	const data = await request.json() as Partial<Category>

	const { results } = await env.DB.prepare(`
		INSERT INTO categories (name, slug, description, image_url, display_order)
		VALUES (?, ?, ?, ?, ?)
		RETURNING *
	`).bind(
		data.name,
		data.slug,
		data.description || null,
		data.image_url || null,
		data.display_order || 0,
	).all()

	if (!results || !results[0]) {
		return errorResponse('Failed to create category', 500)
	}

	// Invalidar cache
	const cache = new CacheManager(env.MEDIA_BUCKET)
	await cache.invalidateAll('categories')
	await cache.invalidateAll('category_by_slug')

	return successResponse(results[0], 'Category created successfully')
}

async function updateCategory(id: number, request: Request, env: Env): Promise<Response> {
	const data = await request.json() as Partial<Category>

	await env.DB.prepare(`
		UPDATE categories SET
			name = ?, slug = ?, description = ?, image_url = ?,
			display_order = ?, updated_at = CURRENT_TIMESTAMP
		WHERE id = ?
	`).bind(
		data.name,
		data.slug,
		data.description || null,
		data.image_url || null,
		data.display_order || 0,
		id,
	).run()

	// Invalidar cache
	const cache = new CacheManager(env.MEDIA_BUCKET)
	await cache.invalidateAll('categories')
	await cache.invalidateAll('category_by_slug')

	return successResponse(null, 'Category updated successfully')
}

async function deleteCategory(id: number, env: Env): Promise<Response> {
	await env.DB.prepare('DELETE FROM categories WHERE id = ?').bind(id).run()
	
	// Invalidar cache
	const cache = new CacheManager(env.MEDIA_BUCKET)
	await cache.invalidateAll('categories')
	await cache.invalidateAll('category_by_slug')
	
	return successResponse(null, 'Category deleted successfully')
}
