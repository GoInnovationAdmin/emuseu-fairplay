import { errorResponse, successResponse } from '../utils/cors'
import { requireAuth } from '../utils/auth'

interface Env {
	DB: D1Database
	MEDIA_BUCKET: R2Bucket
	ADMIN_SECRET_KEY?: string
	R2_PUBLIC_URL?: string // URL pública do R2 bucket
}

export async function handleMediaRoutes(request: Request, env: Env): Promise<Response> {
	const url = new URL(request.url)
	const path = url.pathname
	const method = request.method
	const origin = request.headers.get('Origin')

	// POST /api/media/upload - Upload file to R2 (admin only)
	if (path === '/api/media/upload' && method === 'POST') {
		const authError = await requireAuth(request, env, 'content')
		if (authError) return authError
		return uploadMedia(request, env, origin)
	}

	// DELETE /api/media/:filename - Delete file from R2 (admin only)
	if (path.match(/^\/api\/media\/.+$/) && method === 'DELETE') {
		const authError = await requireAuth(request, env, 'content')
		if (authError) return authError
		const filename = path.replace('/api/media/', '')
		return deleteMedia(filename, env, origin)
	}

	// GET /api/media/:filename - Get file from R2
	if (path.match(/^\/api\/media\/.+$/) && method === 'GET') {
		const filename = path.replace('/api/media/', '')
		return getMedia(filename, env, origin)
	}

	return errorResponse('Route not found', 404, origin)
}

async function uploadMedia(request: Request, env: Env, origin: string | null): Promise<Response> {
	try {
		const formData = await request.formData()
		const file = formData.get('file') as File
		
		if (!file) {
			return errorResponse('No file provided', 400, origin)
		}

		// Generate unique filename
		const timestamp = Date.now()
		const originalName = file.name
		const extension = originalName.split('.').pop()
		const filename = `${timestamp}-${Math.random().toString(36).substring(7)}.${extension}`

		// Upload to R2 com cache headers
		await env.MEDIA_BUCKET.put(filename, file.stream(), {
			httpMetadata: {
				contentType: file.type,
				cacheControl: 'public, max-age=31536000', // 1 ano de cache para assets estáticos
			},
		})

		// Return public URL (usando o domínio do R2)
		const r2BaseUrl = env.R2_PUBLIC_URL || 'https://play.goinnovation.ai'
		const publicURL = `${r2BaseUrl}/${filename}`

		return successResponse({ 
			filename, 
			url: publicURL,
			originalName,
		}, 'File uploaded successfully', origin)
	} catch (error) {
		console.error('Upload error:', error)
		return errorResponse('Failed to upload file', 500, origin)
	}
}

async function deleteMedia(filename: string, env: Env, origin: string | null): Promise<Response> {
	try {
		await env.MEDIA_BUCKET.delete(filename)
		return successResponse(null, 'File deleted successfully', origin)
	} catch (error) {
		console.error('Delete error:', error)
		return errorResponse('Failed to delete file', 500, origin)
	}
}

async function getMedia(filename: string, env: Env, origin: string | null): Promise<Response> {
	try {
		const object = await env.MEDIA_BUCKET.get(filename)
		
		if (!object) {
			return errorResponse('File not found', 404, origin)
		}

		const headers = new Headers()
		object.writeHttpMetadata(headers)
		headers.set('etag', object.httpEtag)
		headers.set('cache-control', 'public, max-age=31536000')

		return new Response(object.body, { headers })
	} catch (error) {
		console.error('Get media error:', error)
		return errorResponse('Failed to retrieve file', 500, origin)
	}
}
