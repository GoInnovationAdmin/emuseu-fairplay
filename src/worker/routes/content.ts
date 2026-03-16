import type { Content } from '../../types'
import { jsonResponse, errorResponse, successResponse } from '../utils/cors'
import { requireAuth } from '../utils/auth'
import { CacheManager } from '../cache'

interface Env {
	DB: D1Database
	MEDIA_BUCKET: R2Bucket
	ADMIN_SECRET_KEY?: string
}

// Função para normalizar texto removendo acentos (para comparação de slugs)
function normalizeSlug(text: string): string {
	return text
		.toLowerCase()
		.normalize('NFD')
		.replace(/[\u0300-\u036f]/g, '') // Remove acentos
		.replace(/\s+/g, '-') // Espaços para hífens
		.replace(/[^a-z0-9-]/g, '') // Remove caracteres especiais
}

export async function handleContentRoutes(request: Request, env: Env): Promise<Response> {
	const url = new URL(request.url)
	const path = url.pathname
	const method = request.method

	// GET /api/content - List all content (with filters)
	if (path === '/api/content' && method === 'GET') {
		return getContentList(request, url, env)
	}

	// GET /api/content/all-types - Get all content grouped by type (for initial load optimization)
	if (path === '/api/content/all-types' && method === 'GET') {
		return getAllContentByTypes(env)
	}

	// GET /api/content/search - Search content by country, tags, or query
	if (path === '/api/content/search' && method === 'GET') {
		return searchContent(url, env)
	}

	// GET /api/content/countries - Get list of countries that have content (for FairPlay globe)
	if (path === '/api/content/countries' && method === 'GET') {
		return getCountriesWithContent(env)
	}

	// GET /api/content/:slugOrId - Get single content by slug or ID
	if (path.match(/^\/api\/content\/[^/]+$/) && method === 'GET') {
		const slugOrId = path.split('/').pop()!
		// Check if it's a number (ID) or string (slug)
		if (/^\d+$/.test(slugOrId)) {
			return getContentById(parseInt(slugOrId), env)
		} else {
			return getContentBySlug(slugOrId, env)
		}
	}

	// POST /api/content - Create new content (admin only)
	if (path === '/api/content' && method === 'POST') {
		const authError = await requireAuth(request, env, 'content')
		if (authError) return authError
		return createContent(request, env)
	}

	// PUT /api/content/:id - Update content (admin only)
	if (path.match(/^\/api\/content\/\d+$/) && method === 'PUT') {
		const authError = await requireAuth(request, env, 'content')
		if (authError) return authError
		const id = parseInt(path.split('/').pop()!)
		return updateContent(id, request, env)
	}

	// POST /api/content/reorder - Update content order (admin only)
	if (path === '/api/content/reorder' && method === 'POST') {
		const authError = await requireAuth(request, env, 'content')
		if (authError) return authError
		const data = await request.json()
		return updateContentOrder(data, env)
	}

	// DELETE /api/content/:id - Delete content (admin only)
	if (path.match(/^\/api\/content\/\d+$/) && method === 'DELETE') {
		const authError = await requireAuth(request, env, 'content')
		if (authError) return authError
		const id = parseInt(path.split('/').pop()!)
		return deleteContent(id, env)
	}

	return errorResponse('Route not found', 404)
}

async function getContentList(request: Request, url: URL, env: Env): Promise<Response> {
	const cache = new CacheManager(env.MEDIA_BUCKET)
	const category = url.searchParams.get('category')
	const type = url.searchParams.get('type')
	const featured = url.searchParams.get('featured')
	const limit = parseInt(url.searchParams.get('limit') || '20')
	const page = parseInt(url.searchParams.get('page') || '1')
	const offset = (page - 1) * limit

	// Verificar se é admin (tem token de autorização)
	const authHeader = request.headers.get('Authorization')
	const isAdmin = authHeader && authHeader.startsWith('Bearer ')

	// Parâmetros para cache (incluir isAdmin para diferenciar cache)
	const cacheParams = {
		category: category || '',
		type: type || '',
		featured: featured || '',
		page: page.toString(),
		limit: limit.toString(),
		isAdmin: isAdmin ? 'true' : 'false'
	}

	// Tentar buscar do cache ou executar query
	const cachedData = await cache.getOrFetch('content_list', async () => {
		let query = `
		SELECT c.*, 
			COALESCE(c.content_type_label, ct.name) as content_type_name,
			ct.slug as content_type_slug
		FROM content c
		LEFT JOIN content_types ct ON c.content_type_id = ct.id
		WHERE 1=1
	`
	
	// Se não for admin, filtrar apenas publicados
	if (!isAdmin) {
		query += ` AND c.is_published = 1`
	}
	
	const params: (string | number)[] = []

	if (category) {
		query += ` AND c.id IN (
			SELECT content_id FROM content_categories cc
			JOIN categories cat ON cc.category_id = cat.id
			WHERE cat.slug = ?
		)`
		params.push(category)
	}

	if (type) {
		// Normalizar o type recebido (remover acentos, converter para minúsculas)
		const normalizedType = normalizeSlug(type)
		
		console.log(`[content.ts] Searching for type: "${type}" normalized: "${normalizedType}"`)
		
		// Buscar todos os menu items do tipo content_type para encontrar o label original
		const { results: menuItems } = await env.DB.prepare(`
			SELECT label FROM menu_items WHERE type = 'content_type'
		`).all()
		
		// Encontrar o menu item cujo label normalizado corresponde ao type da URL
		let originalLabel: string | null = null
		if (menuItems) {
			for (const item of menuItems) {
				const itemLabel = (item as any).label
				if (normalizeSlug(itemLabel) === normalizedType) {
					originalLabel = itemLabel
					console.log(`[content.ts] Found matching menu item: "${itemLabel}" for slug "${normalizedType}"`)
					break
				}
			}
		}
		
		// Buscar por slug do content_type OU por content_type_label (original ou normalizado)
		if (originalLabel) {
			// Se encontrou o label original, buscar por ele diretamente
			query += ` AND (
				ct.slug = ? 
				OR c.content_type_label = ?
			)`
			params.push(type, originalLabel)
		} else {
			// Fallback: tentar várias formas de match
			query += ` AND (
				ct.slug = ? 
				OR LOWER(REPLACE(REPLACE(c.content_type_label, ' ', '-'), '_', '-')) = LOWER(?)
				OR LOWER(c.content_type_label) = LOWER(?)
				OR LOWER(REPLACE(c.content_type_label, ' ', '-')) = LOWER(?)
			)`
			params.push(type, normalizedType, type.replace(/-/g, ' '), normalizedType)
		}
	}

	if (featured === 'true') {
		query += ` AND c.is_featured = 1`
	}

	query += ` ORDER BY c.display_order DESC, c.created_at DESC LIMIT ? OFFSET ?`
	params.push(limit, offset)

	const { results } = await env.DB.prepare(query).bind(...params).all()

	console.log(`[content.ts] Query returned ${results?.length || 0} results for type: "${type}"`)
	if (type && results && results.length > 0) {
		console.log(`[content.ts] Sample content_type_labels:`, results.slice(0, 3).map((r: any) => r.content_type_label))
	}

	// Count query for pagination
	let countQuery = `SELECT COUNT(*) as total FROM content c WHERE c.is_published = 1`
	const countParams: (string | number)[] = []
	
	if (category) {
		countQuery += ` AND id IN (
			SELECT content_id FROM content_categories cc
			JOIN categories cat ON cc.category_id = cat.id
			WHERE cat.slug = ?
		)`
		countParams.push(category)
	}
	
	if (type) {
		countQuery += ` AND content_type_id = (SELECT id FROM content_types WHERE slug = ?)`
		countParams.push(type)
	}

		const { results: countResults } = await env.DB.prepare(countQuery).bind(...countParams).all()
		const total = countResults && countResults[0] ? (countResults[0] as { total: number }).total : 0

		return {
			success: true,
			data: results,
			pagination: {
				page,
				limit,
				total,
				totalPages: Math.ceil(total / limit),
			},
		}
	}, cacheParams)

	return jsonResponse(cachedData)
}

// Novo endpoint otimizado: retorna todos os conteúdos agrupados por tipo em uma única chamada
async function getAllContentByTypes(env: Env): Promise<Response> {
	const cache = new CacheManager(env.MEDIA_BUCKET)

	const data = await cache.getOrFetch('content_all_types', async () => {
		// Buscar todos os tipos de conteúdo do menu
		const { results: menuItems } = await env.DB.prepare(`
			SELECT id, label, thumb_format, randomize_order, auto_scroll, require_auth
			FROM menu_items 
			WHERE type = 'content_type' AND is_active = 1
			ORDER BY display_order ASC
		`).all()

		if (!menuItems || menuItems.length === 0) {
			return { types: [], featured: [], banners: [], hero: [] }
		}

		// Buscar conteúdo em destaque
		const { results: featuredContent } = await env.DB.prepare(`
			SELECT c.*, 
				COALESCE(c.content_type_label, ct.name) as content_type_name,
				ct.slug as content_type_slug
			FROM content c
			LEFT JOIN content_types ct ON c.content_type_id = ct.id
			WHERE c.is_published = 1 AND c.is_featured = 1
			ORDER BY c.display_order DESC, c.created_at DESC
			LIMIT 20
		`).all()

		// Buscar banners
		const { results: banners } = await env.DB.prepare(`
			SELECT * FROM banners WHERE is_active = 1 ORDER BY display_order ASC
		`).all()

		// Buscar hero items
		const { results: heroItems } = await env.DB.prepare(`
			SELECT * FROM hero_items WHERE is_active = 1 ORDER BY display_order ASC
		`).all()

		// Para cada tipo, buscar os conteúdos (máximo 20 por tipo)
		const typesWithContent = await Promise.all(
			(menuItems as any[]).map(async (menuItem) => {
				const typeSlug = menuItem.slug || menuItem.label
					.toLowerCase()
					.normalize('NFD')
					.replace(/[\u0300-\u036f]/g, '')
					.replace(/[^a-z0-9]+/g, '-')
					.replace(/(^-|-$)/g, '')

				const { results: content } = await env.DB.prepare(`
					SELECT c.*, 
						COALESCE(c.content_type_label, ct.name) as content_type_name,
						ct.slug as content_type_slug
					FROM content c
					LEFT JOIN content_types ct ON c.content_type_id = ct.id
					WHERE c.is_published = 1
					AND (
						ct.slug = ? 
						OR LOWER(REPLACE(REPLACE(c.content_type_label, ' ', '-'), '_', '-')) = LOWER(?)
						OR LOWER(c.content_type_label) = LOWER(?)
					)
					ORDER BY c.display_order DESC, c.created_at DESC
					LIMIT 20
				`).bind(typeSlug, typeSlug, menuItem.label).all()

				return {
					...menuItem,
					slug: typeSlug,
					content: content || []
				}
			})
		)

		return {
			types: typesWithContent,
			featured: featuredContent || [],
			banners: banners || [],
			hero: heroItems || []
		}
	}, {}) // Cache padrão

	return successResponse(data)
}

async function getContentBySlug(slug: string, env: Env): Promise<Response> {
	const cache = new CacheManager(env.MEDIA_BUCKET)

	// Buscar do cache ou banco
	const content = await cache.getOrFetch('content_by_slug', async () => {
		const { results } = await env.DB.prepare(`
			SELECT c.*, ct.name as content_type_name, ct.slug as content_type_slug
			FROM content c
			LEFT JOIN content_types ct ON c.content_type_id = ct.id
			WHERE c.slug = ? AND c.is_published = 1
		`).bind(slug).all()

		if (!results || results.length === 0) {
			return null
		}

		const content = results[0] as Content

		// Get categories
		const { results: categories } = await env.DB.prepare(`
			SELECT cat.* FROM categories cat
			JOIN content_categories cc ON cat.id = cc.category_id
			WHERE cc.content_id = ?
		`).bind(content.id).all()

		// Get seasons and episodes if it's a series
		if ((content as { content_type_slug?: string }).content_type_slug === 'series') {
			const { results: seasons } = await env.DB.prepare(`
				SELECT * FROM seasons WHERE content_id = ? ORDER BY season_number
			`).bind(content.id).all()

			for (const season of seasons as { id: number }[]) {
				const { results: episodes } = await env.DB.prepare(`
					SELECT * FROM episodes WHERE season_id = ? ORDER BY episode_number
				`).bind(season.id).all()
				;(season as { episodes?: unknown }).episodes = episodes
			}

			;(content as { seasons?: unknown }).seasons = seasons
		}

		;(content as { categories?: unknown }).categories = categories

		return content
	}, { slug })

	if (!content) {
		return errorResponse('Content not found', 404)
	}

	// Increment view count (não cacheado - sempre atualiza)
	await env.DB.prepare('UPDATE content SET view_count = view_count + 1 WHERE id = ?')
		.bind((content as Content).id)
		.run()

	return successResponse(content)
}

async function getContentById(id: number, env: Env): Promise<Response> {
	const cache = new CacheManager(env.MEDIA_BUCKET)

	// Buscar do cache ou banco
	const content = await cache.getOrFetch('content_by_id', async () => {
		const { results } = await env.DB.prepare(`
			SELECT c.*, ct.name as content_type_name, ct.slug as content_type_slug
			FROM content c
			LEFT JOIN content_types ct ON c.content_type_id = ct.id
			WHERE c.id = ?
		`).bind(id).all()

		if (!results || results.length === 0) {
			return null
		}

		const content = results[0] as Content

		// Get categories
		const { results: categories } = await env.DB.prepare(`
			SELECT cat.* FROM categories cat
			JOIN content_categories cc ON cat.id = cc.category_id
			WHERE cc.content_id = ?
		`).bind(content.id).all()

		// Get seasons and episodes if it's a series
		if ((content as { content_type_slug?: string }).content_type_slug === 'series') {
			const { results: seasons } = await env.DB.prepare(`
				SELECT * FROM seasons WHERE content_id = ? ORDER BY season_number
			`).bind(content.id).all()

			for (const season of seasons as { id: number }[]) {
				const { results: episodes } = await env.DB.prepare(`
					SELECT * FROM episodes WHERE season_id = ? ORDER BY episode_number
				`).bind(season.id).all()
				;(season as { episodes?: unknown }).episodes = episodes
			}

			;(content as { seasons?: unknown }).seasons = seasons
		}

		;(content as { categories?: unknown }).categories = categories

		return content
	}, { id: id.toString() })

	if (!content) {
		return errorResponse('Content not found', 404)
	}

	return successResponse(content)
}

async function createContent(request: Request, env: Env): Promise<Response> {
	try {
		const data = await request.json() as Partial<Content>

		// Validar campos obrigatórios
		if (!data.title) {
			return errorResponse('Title is required', 400)
		}
		if (!data.content_type_id) {
			return errorResponse('Content type is required', 400)
		}

		// Verificar se o slug é uma URL externa (não sanitizar)
		const isExternalURL = data.slug && (data.slug.startsWith('http://') || data.slug.startsWith('https://'))
		
		// Gerar slug base a partir do título (apenas se não for URL externa)
		const baseSlug: string = isExternalURL 
			? data.slug! 
			: (data.slug || data.title!)
				.toLowerCase()
				.normalize('NFD')
				.replace(/[\u0300-\u036f]/g, '')
				.replace(/[^a-z0-9]+/g, '-')
				.replace(/(^-|-$)/g, '')

		// Função auxiliar para inserir conteúdo
		const insertContent = async (slug: string) => {
			return await env.DB.prepare(`
				INSERT INTO content (
					title, slug, description, long_description, content_type_id, content_type_label,
					thumbnail_url, banner_url, video_url, trailer_url, duration,
					release_year, rating, is_featured, is_published, display_order, require_auth,
					country, tags, main_content_type
				) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
				RETURNING *
			`).bind(
				data.title,
				slug,
				data.description || null,
				data.long_description || null,
				data.content_type_id,
				(data as any).content_type_label || null,
				data.thumbnail_url || null,
				data.banner_url || null,
				data.video_url || null,
				data.trailer_url || null,
				data.duration || null,
				data.release_year || null,
				data.rating || null,
				data.is_featured ? 1 : 0,
				data.is_published ? 1 : 0,
				(data as any).display_order || 0,
				(data as any).require_auth ? 1 : 0,
				(data as any).country || null,
				(data as any).tags || null,
				(data as any).main_content_type || 'video',
			).all()
		}

		let results
		let finalSlug = baseSlug

		// Tentar inserir com slug base, se falhar por duplicado, adicionar timestamp
		try {
			const response = await insertContent(baseSlug)
			results = response.results
		} catch (insertError) {
			if (insertError instanceof Error && insertError.message.includes('UNIQUE constraint failed: content.slug')) {
				// Gerar timestamp curto (últimos 8 dígitos)
				const shortTimestamp = Date.now().toString().slice(-8)
				finalSlug = `${baseSlug}-${shortTimestamp}`
				const response = await insertContent(finalSlug)
				results = response.results
			} else {
				throw insertError
			}
		}

		if (!results || !results[0]) {
			return errorResponse('Failed to create content', 500)
		}

		// Invalidar cache após criar
		const cache = new CacheManager(env.MEDIA_BUCKET)
		await cache.invalidateAll('content_list')
		await cache.invalidateAll('content_by_slug')
		await cache.invalidateAll('content_by_id')
		await cache.invalidateAll('content_all_types')
		await cache.invalidateAll('content_search')

		return successResponse(results[0], 'Content created successfully')
	} catch (error) {
		console.error('Error creating content:', error)
		
		// Verificar se é erro de slug duplicado (caso raro de colisão mesmo com timestamp)
		if (error instanceof Error && error.message.includes('UNIQUE constraint failed: content.slug')) {
			return errorResponse('Conflito de slug persistente. Tente novamente.', 400)
		}
		
		return errorResponse(error instanceof Error ? error.message : 'Failed to create content', 500)
	}
}

async function updateContent(id: number, request: Request, env: Env): Promise<Response> {
	try {
		const data = await request.json() as Partial<Content>

		// Se apenas content_type_label e content_type_id foram enviados, fazer update parcial
		const dataKeys = Object.keys(data)
		const isPartialTypeUpdate = dataKeys.length === 2 && 
			dataKeys.includes('content_type_label') && 
			dataKeys.includes('content_type_id')

		if (isPartialTypeUpdate) {
			// Update apenas do tipo
			await env.DB.prepare(`
				UPDATE content SET
					content_type_id = ?,
					content_type_label = ?,
					updated_at = CURRENT_TIMESTAMP
				WHERE id = ?
			`).bind(
				data.content_type_id,
				(data as any).content_type_label || null,
				id,
			).run()
		} else {
			// Update completo - garantir que todos os campos obrigatórios estão presentes
			if (!data.title || !data.slug) {
				return errorResponse('Title and slug are required', 400)
			}

			await env.DB.prepare(`
				UPDATE content SET
					title = ?, slug = ?, description = ?, long_description = ?,
					content_type_id = ?, content_type_label = ?, thumbnail_url = ?, banner_url = ?,
					video_url = ?, trailer_url = ?, duration = ?, release_year = ?,
					rating = ?, is_featured = ?, is_published = ?, require_auth = ?,
					country = ?, tags = ?, main_content_type = ?,
					updated_at = CURRENT_TIMESTAMP
				WHERE id = ?
			`).bind(
				data.title,
				data.slug,
				data.description || null,
				data.long_description || null,
				data.content_type_id || null,
				(data as any).content_type_label || null,
				data.thumbnail_url || null,
				data.banner_url || null,
				data.video_url || null,
				data.trailer_url || null,
				data.duration || null,
				data.release_year || null,
				data.rating || null,
				data.is_featured ? 1 : 0,
				data.is_published ? 1 : 0,
				(data as any).require_auth ? 1 : 0,
				(data as any).country || null,
				(data as any).tags || null,
				(data as any).main_content_type || 'video',
				id,
			).run()
		}

		// Invalidar cache após atualizar
		const cache = new CacheManager(env.MEDIA_BUCKET)
		await cache.invalidateAll('content_list')
		await cache.invalidateAll('content_by_slug')
		await cache.invalidateAll('content_by_id')
		await cache.invalidateAll('content_all_types')
		await cache.invalidateAll('content_search')

		return successResponse(null, 'Content updated successfully')
	} catch (error) {
		console.error('Error updating content:', error)
		
		// Verificar se é erro de slug duplicado
		if (error instanceof Error && error.message.includes('UNIQUE constraint failed: content.slug')) {
			return errorResponse('Já existe um conteúdo com este slug. Por favor, altere o título ou o slug.', 400)
		}
		
		return errorResponse(error instanceof Error ? error.message : 'Failed to update content', 500)
	}
}

async function deleteContent(id: number, env: Env): Promise<Response> {
	await env.DB.prepare('DELETE FROM content WHERE id = ?').bind(id).run()
	
	// Invalidar cache após deletar
	const cache = new CacheManager(env.MEDIA_BUCKET)
	await cache.invalidateAll('content_list')
	await cache.invalidateAll('content_by_slug')
	await cache.invalidateAll('content_by_id')
	await cache.invalidateAll('content_all_types')
	await cache.invalidateAll('content_search')
	
	return successResponse(null, 'Content deleted successfully')
}

async function updateContentOrder(data: { items: Array<{ id: number, order: number }> }, env: Env): Promise<Response> {
	// Atualizar ordem de múltiplos itens
	for (const item of data.items) {
		await env.DB.prepare(
			'UPDATE content SET display_order = ? WHERE id = ?'
		).bind(item.order, item.id).run()
	}
	
	// Invalidar cache após reordenar
	const cache = new CacheManager(env.MEDIA_BUCKET)
	await cache.invalidateAll('content_list')
	await cache.invalidateAll('content_all_types')
	
	return successResponse(null, 'Order updated successfully')
}

// Sanitizar input para prevenir SQL injection e ataques
function sanitizeSearchInput(input: string | null, maxLength: number = 100): string | null {
	if (!input) return null
	
	// Limitar tamanho do input
	let sanitized = input.slice(0, maxLength)
	
	// Remover caracteres potencialmente perigosos para SQL
	// Manter apenas letras, números, espaços, hífens, underscores e acentos comuns
	sanitized = sanitized.replace(/[;'"\\`\x00-\x1f]/g, '')
	
	// Remover múltiplos espaços consecutivos
	sanitized = sanitized.replace(/\s+/g, ' ').trim()
	
	return sanitized || null
}

// Validar e limitar parâmetros numéricos
function sanitizeNumericParam(value: string | null, defaultValue: number, min: number, max: number): number {
	if (!value) return defaultValue
	const num = parseInt(value, 10)
	if (isNaN(num)) return defaultValue
	return Math.max(min, Math.min(max, num))
}

// Search content by country, tags, or query text
async function searchContent(url: URL, env: Env): Promise<Response> {
	const cache = new CacheManager(env.MEDIA_BUCKET)
	
	// Sanitizar inputs para prevenir SQL injection
	const country = sanitizeSearchInput(url.searchParams.get('country'), 100)
	const tag = sanitizeSearchInput(url.searchParams.get('tag'), 50)
	const q = sanitizeSearchInput(url.searchParams.get('q'), 200)
	
	// Limitar e validar parâmetros numéricos (proteção contra abuse)
	const limit = sanitizeNumericParam(url.searchParams.get('limit'), 50, 1, 100) // máximo 100 itens
	const page = sanitizeNumericParam(url.searchParams.get('page'), 1, 1, 1000) // máximo página 1000

	// Se nenhum filtro foi passado, retornar erro
	if (!country && !tag && !q) {
		return errorResponse('At least one search parameter is required (country, tag, or q)', 400)
	}

	// Validar tamanho mínimo da busca (proteção contra buscas muito amplas)
	if (q && q.length < 2) {
		return errorResponse('Search query must be at least 2 characters', 400)
	}

	// Parâmetros para cache (já sanitizados)
	const cacheParams = {
		country: country || '',
		tag: tag || '',
		q: q || '',
		page: page.toString(),
		limit: limit.toString(),
	}

	// Buscar do cache ou executar query
	const cachedData = await cache.getOrFetch('content_search', async () => {
		const offset = (page - 1) * limit

		// Construir query dinâmica
		let query = `
			SELECT c.*, 
				COALESCE(c.content_type_label, ct.name) as content_type_name,
				ct.slug as content_type_slug
			FROM content c
			LEFT JOIN content_types ct ON c.content_type_id = ct.id
			WHERE c.is_published = 1
		`
		const params: (string | number)[] = []
		const conditions: string[] = []

		// Filtro por país (case insensitive, partial match)
		if (country) {
			conditions.push(`LOWER(c.country) LIKE LOWER(?)`)
			params.push(`%${country}%`)
		}

		// Filtro por tag (busca dentro do JSON array)
		if (tag) {
			// Tags são armazenadas como JSON array: ["tag1", "tag2"]
			// Buscar se a tag existe no array (case insensitive)
			conditions.push(`LOWER(c.tags) LIKE LOWER(?)`)
			params.push(`%"${tag}"%`)
		}

		// Busca por texto livre (título, descrição)
		if (q) {
			conditions.push(`(
				LOWER(c.title) LIKE LOWER(?) 
				OR LOWER(c.description) LIKE LOWER(?)
				OR LOWER(c.country) LIKE LOWER(?)
				OR LOWER(c.tags) LIKE LOWER(?)
			)`)
			params.push(`%${q}%`, `%${q}%`, `%${q}%`, `%${q}%`)
		}

		query += ` AND ${conditions.join(' AND ')}`
		query += ` ORDER BY c.display_order DESC, c.created_at DESC LIMIT ? OFFSET ?`
		params.push(limit, offset)

		const { results } = await env.DB.prepare(query).bind(...params).all()

		// Count total para paginação
		const countQuery = `
			SELECT COUNT(*) as total FROM content c
			WHERE c.is_published = 1 AND ${conditions.join(' AND ')}
		`
		// Remover limit e offset dos params para count
		const countParams = params.slice(0, -2)
		const { results: countResults } = await env.DB.prepare(countQuery).bind(...countParams).all()
		const total = countResults && countResults[0] ? (countResults[0] as { total: number }).total : 0

		return {
			success: true,
			data: results,
			filters: {
				country: country || null,
				tag: tag || null,
				q: q || null,
			},
			pagination: {
				page,
				limit,
				total,
				totalPages: Math.ceil(total / limit),
			},
		}
	}, cacheParams)

	return jsonResponse(cachedData)
}

// Get list of countries that have published content (for FairPlay globe)
// Uses Stale-While-Revalidate: retorna cache expirado imediatamente e atualiza em background
async function getCountriesWithContent(env: Env): Promise<Response> {
	const cache = new CacheManager(env.MEDIA_BUCKET)
	
	// Usar SWR para resposta rápida mesmo com cache expirado
	const cachedData = await cache.getOrFetchSWR('content_countries', async () => {
		// Buscar países distintos que têm conteúdo publicado
		const { results } = await env.DB.prepare(`
			SELECT DISTINCT country 
			FROM content 
			WHERE is_published = 1 
			AND country IS NOT NULL 
			AND country != ''
			ORDER BY country ASC
		`).all()
		
		// Mapear para formato esperado pelo globo
		const countries = (results || [])
			.map((row: any) => row.country)
			.filter((country: string) => country && country.trim() !== '')
		
		return {
			success: true,
			data: countries,
			cached_at: new Date().toISOString(),
		}
	})
	
	return jsonResponse(cachedData)
}
