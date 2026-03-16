import { getCorsHeaders, errorResponse } from '../utils/cors'
import { hashPassword, isValidEmail, isValidPassword } from '../utils/auth-utils'

interface Env {
    DB: D1Database
    ADMIN_SECRET_KEY?: string
    RESEND_API_KEY?: string
}

interface User {
    email: string
    name: string
    phone: string
    company?: string
    is_active: number
    email_verified: number
    last_login_at?: string
    access_expires_at?: string
    created_at: string
    updated_at: string
}

/**
 * Verify admin token (master token ou admin user token)
 */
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

export async function handleUserRoutes(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url)
    const path = url.pathname
    const origin = request.headers.get('Origin')

    console.log('🎯 handleUserRoutes iniciado:', request.method, path)

    // Verify admin authentication for all routes
    const auth = await verifyAdminToken(request, env)
    console.log('🔐 Auth result:', auth.valid, auth.isSuperAdmin)
    if (!auth.valid) {
        console.log('❌ Auth falhou, retornando 401')
        return errorResponse('Unauthorized', 401, origin)
    }
    
    // Verificar permissão 'users' se não for super admin
    if (!auth.isSuperAdmin && auth.userId) {
        const { results: permissions } = await env.DB.prepare(
            'SELECT permission_key FROM admin_permissions WHERE admin_user_id = ? AND permission_key = ?'
        ).bind(auth.userId, 'users').all()

        if (!permissions || permissions.length === 0) {
            return errorResponse('Acesso negado. Você não tem permissão para gerenciar usuários.', 403, origin)
        }
    }

    try {
        // GET /api/users - List all users (with pagination)
        if (path === '/api/users' && request.method === 'GET') {
            const page = parseInt(url.searchParams.get('page') || '1')
            const limit = parseInt(url.searchParams.get('limit') || '50')
            const search = url.searchParams.get('search') || ''
            const offset = (page - 1) * limit

            let query = 'SELECT email, name, phone, company, is_active, email_verified, last_login_at, access_expires_at, created_at, updated_at FROM users'
            let countQuery = 'SELECT COUNT(*) as total FROM users'
            const params: string[] = []

            // Add search filter
            if (search) {
                query += ' WHERE email LIKE ? OR name LIKE ? OR phone LIKE ?'
                countQuery += ' WHERE email LIKE ? OR name LIKE ? OR phone LIKE ?'
                const searchParam = `%${search}%`
                params.push(searchParam, searchParam, searchParam)
            }

            // Add pagination
            query += ' ORDER BY created_at DESC LIMIT ? OFFSET ?'

            // Get total count
            const countResult = await env.DB.prepare(countQuery)
                .bind(...params)
                .first() as { total: number } | null

            const total = countResult?.total || 0

            // Get users
            const users = await env.DB.prepare(query)
                .bind(...params, limit, offset)
                .all()

            console.log('GET /api/users - Sample user:', JSON.stringify(users.results?.[0]))

            return new Response(
                JSON.stringify({
                    success: true,
                    data: users.results,
                    pagination: {
                        page,
                        limit,
                        total,
                        totalPages: Math.ceil(total / limit),
                    },
                }),
                {
                    status: 200,
                    headers: { ...getCorsHeaders(origin), 'Content-Type': 'application/json' },
                }
            )
        }

        // GET /api/users/:email - Get user details
        if (path.startsWith('/api/users/') && request.method === 'GET') {
            const email = decodeURIComponent(path.split('/')[3])

            const user = await env.DB.prepare(
                'SELECT email, name, phone, is_active, email_verified, created_at, updated_at FROM users WHERE email = ?'
            ).bind(email).first() as User | null

            if (!user) {
                return errorResponse('User not found', 404, origin)
            }

            return new Response(
                JSON.stringify({
                    success: true,
                    user: {
                        email: user.email,
                        name: user.name,
                        phone: user.phone,
                        is_active: Boolean(user.is_active),
                        email_verified: Boolean(user.email_verified),
                        created_at: user.created_at,
                        updated_at: user.updated_at,
                    },
                }),
                {
                    status: 200,
                    headers: { ...getCorsHeaders(origin), 'Content-Type': 'application/json' },
                }
            )
        }

        // POST /api/users - Create new user (admin)
        if (path === '/api/users' && request.method === 'POST') {
            console.log('📝 POST /api/users detectado, processando criação de usuário')
            const body = await request.json() as { 
                email: string
                name: string
                phone: string
                password: string
                company?: string
                access_expires_at?: string
                sendEmail?: boolean 
            }
            console.log('📦 Body recebido:', { ...body, password: '***' })

            // Validate input
            if (!body.email || !body.name || !body.phone || !body.password) {
                return errorResponse('All fields are required', 400, origin)
            }

            if (!isValidEmail(body.email)) {
                return errorResponse('Invalid email format', 400, origin)
            }

            if (!isValidPassword(body.password)) {
                return errorResponse('Password must be at least 8 characters', 400, origin)
            }

            // Check if user already exists
            const existingUser = await env.DB.prepare(
                'SELECT email FROM users WHERE email = ?'
            ).bind(body.email).first()

            if (existingUser) {
                return errorResponse('Email already registered', 409, origin)
            }

            // Hash password
            const passwordHash = await hashPassword(body.password)

            // Create user
            await env.DB.prepare(
                `INSERT INTO users (email, name, phone, company, password_hash, access_expires_at, is_active, email_verified, created_at, updated_at)
				VALUES (?, ?, ?, ?, ?, ?, 1, 0, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)`
            ).bind(body.email, body.name, body.phone, body.company || null, passwordHash, body.access_expires_at || null).run()

            console.log('✅ Usuário criado:', body.email, 'sendEmail:', body.sendEmail)

            // Enviar email com dados de acesso se solicitado
            if (body.sendEmail) {
                console.log('📧 Iniciando envio de email para:', body.email)
                try {
                    // Buscar configurações do site (logo, cores e Resend API)
                    const settings = await env.DB.prepare(
                        'SELECT logo_url, site_name, primary_color, secondary_color, resend_api_key, resend_from_email, resend_from_name FROM site_settings WHERE id = 1'
                    ).first() as any

                    const logoUrl = settings?.logo_url || ''
                    const siteName = settings?.site_name || 'GoPlay'
                    const primaryColor = settings?.primary_color || '#f97316'
                    const secondaryColor = settings?.secondary_color || '#1e293b'
                    const resendApiKey = settings?.resend_api_key || env.RESEND_API_KEY || ''
                    const fromEmail = settings?.resend_from_email || 'noreply@goinnovation.ai'
                    const fromName = settings?.resend_from_name || siteName
                    
                    console.log('⚙️ Configurações do site:', { siteName, logoUrl, primaryColor, secondaryColor, hasApiKey: !!resendApiKey })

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
							<h2 style="color: ${secondaryColor}; margin: 0 0 20px 0; font-size: 24px;">Bem-vindo!</h2>
							<p style="color: #4b5563; font-size: 16px; line-height: 1.6; margin: 0 0 20px 0;">
								Olá <strong>${body.name}</strong>,
							</p>
							<p style="color: #4b5563; font-size: 16px; line-height: 1.6; margin: 0 0 30px 0;">
								Sua conta foi criada com sucesso. Utilize os dados abaixo para fazer login:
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
										<a href="${request.url.replace('api.', '').split('/api')[0]}" style="display: inline-block; background-color: ${primaryColor}; color: #ffffff; text-decoration: none; padding: 14px 32px; border-radius: 6px; font-size: 16px; font-weight: 600;">
											Acessar Plataforma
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
                    if (resendApiKey) {
                        console.log('🔑 RESEND_API_KEY encontrada, enviando email...')
                        const emailPayload = {
                            from: fromName ? `${fromName} <${fromEmail}>` : fromEmail,
                            to: body.email,
                            subject: `Dados de Acesso - ${siteName}`,
                            html: emailHtml
                        }
                        console.log('📨 Payload do email:', { from: emailPayload.from, to: emailPayload.to, subject: emailPayload.subject })
                        
                        const emailResponse = await fetch('https://api.resend.com/emails', {
                            method: 'POST',
                            headers: {
                                'Authorization': `Bearer ${resendApiKey}`,
                                'Content-Type': 'application/json'
                            },
                            body: JSON.stringify(emailPayload)
                        })
                        
                        const emailResult = await emailResponse.json()
                        console.log('📬 Resposta do Resend:', { status: emailResponse.status, result: emailResult })
                        
                        if (!emailResponse.ok) {
                            console.error('❌ Erro ao enviar email:', emailResult)
                        } else {
                            console.log('✅ Email enviado com sucesso!')
                        }
                    } else {
                        console.error('❌ RESEND_API_KEY não configurada!')
                    }
                } catch (emailError) {
                    console.error('💥 Erro ao enviar email:', emailError)
                    // Não falhar a criação do usuário se o email falhar
                }
            } else {
                console.log('📭 Checkbox de envio de email não marcado')
            }

            return new Response(
                JSON.stringify({
                    success: true,
                    message: 'User created successfully',
                    user: {
                        email: body.email,
                        name: body.name,
                        phone: body.phone,
                        is_active: true,
                        email_verified: false,
                    },
                }),
                {
                    status: 201,
                    headers: { ...getCorsHeaders(origin), 'Content-Type': 'application/json' },
                }
            )
        }

        // PUT /api/users/:email - Update user data
        if (path.startsWith('/api/users/') && request.method === 'PUT') {
            const email = decodeURIComponent(path.split('/')[3])
            const body = await request.json() as { 
                name?: string
                phone?: string
                password?: string
                company?: string
                access_expires_at?: string | null
            }

            // Check if user exists
            const user = await env.DB.prepare(
                'SELECT email FROM users WHERE email = ?'
            ).bind(email).first()

            if (!user) {
                return errorResponse('User not found', 404, origin)
            }

            const updates: string[] = []
            const params: any[] = []

            if (body.name) {
                updates.push('name = ?')
                params.push(body.name)
            }

            if (body.phone) {
                updates.push('phone = ?')
                params.push(body.phone)
            }

            if (body.company !== undefined) {
                updates.push('company = ?')
                params.push(body.company || null)
            }

            if (body.access_expires_at !== undefined) {
                updates.push('access_expires_at = ?')
                params.push(body.access_expires_at || null)
            }

            if (body.password) {
                if (!isValidPassword(body.password)) {
                    return errorResponse('Password must be at least 8 characters', 400, origin)
                }
                const passwordHash = await hashPassword(body.password)
                updates.push('password_hash = ?')
                params.push(passwordHash)
            }

            if (updates.length === 0) {
                return errorResponse('No fields to update', 400, origin)
            }

            updates.push('updated_at = CURRENT_TIMESTAMP')
            params.push(email)

            await env.DB.prepare(
                `UPDATE users SET ${updates.join(', ')} WHERE email = ?`
            ).bind(...params).run()

            return new Response(
                JSON.stringify({
                    success: true,
                    message: 'User updated successfully',
                }),
                {
                    status: 200,
                    headers: { ...getCorsHeaders(origin), 'Content-Type': 'application/json' },
                }
            )
        }

        // DELETE /api/users/:email - Delete user
        if (path.startsWith('/api/users/') && request.method === 'DELETE') {
            const email = decodeURIComponent(path.split('/')[3])

            // Check if user exists
            const user = await env.DB.prepare(
                'SELECT email FROM users WHERE email = ?'
            ).bind(email).first()

            if (!user) {
                return errorResponse('User not found', 404, origin)
            }

            // Delete user (cascade will delete reset tokens)
            await env.DB.prepare(
                'DELETE FROM users WHERE email = ?'
            ).bind(email).run()

            return new Response(
                JSON.stringify({
                    success: true,
                    message: 'User deleted successfully',
                }),
                {
                    status: 200,
                    headers: { ...getCorsHeaders(origin), 'Content-Type': 'application/json' },
                }
            )
        }

        // PATCH /api/users/:email/status - Toggle user active status
        if (path.match(/\/api\/users\/[^/]+\/status$/) && request.method === 'PATCH') {
            const email = decodeURIComponent(path.split('/')[3])
            const body = await request.json() as { is_active: boolean }

            // Check if user exists
            const user = await env.DB.prepare(
                'SELECT email FROM users WHERE email = ?'
            ).bind(email).first()

            if (!user) {
                return errorResponse('User not found', 404, origin)
            }

            // Update status
            await env.DB.prepare(
                'UPDATE users SET is_active = ?, updated_at = CURRENT_TIMESTAMP WHERE email = ?'
            ).bind(body.is_active ? 1 : 0, email).run()

            return new Response(
                JSON.stringify({
                    success: true,
                    message: 'User status updated successfully',
                }),
                {
                    status: 200,
                    headers: { ...getCorsHeaders(origin), 'Content-Type': 'application/json' },
                }
            )
        }

        return new Response('Not Found', { status: 404, headers: getCorsHeaders(origin) })
    } catch (error) {
        console.error('User route error:', error)
        return errorResponse(
            error instanceof Error ? error.message : 'Internal Server Error',
            500,
            origin
        )
    }
}
