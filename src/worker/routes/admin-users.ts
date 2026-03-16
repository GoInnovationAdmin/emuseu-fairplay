import { jsonResponse, errorResponse, successResponse } from '../utils/cors'

interface Env {
	DB: D1Database
	ADMIN_SECRET_KEY?: string
	RESEND_API_KEY?: string
}

// Hash password usando Web Crypto API
async function hashPassword(password: string): Promise<string> {
	const encoder = new TextEncoder()
	const data = encoder.encode(password)
	const hashBuffer = await crypto.subtle.digest('SHA-256', data)
	const hashArray = Array.from(new Uint8Array(hashBuffer))
	const hashHex = hashArray.map(b => b.toString(16).padStart(2, '0')).join('')
	return hashHex
}

// Verificar se é admin user válido
async function isValidAdminUser(request: Request, env: Env): Promise<{ valid: boolean; userId?: number; isSuperAdmin?: boolean }> {
	const authHeader = request.headers.get('Authorization')
	if (!authHeader || !authHeader.startsWith('Bearer ')) {
		return { valid: false }
	}
	
	const token = authHeader.substring(7)
	
	// Verificar se é super admin (token master)
	if (token === env.ADMIN_SECRET_KEY) {
		return { valid: true, isSuperAdmin: true }
	}
	
	// Verificar se é token de admin user (formato: email:password_hash)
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

export async function handleAdminUsersRoutes(request: Request, env: Env): Promise<Response> {
	const url = new URL(request.url)
	const path = url.pathname
	const method = request.method

	// GET /api/admin/me - Buscar usuário atual
	if (path === '/api/admin/me' && method === 'GET') {
		const auth = await isValidAdminUser(request, env)
		if (!auth.valid) {
			return errorResponse('Não autenticado', 401)
		}

		if (auth.isSuperAdmin) {
			return jsonResponse({
				success: true,
				user: {
					isSuperAdmin: true,
					permissions: ['*']
				}
			})
		}

		try {
			const { results } = await env.DB.prepare(
				'SELECT id, name, email, is_super_admin FROM admin_users WHERE id = ?'
			).bind(auth.userId).all()

			if (!results || results.length === 0) {
				return errorResponse('Usuário não encontrado', 404)
			}

			const user = results[0] as any

			// Buscar permissões
			const { results: permissions } = await env.DB.prepare(
				'SELECT permission_key FROM admin_permissions WHERE admin_user_id = ?'
			).bind(auth.userId).all()

			return jsonResponse({
				success: true,
				user: {
					...user,
					isSuperAdmin: user.is_super_admin === 1,
					permissions: permissions?.map((p: any) => p.permission_key) || []
				}
			})
		} catch (error) {
			console.error('Error fetching current user:', error)
			return errorResponse('Erro ao buscar usuário', 500)
		}
	}

	// POST /api/admin/login - Login de admin user
	if (path === '/api/admin/login' && method === 'POST') {
		try {
			const body = await request.json() as { email: string; password: string; masterToken?: string }
			
			// Se masterToken for fornecido, validar como super admin
			if (body.masterToken) {
				if (body.masterToken === env.ADMIN_SECRET_KEY) {
					return jsonResponse({
						success: true,
						token: env.ADMIN_SECRET_KEY,
						user: {
							email: 'super@admin',
							name: 'Super Admin',
							is_super_admin: true
						}
					})
				} else {
					return errorResponse('Token master inválido', 401)
				}
			}
			
			// Login de admin user normal
			if (!body.email || !body.password) {
				return errorResponse('Email e senha são obrigatórios', 400)
			}
			
			const passwordHash = await hashPassword(body.password)
			
			const { results } = await env.DB.prepare(
				'SELECT id, name, email, is_super_admin FROM admin_users WHERE email = ? AND password_hash = ? AND is_active = 1'
			).bind(body.email, passwordHash).all()
			
			if (!results || results.length === 0) {
				return errorResponse('Email ou senha inválidos', 401)
			}
			
			const user = results[0] as any
			
			// Criar token (base64 de email:password_hash)
			const token = btoa(`${body.email}:${passwordHash}`)
			
			return jsonResponse({
				success: true,
				token,
				user: {
					id: user.id,
					name: user.name,
					email: user.email,
					is_super_admin: user.is_super_admin === 1
				}
			})
		} catch (error) {
			console.error('Login error:', error)
			return errorResponse('Erro ao fazer login', 500)
		}
	}

	// GET /api/admin/users - Listar usuários admin (super admin ou com permissão admin_users)
	if (path === '/api/admin/users' && method === 'GET') {
		const auth = await isValidAdminUser(request, env)
		if (!auth.valid) {
			return errorResponse('Acesso negado.', 403)
		}

		// Verificar se tem permissão admin_users
		if (!auth.isSuperAdmin && auth.userId) {
			const { results: permissions } = await env.DB.prepare(
				'SELECT permission_key FROM admin_permissions WHERE admin_user_id = ? AND permission_key = ?'
			).bind(auth.userId, 'admin_users').all()

			if (!permissions || permissions.length === 0) {
				return errorResponse('Acesso negado. Você não tem permissão para gerenciar usuários CMS.', 403)
			}
		}

		try {
			const { results } = await env.DB.prepare(
				'SELECT id, name, email, is_super_admin, is_active, created_at FROM admin_users ORDER BY created_at DESC'
			).all()

			// Buscar permissões de cada usuário
			const usersWithPermissions = await Promise.all(
				(results || []).map(async (user: any) => {
					const { results: permissions } = await env.DB.prepare(
						'SELECT permission_key FROM admin_permissions WHERE admin_user_id = ?'
					).bind(user.id).all()
					
					return {
						...user,
						permissions: permissions?.map((p: any) => p.permission_key) || []
					}
				})
			)

			return jsonResponse({
				success: true,
				data: usersWithPermissions
			})
		} catch (error) {
			console.error('Error fetching admin users:', error)
			return errorResponse('Erro ao buscar usuários', 500)
		}
	}

	// POST /api/admin/users - Criar usuário admin (super admin ou com permissão admin_users)
	if (path === '/api/admin/users' && method === 'POST') {
		const auth = await isValidAdminUser(request, env)
		if (!auth.valid) {
			return errorResponse('Acesso negado.', 403)
		}

		// Verificar se tem permissão admin_users
		if (!auth.isSuperAdmin && auth.userId) {
			const { results: permissions } = await env.DB.prepare(
				'SELECT permission_key FROM admin_permissions WHERE admin_user_id = ? AND permission_key = ?'
			).bind(auth.userId, 'admin_users').all()

			if (!permissions || permissions.length === 0) {
				return errorResponse('Acesso negado. Você não tem permissão para gerenciar usuários CMS.', 403)
			}
		}

		try {
			const body = await request.json() as { 
				name: string
				email: string
				password: string
				is_super_admin?: boolean
				permissions?: string[]
				sendEmail?: boolean
			}

			if (!body.name || !body.email || !body.password) {
				return errorResponse('Nome, email e senha são obrigatórios', 400)
			}

			// Verificar se email já existe
			const { results: existing } = await env.DB.prepare(
				'SELECT id FROM admin_users WHERE email = ?'
			).bind(body.email).all()

			if (existing && existing.length > 0) {
				return errorResponse('Email já cadastrado', 400)
			}

			const passwordHash = await hashPassword(body.password)

			const { results } = await env.DB.prepare(`
				INSERT INTO admin_users (name, email, password_hash, is_super_admin)
				VALUES (?, ?, ?, ?)
				RETURNING id, name, email, is_super_admin, is_active, created_at
			`).bind(
				body.name,
				body.email,
				passwordHash,
				body.is_super_admin ? 1 : 0
			).all()

			const newUser = results?.[0] as any

			// Adicionar permissões se fornecidas
			if (newUser && body.permissions && body.permissions.length > 0) {
				for (const permission of body.permissions) {
					await env.DB.prepare(
						'INSERT INTO admin_permissions (admin_user_id, permission_key) VALUES (?, ?)'
					).bind(newUser.id, permission).run()
				}
			}

			// Enviar email com dados de acesso se solicitado
			if (body.sendEmail && newUser) {
				try {
					// Buscar configurações do site (logo e cores)
					const settings = await env.DB.prepare(
						'SELECT logo_url, site_name, primary_color, secondary_color FROM site_settings WHERE id = 1'
					).first() as any

					const logoUrl = settings?.logo_url || ''
					const siteName = settings?.site_name || 'GoPlay'
					const primaryColor = settings?.primary_color || '#f97316'
					const secondaryColor = settings?.secondary_color || '#1e293b'

					// Template de email com logo e cores personalizadas
					const emailHtml = `
<!DOCTYPE html>
<html>
<head>
	<meta charset="UTF-8">
	<meta name="viewport" content="width=device-width, initial-scale=1.0">
	<title>Dados de Acesso - ${siteName}</title>
</head>
<body style="margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; background-color: #f3f4f6;">
	<table width="100%" cellpadding="0" cellspacing="0" style="background-color: #f3f4f6; padding: 40px 20px;">
		<tr>
			<td align="center">
				<table width="600" cellpadding="0" cellspacing="0" style="background-color: #ffffff; border-radius: 8px; overflow: hidden; box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);">
					<!-- Header com logo -->
					<tr>
						<td style="background-color: ${secondaryColor}; padding: 40px 20px; text-align: center;">
							${logoUrl ? `<img src="${logoUrl}" alt="${siteName}" style="max-height: 60px; max-width: 200px;">` : `<h1 style="color: #ffffff; margin: 0; font-size: 28px;">${siteName}</h1>`}
						</td>
					</tr>
					<!-- Conteúdo -->
					<tr>
						<td style="padding: 40px 30px;">
							<h2 style="color: ${secondaryColor}; margin: 0 0 20px 0; font-size: 24px;">Bem-vindo ao CMS!</h2>
							<p style="color: #4b5563; font-size: 16px; line-height: 1.6; margin: 0 0 20px 0;">
								Olá <strong>${body.name}</strong>,
							</p>
							<p style="color: #4b5563; font-size: 16px; line-height: 1.6; margin: 0 0 30px 0;">
								Sua conta de acesso ao CMS foi criada com sucesso. Utilize os dados abaixo para fazer login:
							</p>
							<!-- Dados de acesso -->
							<table width="100%" cellpadding="0" cellspacing="0" style="background-color: #f9fafb; border-radius: 6px; padding: 20px; margin-bottom: 30px;">
								<tr>
									<td>
										<p style="color: #6b7280; font-size: 14px; margin: 0 0 8px 0;">Email:</p>
										<p style="color: ${secondaryColor}; font-size: 16px; font-weight: 600; margin: 0 0 16px 0;">${body.email}</p>
										<p style="color: #6b7280; font-size: 14px; margin: 0 0 8px 0;">Senha:</p>
										<p style="color: ${secondaryColor}; font-size: 16px; font-weight: 600; margin: 0;">${body.password}</p>
									</td>
								</tr>
							</table>
							<!-- Botão de acesso -->
							<table width="100%" cellpadding="0" cellspacing="0">
								<tr>
									<td align="center" style="padding: 20px 0;">
										<a href="${request.url.replace('api.', '').split('/api')[0]}/#/admin" style="display: inline-block; background-color: ${primaryColor}; color: #ffffff; text-decoration: none; padding: 14px 32px; border-radius: 6px; font-size: 16px; font-weight: 600;">
											Acessar CMS
										</a>
									</td>
								</tr>
							</table>
							<p style="color: #6b7280; font-size: 14px; line-height: 1.6; margin: 30px 0 0 0;">
								<strong>Importante:</strong> Por segurança, recomendamos que você altere sua senha após o primeiro acesso.
							</p>
						</td>
					</tr>
					<!-- Footer -->
					<tr>
						<td style="background-color: #f9fafb; padding: 20px 30px; text-align: center; border-top: 1px solid #e5e7eb;">
							<p style="color: #9ca3af; font-size: 12px; margin: 0;">
								© ${new Date().getFullYear()} ${siteName}. Todos os direitos reservados.
							</p>
						</td>
					</tr>
				</table>
			</td>
		</tr>
	</table>
</body>
</html>
					`

					// Enviar email via Resend API
					const resendApiKey = env.RESEND_API_KEY
					if (resendApiKey) {
						await fetch('https://api.resend.com/emails', {
							method: 'POST',
							headers: {
								'Authorization': `Bearer ${resendApiKey}`,
								'Content-Type': 'application/json'
							},
							body: JSON.stringify({
								from: `${siteName} <noreply@${request.url.split('//')[1].split('/')[0]}>`,
								to: body.email,
								subject: `Dados de Acesso ao CMS - ${siteName}`,
								html: emailHtml
							})
						})
					}
				} catch (emailError) {
					console.error('Error sending email:', emailError)
					// Não falhar a criação do usuário se o email falhar
				}
			}

			// Buscar permissões do usuário
			const { results: permissions } = await env.DB.prepare(
				'SELECT permission_key FROM admin_permissions WHERE admin_user_id = ?'
			).bind(newUser.id).all()

			return jsonResponse({
				success: true,
				data: {
					...newUser,
					permissions: permissions?.map((p: any) => p.permission_key) || []
				}
			})
		} catch (error) {
			console.error('Error creating admin user:', error)
			return errorResponse('Erro ao criar usuário', 500)
		}
	}

	// PUT /api/admin/users/:id - Atualizar usuário admin (super admin ou com permissão admin_users)
	if (path.match(/^\/api\/admin\/users\/\d+$/) && method === 'PUT') {
		const auth = await isValidAdminUser(request, env)
		if (!auth.valid) {
			return errorResponse('Acesso negado.', 403)
		}

		// Verificar se tem permissão admin_users
		if (!auth.isSuperAdmin && auth.userId) {
			const { results: permissions } = await env.DB.prepare(
				'SELECT permission_key FROM admin_permissions WHERE admin_user_id = ? AND permission_key = ?'
			).bind(auth.userId, 'admin_users').all()

			if (!permissions || permissions.length === 0) {
				return errorResponse('Acesso negado. Você não tem permissão para gerenciar usuários CMS.', 403)
			}
		}

		const id = parseInt(path.split('/').pop()!)

		try {
			const body = await request.json() as { 
				name?: string
				email?: string
				password?: string
				is_active?: boolean
				permissions?: string[]
			}

			let query = 'UPDATE admin_users SET updated_at = CURRENT_TIMESTAMP'
			const params: any[] = []

			if (body.name) {
				query += ', name = ?'
				params.push(body.name)
			}

			if (body.email) {
				query += ', email = ?'
				params.push(body.email)
			}

			if (body.password) {
				const passwordHash = await hashPassword(body.password)
				query += ', password_hash = ?'
				params.push(passwordHash)
			}

			if (body.is_active !== undefined) {
				query += ', is_active = ?'
				params.push(body.is_active ? 1 : 0)
			}

			query += ' WHERE id = ?'
			params.push(id)

			await env.DB.prepare(query).bind(...params).run()

			// Atualizar permissões se fornecidas
			if (body.permissions !== undefined) {
				// Deletar permissões antigas
				await env.DB.prepare(
					'DELETE FROM admin_permissions WHERE admin_user_id = ?'
				).bind(id).run()

				// Adicionar novas permissões
				for (const permission of body.permissions) {
					await env.DB.prepare(
						'INSERT INTO admin_permissions (admin_user_id, permission_key) VALUES (?, ?)'
					).bind(id, permission).run()
				}
			}

			const { results } = await env.DB.prepare(
				'SELECT id, name, email, is_super_admin, is_active, created_at FROM admin_users WHERE id = ?'
			).bind(id).all()

			// Buscar permissões atualizadas
			const { results: permissions } = await env.DB.prepare(
				'SELECT permission_key FROM admin_permissions WHERE admin_user_id = ?'
			).bind(id).all()

			const user = results?.[0] as any

			return jsonResponse({
				success: true,
				data: {
					...user,
					permissions: permissions?.map((p: any) => p.permission_key) || []
				}
			})
		} catch (error) {
			console.error('Error updating admin user:', error)
			return errorResponse('Erro ao atualizar usuário', 500)
		}
	}

	// DELETE /api/admin/users/:id - Deletar usuário admin (super admin ou com permissão admin_users)
	if (path.match(/^\/api\/admin\/users\/\d+$/) && method === 'DELETE') {
		const auth = await isValidAdminUser(request, env)
		if (!auth.valid) {
			return errorResponse('Acesso negado.', 403)
		}

		// Verificar se tem permissão admin_users
		if (!auth.isSuperAdmin && auth.userId) {
			const { results: permissions } = await env.DB.prepare(
				'SELECT permission_key FROM admin_permissions WHERE admin_user_id = ? AND permission_key = ?'
			).bind(auth.userId, 'admin_users').all()

			if (!permissions || permissions.length === 0) {
				return errorResponse('Acesso negado. Você não tem permissão para gerenciar usuários CMS.', 403)
			}
		}

		const id = parseInt(path.split('/').pop()!)

		try {
			await env.DB.prepare('DELETE FROM admin_users WHERE id = ?').bind(id).run()

			return successResponse('Usuário deletado com sucesso')
		} catch (error) {
			console.error('Error deleting admin user:', error)
			return errorResponse('Erro ao deletar usuário', 500)
		}
	}

	return errorResponse('Route not found', 404)
}
