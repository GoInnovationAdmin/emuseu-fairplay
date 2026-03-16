import { errorResponse, successResponse } from '../utils/cors'
import { requireAuth } from '../utils/auth'
import { CacheManager } from '../cache'

interface Env {
	DB: D1Database
	MEDIA_BUCKET: R2Bucket
	ADMIN_SECRET_KEY?: string
}

export async function handleMenuRoutes(request: Request, env: Env): Promise<Response> {
	const url = new URL(request.url)
	const path = url.pathname
	const method = request.method

	// GET /api/menu - Get all active menu items
	if (path === '/api/menu' && method === 'GET') {
		return getMenuItems(url, env)
	}

	// POST /api/menu - Create menu item (admin only)
	if (path === '/api/menu' && method === 'POST') {
		const authError = await requireAuth(request, env, 'menu')
		if (authError) return authError
		return createMenuItem(request, env)
	}

	// PUT /api/menu/:id - Update menu item (admin only)
	if (path.match(/^\/api\/menu\/\d+$/) && method === 'PUT') {
		const authError = await requireAuth(request, env, 'menu')
		if (authError) return authError
		const id = parseInt(path.split('/').pop()!)
		return updateMenuItem(id, request, env)
	}

	// DELETE /api/menu/:id - Delete menu item (admin only)
	if (path.match(/^\/api\/menu\/\d+$/) && method === 'DELETE') {
		const authError = await requireAuth(request, env, 'menu')
		if (authError) return authError
		const id = parseInt(path.split('/').pop()!)
		return deleteMenuItem(id, env)
	}

	// POST /api/menu/reorder - Reorder menu items (admin only)
	if (path === '/api/menu/reorder' && method === 'POST') {
		const authError = await requireAuth(request, env, 'menu')
		if (authError) return authError
		return reorderMenuItems(request, env)
	}

	return errorResponse('Route not found', 404)
}

// Função para normalizar texto removendo acentos
function normalizeSlug(text: string): string {
	return text
		.toLowerCase()
		.normalize('NFD')
		.replace(/[\u0300-\u036f]/g, '') // Remove acentos
		.replace(/\s+/g, '-') // Espaços para hífens
		.replace(/[^a-z0-9-]/g, '') // Remove caracteres especiais
}

async function getMenuItems(url: URL, env: Env): Promise<Response> {
	const cache = new CacheManager(env.MEDIA_BUCKET)
	const showAll = url.searchParams.get('all') === 'true'

	const cacheKey = showAll ? 'menu_items_all' : 'menu_items'

	const data = await cache.getOrFetch(cacheKey, async () => {
		let query = `
			SELECT m.*, m.thumb_format,
				CASE 
					WHEN m.type = 'category' THEN c.name
					WHEN m.type = 'content_type' THEN ct.name
					ELSE NULL
				END as target_name,
				CASE 
					WHEN m.type = 'category' THEN c.slug
					WHEN m.type = 'content_type' AND m.target_id IS NOT NULL THEN ct.slug
					WHEN m.type = 'content_type' AND m.target_id IS NULL THEN m.label
					WHEN m.type = 'page' THEN p.slug
					ELSE NULL
				END as slug
			FROM menu_items m
			LEFT JOIN categories c ON m.type = 'category' AND m.target_id = c.id
			LEFT JOIN content_types ct ON m.type = 'content_type' AND m.target_id = ct.id
			LEFT JOIN pages p ON m.type = 'page' AND m.target_id = p.id
		`
		
		// Se não for admin (all=true), filtrar apenas itens visíveis no menu
		if (!showAll) {
			query += ` WHERE m.is_active = 1 AND (m.hide_from_menu = 0 OR m.hide_from_menu IS NULL)`
		}
		
		query += ` ORDER BY m.display_order ASC`

		const { results } = await env.DB.prepare(query).all()

		// Processar resultados para normalizar slugs e adicionar o nome real
		const processedResults = (results || []).map((item: any) => ({
			...item,
			// Guardar o nome real (label) para exibição
			displayName: item.label,
			// Normalizar o slug para content_type sem target_id
			slug: item.type === 'content_type' && !item.target_id 
				? normalizeSlug(item.label)
				: item.slug
		}))

		return processedResults
	})

	return successResponse(data)
}

async function createMenuItem(request: Request, env: Env): Promise<Response> {
	const data = await request.json() as {
		label: string
		type: 'category' | 'content_type' | 'custom_url' | 'page'
		target_id?: number
		custom_url?: string
		display_order?: number
		is_active?: boolean
		hide_from_menu?: boolean
		thumb_format?: '16:9' | '9:16' | 'mini-16:9'
		randomize_order?: boolean
		auto_scroll?: boolean
		require_auth?: boolean
		bold?: boolean
		text_color?: string
	}

	const { results } = await env.DB.prepare(`
		INSERT INTO menu_items (
			label, type, target_id, custom_url, display_order, is_active, hide_from_menu, thumb_format, randomize_order, auto_scroll, require_auth, bold, text_color
		) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
		RETURNING *
	`).bind(
		data.label,
		data.type,
		data.target_id || null,
		data.custom_url || null,
		data.display_order || 0,
		data.is_active ? 1 : 0,
		data.hide_from_menu ? 1 : 0,
		data.thumb_format || '16:9',
		data.randomize_order ? 1 : 0,
		data.auto_scroll ? 1 : 0,
		data.require_auth ? 1 : 0,
		data.bold ? 1 : 0,
		data.text_color || null
	).all()

	if (!results || !results[0]) {
		return errorResponse('Failed to create menu item', 500)
	}

	// Invalidar cache (ambas as chaves: pública e admin)
	const cache = new CacheManager(env.MEDIA_BUCKET)
	await cache.invalidateAll('menu_items')
	await cache.invalidateAll('menu_items_all')

	return successResponse(results[0], 'Menu item created successfully')
}

async function updateMenuItem(id: number, request: Request, env: Env): Promise<Response> {
	const data = await request.json() as Partial<{
		label: string
		type: 'category' | 'content_type' | 'custom_url' | 'page'
		target_id: number
		custom_url: string
		display_order: number
		is_active: boolean
		hide_from_menu: boolean
		thumb_format: '16:9' | '9:16' | 'mini-16:9'
		randomize_order: boolean
		auto_scroll: boolean
		require_auth: boolean
		bold: boolean
		text_color: string
	}>

	// Buscar o menu item atual para comparar o label
	const { results: currentItem } = await env.DB.prepare(`
		SELECT label, type FROM menu_items WHERE id = ?
	`).bind(id).all()

	const oldLabel = currentItem && currentItem[0] ? (currentItem[0] as any).label : null
	const itemType = currentItem && currentItem[0] ? (currentItem[0] as any).type : null

	// Atualizar o menu item
	await env.DB.prepare(`
		UPDATE menu_items SET
			label = ?, type = ?, target_id = ?, custom_url = ?,
			display_order = ?, is_active = ?, hide_from_menu = ?, thumb_format = ?, randomize_order = ?, auto_scroll = ?, require_auth = ?, bold = ?, text_color = ?, updated_at = CURRENT_TIMESTAMP
		WHERE id = ?
	`).bind(
		data.label,
		data.type,
		data.target_id || null,
		data.custom_url || null,
		data.display_order || 0,
		data.is_active ? 1 : 0,
		data.hide_from_menu ? 1 : 0,
		data.thumb_format || '16:9',
		data.randomize_order ? 1 : 0,
		data.auto_scroll ? 1 : 0,
		data.require_auth ? 1 : 0,
		data.bold ? 1 : 0,
		data.text_color || null,
		id
	).run()

	// Se o tipo é content_type e o label mudou, atualizar todos os conteúdos relacionados
	if (itemType === 'content_type' && oldLabel && data.label && oldLabel !== data.label) {
		console.log(`[MENU UPDATE] Tipo de conteúdo renomeado: "${oldLabel}" -> "${data.label}"`)
		
		// Contar quantos conteúdos serão afetados
		const { results: countResults } = await env.DB.prepare(`
			SELECT COUNT(*) as count FROM content WHERE content_type_label = ?
		`).bind(oldLabel).all()
		const affectedCount = countResults && countResults[0] ? (countResults[0] as any).count : 0
		
		console.log(`[MENU UPDATE] Atualizando ${affectedCount} conteúdos...`)
		
		// Atualizar todos os conteúdos
		await env.DB.prepare(`
			UPDATE content 
			SET content_type_label = ?,
				updated_at = CURRENT_TIMESTAMP
			WHERE content_type_label = ?
		`).bind(data.label, oldLabel).run()

		console.log(`[MENU UPDATE] ${affectedCount} conteúdos atualizados com sucesso`)

		// Invalidar TODOS os caches de conteúdo
		const contentCache = new CacheManager(env.MEDIA_BUCKET)
		console.log('[MENU UPDATE] Invalidando caches de conteúdo...')
		await contentCache.invalidateAll('content_list')
		await contentCache.invalidateAll('content_by_slug')
		await contentCache.invalidateAll('content_by_id')
		await contentCache.invalidateAll('content_all_types')
		console.log('[MENU UPDATE] Caches de conteúdo invalidados')
	}

	// Invalidar cache de menu (ambas as chaves: pública e admin)
	const cache = new CacheManager(env.MEDIA_BUCKET)
	console.log('[MENU UPDATE] Invalidando caches de menu...')
	await cache.invalidateAll('menu_items')
	await cache.invalidateAll('menu_items_all')
	await cache.invalidateAll('content_all_types')
	console.log('[MENU UPDATE] Caches de menu invalidados')

	return successResponse(null, 'Menu item updated successfully')
}

async function reorderMenuItems(request: Request, env: Env): Promise<Response> {
	const data = await request.json() as { items: Array<{ id: number; display_order: number }> }

	// Atualizar a ordem de cada item
	for (const item of data.items) {
		await env.DB.prepare(`
			UPDATE menu_items SET display_order = ? WHERE id = ?
		`).bind(item.display_order, item.id).run()
	}

	// Invalidar cache
	const cache = new CacheManager(env.MEDIA_BUCKET)
	await cache.invalidateAll('menu_items')
	await cache.invalidateAll('menu_items_all')

	return successResponse(null, 'Menu items reordered successfully')
}

async function deleteMenuItem(id: number, env: Env): Promise<Response> {
	await env.DB.prepare('DELETE FROM menu_items WHERE id = ?').bind(id).run()
	
	// Invalidar cache (ambas as chaves: pública e admin)
	const cache = new CacheManager(env.MEDIA_BUCKET)
	await cache.invalidateAll('menu_items')
	await cache.invalidateAll('menu_items_all')
	
	return successResponse(null, 'Menu item deleted successfully')
}
