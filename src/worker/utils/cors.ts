// Domínios permitidos
const ALLOWED_ORIGINS = [
	'https://play.emuseudoesporte.com.br',
	'https://play.goinnovation.ai',
	'https://abotts.goinnovation.ai', // Domínio antigo (compatibilidade)
	'http://localhost:5173', // Dev local
	'http://localhost:3000', // Dev alternativo
]

// Função para validar origem
export function isOriginAllowed(origin: string | null): boolean {
	if (!origin) return false
	return ALLOWED_ORIGINS.includes(origin)
}

// Função para obter headers CORS dinâmicos
export function getCorsHeaders(origin: string | null) {
	const allowedOrigin = origin && isOriginAllowed(origin) ? origin : ALLOWED_ORIGINS[0]
	
	return {
		'Access-Control-Allow-Origin': allowedOrigin,
		'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
		'Access-Control-Allow-Headers': 'Content-Type, Authorization',
		'Access-Control-Max-Age': '86400', // 24 horas
	}
}

// Headers CORS padrão (para compatibilidade)
export const corsHeaders = {
	'Access-Control-Allow-Origin': ALLOWED_ORIGINS[0],
	'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
	'Access-Control-Allow-Headers': 'Content-Type, Authorization',
}

export function jsonResponse(data: unknown, status = 200, origin?: string | null) {
	const headers = origin ? getCorsHeaders(origin) : corsHeaders
	
	return new Response(JSON.stringify(data), {
		status,
		headers: {
			...headers,
			'Content-Type': 'application/json',
			// Forçar revalidação no navegador - evita cache stale no mobile
			'Cache-Control': 'no-cache, no-store, must-revalidate',
			'Pragma': 'no-cache',
			'Expires': '0',
		},
	})
}

export function errorResponse(message: string, status = 400, origin?: string | null) {
	return jsonResponse({ success: false, error: message }, status, origin)
}

export function successResponse(data: unknown, message?: string, origin?: string | null) {
	return jsonResponse({ success: true, data, message }, 200, origin)
}

// Função para validar requisição
export function validateRequest(request: Request): { valid: boolean; error?: string } {
	const origin = request.headers.get('Origin')
	const referer = request.headers.get('Referer')
	
	// Permitir requisições sem Origin (ex: curl, Postman) apenas para GET
	if (!origin && !referer && request.method === 'GET') {
		return { valid: true }
	}
	
	// Para outras requisições, validar origem
	if (origin && isOriginAllowed(origin)) {
		return { valid: true }
	}
	
	// Validar referer como fallback
	if (referer) {
		try {
			const refererUrl = new URL(referer)
			const refererOrigin = `${refererUrl.protocol}//${refererUrl.host}`
			if (isOriginAllowed(refererOrigin)) {
				return { valid: true }
			}
		} catch (e) {
			// Referer inválido
		}
	}
	
	return { 
		valid: false, 
		error: 'Origin not allowed. This API only accepts requests from authorized domains.' 
	}
}
