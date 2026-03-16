import { handleContentRoutes } from './routes/content'
import { handleCategoryRoutes } from './routes/categories'
import { handleBannerRoutes } from './routes/banners'
import { handleSettingsRoutes } from './routes/settings'
import { handleMediaRoutes } from './routes/media'
import { handleHeroRoutes } from './routes/hero'
import { handleMenuRoutes } from './routes/menu'
import { handlePageRoutes } from './routes/pages'
import { handleFileRoutes } from './routes/files'
import { handleCacheRoutes } from './routes/cache'
import { handleAuthRoutes } from './routes/auth'
import { handleWebAuthnRoutes } from './routes/webauthn'
import { handleUserRoutes } from './routes/users'
import { handleAdminUsersRoutes } from './routes/admin-users'
import { getCorsHeaders, errorResponse, validateRequest } from './utils/cors'

interface Env {
	DB: D1Database
	MEDIA_BUCKET: R2Bucket
	ADMIN_SECRET_KEY?: string
	R2_PUBLIC_URL?: string
	JWT_SECRET?: string
	RESEND_API_KEY?: string
}

export default {
	async fetch(request: Request, env: Env): Promise<Response> {
		const url = new URL(request.url)
		const path = url.pathname
		const origin = request.headers.get('Origin')

		// Handle CORS preflight
		if (request.method === 'OPTIONS') {
			return new Response(null, { headers: getCorsHeaders(origin) })
		}

		// Validar origem para requisições não-GET
		if (request.method !== 'GET') {
			console.log('📥 Incoming request:', {
				origin,
				referer: request.headers.get('Referer'),
				method: request.method,
				path
			})
			const validation = validateRequest(request)
			if (!validation.valid) {
				console.log('🚫 Request blocked:', {
					origin,
					referer: request.headers.get('Referer'),
					method: request.method,
					path,
					error: validation.error
				})
				return errorResponse(validation.error || 'Forbidden', 403, origin)
			}
			console.log('✅ Request allowed')
		}

		try {
			// API Routes
			if (path.startsWith('/api/content')) {
				return handleContentRoutes(request, env)
			}

			if (path.startsWith('/api/categories')) {
				return handleCategoryRoutes(request, env)
			}

			if (path.startsWith('/api/banners')) {
				return handleBannerRoutes(request, env)
			}

			if (path.startsWith('/api/settings')) {
				return handleSettingsRoutes(request, env)
			}

			if (path.startsWith('/api/media')) {
				return handleMediaRoutes(request, env)
			}

			if (path.startsWith('/api/hero')) {
				return handleHeroRoutes(request, env)
			}

			if (path.startsWith('/api/menu')) {
				return handleMenuRoutes(request, env)
			}

			if (path.startsWith('/api/pages')) {
				return handlePageRoutes(request, env)
			}

			if (path.startsWith('/api/files')) {
				return handleFileRoutes(request, env)
			}

			if (path.startsWith('/api/cache')) {
				return handleCacheRoutes(request, env)
			}

			if (path.startsWith('/api/auth/webauthn')) {
				const response = await handleWebAuthnRoutes(request, env, path)
				if (response) return response
			}

			if (path.startsWith('/api/auth')) {
				return handleAuthRoutes(request, env)
			}

			if (path.startsWith('/api/users')) {
				return handleUserRoutes(request, env)
			}

			if (path.startsWith('/api/admin')) {
				return handleAdminUsersRoutes(request, env)
			}

			// Health check
			if (path === '/api/health') {
				return new Response(JSON.stringify({ status: 'ok' }), {
					headers: { ...getCorsHeaders(origin), 'Content-Type': 'application/json' },
				})
			}

			return new Response('Not Found', { status: 404, headers: getCorsHeaders(origin) })
		} catch (error) {
			console.error('Worker error:', error)
			return new Response(
				JSON.stringify({
					success: false,
					error: error instanceof Error ? error.message : 'Internal Server Error',
				}),
				{
					status: 500,
					headers: { ...getCorsHeaders(origin), 'Content-Type': 'application/json' },
				},
			)
		}
	},
}
