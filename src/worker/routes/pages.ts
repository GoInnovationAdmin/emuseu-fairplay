import { errorResponse, successResponse } from '../utils/cors'
import { requireAuth } from '../utils/auth'
import { CacheManager } from '../cache'

interface Env {
	DB: D1Database
	MEDIA_BUCKET: R2Bucket
	ADMIN_SECRET_KEY?: string
}

interface Page {
	id: number
	title: string
	slug: string
	content: string
	meta_description?: string
	is_published: boolean
	require_auth?: boolean
	created_at: string
	updated_at: string
}

export async function handlePageRoutes(request: Request, env: Env): Promise<Response> {
	const url = new URL(request.url)
	const path = url.pathname
	const method = request.method

	// GET /api/pages - List pages
	if (path === '/api/pages' && method === 'GET') {
		return getPages(url, env)
	}

	// GET /api/pages/:slug - Get single page by slug
	if (path.match(/^\/api\/pages\/[^/]+$/) && method === 'GET') {
		const slug = path.split('/').pop()!
		return getPageBySlug(slug, env)
	}

	// POST /api/pages - Create page (admin only)
	if (path === '/api/pages' && method === 'POST') {
		const authError = await requireAuth(request, env, 'pages')
		if (authError) return authError
		return createPage(request, env)
	}

	// PUT /api/pages/:id - Update page (admin only)
	if (path.match(/^\/api\/pages\/\d+$/) && method === 'PUT') {
		const authError = await requireAuth(request, env, 'pages')
		if (authError) return authError
		const id = parseInt(path.split('/').pop()!)
		return updatePage(id, request, env)
	}

	// DELETE /api/pages/:id - Delete page (admin only)
	if (path.match(/^\/api\/pages\/\d+$/) && method === 'DELETE') {
		const authError = await requireAuth(request, env, 'pages')
		if (authError) return authError
		const id = parseInt(path.split('/').pop()!)
		return deletePage(id, env)
	}

	return errorResponse('Route not found', 404)
}

async function getPages(url: URL, env: Env): Promise<Response> {
	const cache = new CacheManager(env.MEDIA_BUCKET)
	const includeUnpublished = url.searchParams.get('all') === 'true'

	const data = await cache.getOrFetch('pages', async () => {
		let query = 'SELECT * FROM pages'
		if (!includeUnpublished) {
			query += ' WHERE is_published = 1'
		}
		query += ' ORDER BY created_at DESC'

		const { results } = await env.DB.prepare(query).all()
		return results
	}, { all: includeUnpublished.toString() })

	return successResponse(data)
}

async function getPageBySlug(slug: string, env: Env): Promise<Response> {
	const cache = new CacheManager(env.MEDIA_BUCKET)

	const page = await cache.getOrFetch('page_by_slug', async () => {
		const { results } = await env.DB.prepare(
			'SELECT * FROM pages WHERE slug = ? AND is_published = 1'
		).bind(slug).all()

		return results && results.length > 0 ? results[0] : null
	}, { slug })

	if (!page) {
		return errorResponse('Page not found', 404)
	}

	return successResponse(page)
}

async function createPage(request: Request, env: Env): Promise<Response> {
	try {
		const data = await request.json() as Partial<Page>

		// Validar campos obrigatórios
		if (!data.title) {
			return errorResponse('Title is required', 400)
		}

		// Gerar slug se não fornecido
		if (!data.slug) {
			data.slug = data.title
				.toLowerCase()
				.normalize('NFD')
				.replace(/[\u0300-\u036f]/g, '')
				.replace(/[^a-z0-9]+/g, '-')
				.replace(/(^-|-$)/g, '')
		}

		// Verificar se slug já existe
		const { results: existingPage } = await env.DB.prepare(
			'SELECT id FROM pages WHERE slug = ?'
		).bind(data.slug).all()

		if (existingPage && existingPage.length > 0) {
			data.slug = `${data.slug}-${Date.now()}`
		}

		const { results } = await env.DB.prepare(`
			INSERT INTO pages (title, slug, content, meta_description, is_published, page_type, gallery_data, gallery_groups, iframe_url, iframe_html, iframe_scroll, require_auth)
			VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
			RETURNING *
		`).bind(
			data.title,
			data.slug,
			data.content || '',
			data.meta_description || null,
			data.is_published ? 1 : 0,
			(data as any).page_type || 'standard',
			(data as any).gallery_data || null,
			(data as any).gallery_groups || null,
			(data as any).iframe_url || null,
			(data as any).iframe_html || null,
			(data as any).iframe_scroll ? 1 : 0,
			data.require_auth ? 1 : 0
		).all()

		if (!results || !results[0]) {
			return errorResponse('Failed to create page', 500)
		}

		// Invalidar cache
		const cache = new CacheManager(env.MEDIA_BUCKET)
		await cache.invalidateAll('pages')
		await cache.invalidateAll('page_by_slug')

		return successResponse(results[0], 'Page created successfully')
	} catch (error) {
		console.error('Error creating page:', error)
		return errorResponse(error instanceof Error ? error.message : 'Failed to create page', 500)
	}
}

async function updatePage(id: number, request: Request, env: Env): Promise<Response> {
	try {
		const data = await request.json() as Partial<Page>

		await env.DB.prepare(`
			UPDATE pages SET
				title = ?,
				slug = ?,
				content = ?,
				meta_description = ?,
				is_published = ?,
				page_type = ?,
				gallery_data = ?,
				gallery_groups = ?,
				iframe_url = ?,
				iframe_html = ?,
				iframe_scroll = ?,
				require_auth = ?,
				updated_at = CURRENT_TIMESTAMP
			WHERE id = ?
		`).bind(
			data.title,
			data.slug,
			data.content || '',
			data.meta_description || null,
			data.is_published ? 1 : 0,
			(data as any).page_type || 'standard',
			(data as any).gallery_data || null,
			(data as any).gallery_groups || null,
			(data as any).iframe_url || null,
			(data as any).iframe_html || null,
			(data as any).iframe_scroll ? 1 : 0,
			data.require_auth ? 1 : 0,
			id
		).run()

		// Invalidar cache
		const cache = new CacheManager(env.MEDIA_BUCKET)
		await cache.invalidateAll('pages')
		await cache.invalidateAll('page_by_slug')

		return successResponse(null, 'Page updated successfully')
	} catch (error) {
		console.error('Error updating page:', error)
		return errorResponse(error instanceof Error ? error.message : 'Failed to update page', 500)
	}
}

async function deletePage(id: number, env: Env): Promise<Response> {
	try {
		await env.DB.prepare('DELETE FROM pages WHERE id = ?').bind(id).run()

		// Invalidar cache
		const cache = new CacheManager(env.MEDIA_BUCKET)
		await cache.invalidateAll('pages')
		await cache.invalidateAll('page_by_slug')

		return successResponse(null, 'Page deleted successfully')
	} catch (error) {
		console.error('Error deleting page:', error)
		return errorResponse(error instanceof Error ? error.message : 'Failed to delete page', 500)
	}
}
