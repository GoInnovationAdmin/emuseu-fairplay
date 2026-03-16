interface Env {
	ADMIN_SECRET_KEY?: string
	DB: D1Database
}

export function isAuthenticated(request: Request, env: Env): boolean {
	const authHeader = request.headers.get('Authorization')
	
	if (!authHeader) {
		return false
	}

	const token = authHeader.replace('Bearer ', '')
	return token === env.ADMIN_SECRET_KEY
}

async function verifyAdminToken(request: Request, env: Env): Promise<{ valid: boolean; userId?: number; isSuperAdmin?: boolean }> {
	const authHeader = request.headers.get('Authorization')
	if (!authHeader || !authHeader.startsWith('Bearer ')) {
		return { valid: false }
	}

	const token = authHeader.substring(7)
	
	// Verificar se é token master (super admin)
	if (token === env.ADMIN_SECRET_KEY) {
		return { valid: true, isSuperAdmin: true }
	}
	
	// Verificar se é token de admin user
	try {
		const decoded = atob(token)
		const [email, passwordHash] = decoded.split(':')
		
		if (!email || !passwordHash) {
			return { valid: false }
		}
		
		const { results } = await env.DB.prepare(
			'SELECT id, is_super_admin FROM admin_users WHERE email = ? AND password_hash = ? AND is_active = 1'
		).bind(email, passwordHash).all()
		
		if (results && results.length > 0) {
			const user = results[0] as any
			return { 
				valid: true, 
				userId: user.id as number,
				isSuperAdmin: user.is_super_admin === 1
			}
		}
	} catch (error) {
		console.error('Token validation error:', error)
	}
	
	return { valid: false }
}

export async function requireAuth(request: Request, env: Env, permission?: string): Promise<Response | null> {
	const origin = request.headers.get('Origin') || '*'
	const auth = await verifyAdminToken(request, env)
	
	if (!auth.valid) {
		return new Response(
			JSON.stringify({ success: false, error: 'Unauthorized' }),
			{ 
				status: 401,
				headers: { 
					'Content-Type': 'application/json',
					'Access-Control-Allow-Origin': origin,
					'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
					'Access-Control-Allow-Headers': 'Content-Type, Authorization',
				},
			},
		)
	}
	
	// Verificar permissão específica se fornecida e não for super admin
	if (permission && !auth.isSuperAdmin && auth.userId) {
		const { results: permissions } = await env.DB.prepare(
			'SELECT permission_key FROM admin_permissions WHERE admin_user_id = ? AND permission_key = ?'
		).bind(auth.userId, permission).all()

		if (!permissions || permissions.length === 0) {
			return new Response(
				JSON.stringify({ success: false, error: 'Acesso negado. Você não tem permissão para esta ação.' }),
				{ 
					status: 403,
					headers: { 
						'Content-Type': 'application/json',
						'Access-Control-Allow-Origin': origin,
						'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
						'Access-Control-Allow-Headers': 'Content-Type, Authorization',
					},
				},
			)
		}
	}
	
	return null
}
