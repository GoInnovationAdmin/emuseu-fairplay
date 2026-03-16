import { errorResponse, successResponse } from '../utils/cors'
import { requireAuth } from '../utils/auth'
import { CacheManager } from '../cache'

interface Env {
	DB: D1Database
	MEDIA_BUCKET: R2Bucket
	ADMIN_SECRET_KEY?: string
	R2_PUBLIC_URL?: string
}

interface FileRecord {
	id: number
	title: string
	slug: string
	description?: string
	file_url: string
	file_name: string
	file_type?: string
	file_size?: number
	thumbnail_url?: string
	is_published: boolean
	created_at: string
	updated_at: string
}

export async function handleFileRoutes(request: Request, env: Env): Promise<Response> {
	const url = new URL(request.url)
	const path = url.pathname
	const method = request.method

	// GET /api/files - List files
	if (path === '/api/files' && method === 'GET') {
		return getFiles(url, env)
	}

	// GET /api/files/:slug - Get single file by slug
	if (path.match(/^\/api\/files\/[^/]+$/) && method === 'GET') {
		const slug = path.split('/').pop()!
		return getFileBySlug(slug, env)
	}

	// POST /api/files - Create file (admin only)
	if (path === '/api/files' && method === 'POST') {
		const authError = await requireAuth(request, env, 'files')
		if (authError) return authError
		return createFile(request, env)
	}

	// PUT /api/files/:id - Update file (admin only)
	if (path.match(/^\/api\/files\/\d+$/) && method === 'PUT') {
		const authError = await requireAuth(request, env, 'files')
		if (authError) return authError
		const id = parseInt(path.split('/').pop()!)
		return updateFile(id, request, env)
	}

	// DELETE /api/files/:id - Delete file (admin only)
	if (path.match(/^\/api\/files\/\d+$/) && method === 'DELETE') {
		const authError = await requireAuth(request, env, 'files')
		if (authError) return authError
		const id = parseInt(path.split('/').pop()!)
		return deleteFile(id, env)
	}

	return errorResponse('Route not found', 404)
}

async function getFiles(url: URL, env: Env): Promise<Response> {
	const cache = new CacheManager(env.MEDIA_BUCKET)
	const includeUnpublished = url.searchParams.get('all') === 'true'

	const data = await cache.getOrFetch('files', async () => {
		let query = 'SELECT * FROM files'
		if (!includeUnpublished) {
			query += ' WHERE is_published = 1'
		}
		query += ' ORDER BY created_at DESC'

		const { results } = await env.DB.prepare(query).all()
		return results
	}, { all: includeUnpublished.toString() })

	return successResponse(data)
}

async function getFileBySlug(slug: string, env: Env): Promise<Response> {
	const cache = new CacheManager(env.MEDIA_BUCKET)

	const file = await cache.getOrFetch('file_by_slug', async () => {
		const { results } = await env.DB.prepare(
			'SELECT * FROM files WHERE slug = ? AND is_published = 1'
		).bind(slug).all()

		return results && results.length > 0 ? results[0] : null
	}, { slug })

	if (!file) {
		return errorResponse('File not found', 404)
	}

	return successResponse(file)
}

async function createFile(request: Request, env: Env): Promise<Response> {
	try {
		const formData = await request.formData()
		const file = formData.get('file') as File
		const thumbnail = formData.get('thumbnail') as File | null
		const title = formData.get('title') as string
		let slug = formData.get('slug') as string
		const description = formData.get('description') as string
		const isPublished = formData.get('is_published') === 'true'

		if (!file) {
			return errorResponse('File is required', 400)
		}

		if (!title) {
			return errorResponse('Title is required', 400)
		}

		// Gerar slug se não fornecido
		if (!slug) {
			slug = title
				.toLowerCase()
				.normalize('NFD')
				.replace(/[\u0300-\u036f]/g, '')
				.replace(/[^a-z0-9]+/g, '-')
				.replace(/(^-|-$)/g, '')
		}

		// Verificar se slug já existe
		const { results: existingFile } = await env.DB.prepare(
			'SELECT id FROM files WHERE slug = ?'
		).bind(slug).all()

		if (existingFile && existingFile.length > 0) {
			slug = `${slug}-${Date.now()}`
		}

		// Upload file to R2
		const timestamp = Date.now()
		const originalName = file.name
		const extension = originalName.split('.').pop()
		const filename = `files/${timestamp}-${Math.random().toString(36).substring(7)}.${extension}`

		await env.MEDIA_BUCKET.put(filename, file.stream(), {
			httpMetadata: {
				contentType: file.type,
				cacheControl: 'public, max-age=31536000',
			},
		})

		const r2BaseURL = env.R2_PUBLIC_URL || 'https://play.goinnovation.ai'
		const fileURL = `${r2BaseURL}/${filename}`

		// Upload thumbnail se existir
		let thumbnailURL: string | null = null
		if (thumbnail && thumbnail.size > 0) {
			const thumbFilename = `thumbnails/${timestamp}-${Math.random().toString(36).substring(7)}.jpg`
			await env.MEDIA_BUCKET.put(thumbFilename, thumbnail.stream(), {
				httpMetadata: {
					contentType: 'image/jpeg',
					cacheControl: 'public, max-age=31536000',
				},
			})
			thumbnailURL = `${r2BaseURL}/${thumbFilename}`
		}

		const { results } = await env.DB.prepare(`
			INSERT INTO files (title, slug, description, file_url, file_name, file_type, file_size, thumbnail_url, is_published)
			VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
			RETURNING *
		`).bind(
			title,
			slug,
			description || null,
			fileURL,
			originalName,
			file.type,
			file.size,
			thumbnailURL,
			isPublished ? 1 : 0
		).all()

		if (!results || !results[0]) {
			return errorResponse('Failed to create file record', 500)
		}

		// Invalidar cache
		const cache = new CacheManager(env.MEDIA_BUCKET)
		await cache.invalidateAll('files')
		await cache.invalidateAll('file_by_slug')

		return successResponse(results[0], 'File uploaded successfully')
	} catch (error) {
		console.error('Error creating file:', error)
		return errorResponse(error instanceof Error ? error.message : 'Failed to create file', 500)
	}
}

async function updateFile(id: number, request: Request, env: Env): Promise<Response> {
	try {
		const formData = await request.formData()
		const file = formData.get('file') as File | null
		const thumbnail = formData.get('thumbnail') as File | null
		const title = formData.get('title') as string
		const slug = formData.get('slug') as string
		const description = formData.get('description') as string
		const isPublished = formData.get('is_published') === 'true'

		// Buscar arquivo atual
		const { results: currentFile } = await env.DB.prepare(
			'SELECT * FROM files WHERE id = ?'
		).bind(id).all()

		if (!currentFile || currentFile.length === 0) {
			return errorResponse('File not found', 404)
		}

		const current = currentFile[0] as FileRecord
		let fileURL = current.file_url
		let fileName = current.file_name
		let fileType = current.file_type
		let fileSize = current.file_size
		let thumbnailURL = current.thumbnail_url

		const r2BaseURL = env.R2_PUBLIC_URL || 'https://play.goinnovation.ai'
		const timestamp = Date.now()

		// Se um novo arquivo foi enviado, fazer upload
		if (file && file.size > 0) {
			const originalName = file.name
			const extension = originalName.split('.').pop()
			const filename = `files/${timestamp}-${Math.random().toString(36).substring(7)}.${extension}`

			await env.MEDIA_BUCKET.put(filename, file.stream(), {
				httpMetadata: {
					contentType: file.type,
					cacheControl: 'public, max-age=31536000',
				},
			})

			fileURL = `${r2BaseURL}/${filename}`
			fileName = originalName
			fileType = file.type
			fileSize = file.size

			// Deletar arquivo antigo do R2 (opcional - pode manter para histórico)
			try {
				const oldFilename = current.file_url.split('/').pop()
				if (oldFilename) {
					await env.MEDIA_BUCKET.delete(`files/${oldFilename}`)
				}
			} catch (e) {
				console.error('Error deleting old file:', e)
			}
		}

		// Upload nova thumbnail se existir
		if (thumbnail && thumbnail.size > 0) {
			const thumbFilename = `thumbnails/${timestamp}-${Math.random().toString(36).substring(7)}.jpg`
			await env.MEDIA_BUCKET.put(thumbFilename, thumbnail.stream(), {
				httpMetadata: {
					contentType: 'image/jpeg',
					cacheControl: 'public, max-age=31536000',
				},
			})
			thumbnailURL = `${r2BaseURL}/${thumbFilename}`

			// Deletar thumbnail antiga se existir
			if (current.thumbnail_url) {
				try {
					const oldThumbFilename = current.thumbnail_url.split('/').pop()
					if (oldThumbFilename) {
						await env.MEDIA_BUCKET.delete(`thumbnails/${oldThumbFilename}`)
					}
				} catch (e) {
					console.error('Error deleting old thumbnail:', e)
				}
			}
		}

		await env.DB.prepare(`
			UPDATE files SET
				title = ?,
				slug = ?,
				description = ?,
				file_url = ?,
				file_name = ?,
				file_type = ?,
				file_size = ?,
				thumbnail_url = ?,
				is_published = ?,
				updated_at = CURRENT_TIMESTAMP
			WHERE id = ?
		`).bind(
			title,
			slug,
			description || null,
			fileURL,
			fileName,
			fileType,
			fileSize,
			thumbnailURL || null,
			isPublished ? 1 : 0,
			id
		).run()

		// Invalidar cache
		const cache = new CacheManager(env.MEDIA_BUCKET)
		await cache.invalidateAll('files')
		await cache.invalidateAll('file_by_slug')

		return successResponse(null, 'File updated successfully')
	} catch (error) {
		console.error('Error updating file:', error)
		return errorResponse(error instanceof Error ? error.message : 'Failed to update file', 500)
	}
}

async function deleteFile(id: number, env: Env): Promise<Response> {
	try {
		// Buscar arquivo para deletar do R2
		const { results } = await env.DB.prepare(
			'SELECT file_url FROM files WHERE id = ?'
		).bind(id).all()

		if (results && results.length > 0) {
			const fileRecord = results[0] as FileRecord
			try {
				// Extrair filename do URL e deletar do R2
				const urlParts = fileRecord.file_url.split('/')
				const filename = urlParts.slice(-2).join('/') // files/filename.ext
				await env.MEDIA_BUCKET.delete(filename)
			} catch (e) {
				console.error('Error deleting file from R2:', e)
			}
		}

		await env.DB.prepare('DELETE FROM files WHERE id = ?').bind(id).run()

		// Invalidar cache
		const cache = new CacheManager(env.MEDIA_BUCKET)
		await cache.invalidateAll('files')
		await cache.invalidateAll('file_by_slug')

		return successResponse(null, 'File deleted successfully')
	} catch (error) {
		console.error('Error deleting file:', error)
		return errorResponse(error instanceof Error ? error.message : 'Failed to delete file', 500)
	}
}
