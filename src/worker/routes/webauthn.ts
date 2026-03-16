import { getCorsHeaders, errorResponse } from '../utils/cors'
import { generateJWT } from '../utils/auth-utils'

interface Env {
	DB: D1Database
	JWT_SECRET?: string
	R2_PUBLIC_URL?: string
}

interface WebAuthnCredential {
	id: string
	user_email: string
	credential_id: string
	credential_public_key: string
	counter: number
	created_at: string
	last_used_at?: string
}

export async function handleWebAuthnRoutes(
	request: Request,
	env: Env,
	path: string
): Promise<Response | null> {
	const origin = request.headers.get('Origin') || ''

	// POST /api/auth/webauthn/register/challenge - Generate registration challenge
	if (path === '/api/auth/webauthn/register/challenge' && request.method === 'POST') {
		try {
			const body = await request.json() as { email: string }

			if (!body.email) {
				return errorResponse('Email is required', 400, origin)
			}

			// Check if user exists
			const user = await env.DB.prepare(
				'SELECT email, name FROM users WHERE email = ?'
			).bind(body.email).first() as { email: string; name: string } | null

			if (!user) {
				return errorResponse('User not found', 404, origin)
			}

			// Generate a random challenge
			const challenge = crypto.randomUUID()

			return new Response(
				JSON.stringify({
					success: true,
					challenge,
					user: {
						id: user.email,
						name: user.name,
					},
				}),
				{
					status: 200,
					headers: { ...getCorsHeaders(origin), 'Content-Type': 'application/json' },
				}
			)
		} catch (error) {
			console.error('WebAuthn register challenge error:', error)
			return errorResponse('Failed to generate challenge', 500, origin)
		}
	}

	// POST /api/auth/webauthn/register/verify - Store credential
	if (path === '/api/auth/webauthn/register/verify' && request.method === 'POST') {
		try {
			const body = await request.json() as {
				email: string
				credentialId: string
				publicKey: string
			}

			if (!body.email || !body.credentialId || !body.publicKey) {
				return errorResponse('Missing required fields', 400, origin)
			}

			// Store credential in database
			await env.DB.prepare(
				`INSERT INTO webauthn_credentials (
					id, user_email, credential_id, credential_public_key, counter, created_at
				) VALUES (?, ?, ?, ?, ?, CURRENT_TIMESTAMP)`
			).bind(
				crypto.randomUUID(),
				body.email,
				body.credentialId,
				body.publicKey,
				0
			).run()

			return new Response(
				JSON.stringify({
					success: true,
					message: 'Passkey registered successfully',
				}),
				{
					status: 200,
					headers: { ...getCorsHeaders(origin), 'Content-Type': 'application/json' },
				}
			)
		} catch (error) {
			console.error('WebAuthn register verify error:', error)
			return errorResponse('Failed to store credential', 500, origin)
		}
	}

	// POST /api/auth/webauthn/login/challenge - Generate authentication challenge
	if (path === '/api/auth/webauthn/login/challenge' && request.method === 'POST') {
		try {
			const body = await request.json() as { email?: string }

			// Generate a random challenge
			const challenge = crypto.randomUUID()

			let credentialIds: string[] = []

			if (body.email) {
				// Get credentials for specific user
				const credentials = await env.DB.prepare(
					'SELECT credential_id FROM webauthn_credentials WHERE user_email = ?'
				).bind(body.email).all()

				credentialIds = (credentials.results || []).map((cred: any) => cred.credential_id)
			}

			return new Response(
				JSON.stringify({
					success: true,
					challenge,
					credentialIds: credentialIds.length > 0 ? credentialIds : undefined,
				}),
				{
					status: 200,
					headers: { ...getCorsHeaders(origin), 'Content-Type': 'application/json' },
				}
			)
		} catch (error) {
			console.error('WebAuthn login challenge error:', error)
			return errorResponse('Failed to generate challenge', 500, origin)
		}
	}

	// POST /api/auth/webauthn/login/verify - Verify authentication
	if (path === '/api/auth/webauthn/login/verify' && request.method === 'POST') {
		try {
			const body = await request.json() as {
				credentialId: string
			}

			if (!body.credentialId) {
				return errorResponse('Missing credential ID', 400, origin)
			}

			// Get credential from database
			const credential = await env.DB.prepare(
				'SELECT * FROM webauthn_credentials WHERE credential_id = ?'
			).bind(body.credentialId).first() as WebAuthnCredential | null

			if (!credential) {
				return errorResponse('Credential not found', 404, origin)
			}

			// Get user
			const user = await env.DB.prepare(
				'SELECT * FROM users WHERE email = ?'
			).bind(credential.user_email).first() as any

			if (!user) {
				return errorResponse('User not found', 404, origin)
			}

			// Check if user is active
			if (!user.is_active) {
				return errorResponse('Account is inactive', 403, origin)
			}

			// Check if access has expired
			if (user.access_expires_at) {
				const expiryDate = new Date(user.access_expires_at)
				const today = new Date()
				today.setHours(0, 0, 0, 0)

				if (expiryDate < today) {
					return errorResponse('Access expired. Please contact support.', 403, origin)
				}
			}

			// Update counter and last used
			const newCounter = credential.counter + 1
			await env.DB.prepare(
				'UPDATE webauthn_credentials SET counter = ?, last_used_at = CURRENT_TIMESTAMP WHERE credential_id = ?'
			).bind(newCounter, credential.credential_id).run()

			// Update last login
			await env.DB.prepare(
				"UPDATE users SET last_login_at = datetime('now') WHERE email = ?"
			).bind(user.email).run()

			// Generate JWT token
			const jwtSecret = env.JWT_SECRET || 'default-secret-change-me'
			const token = await generateJWT(user.email, jwtSecret)

			return new Response(
				JSON.stringify({
					success: true,
					token,
					user: {
						email: user.email,
						name: user.name,
						phone: user.phone,
						is_active: Boolean(user.is_active),
						email_verified: Boolean(user.email_verified),
					},
				}),
				{
					status: 200,
					headers: { ...getCorsHeaders(origin), 'Content-Type': 'application/json' },
				}
			)
		} catch (error) {
			console.error('WebAuthn login verify error:', error)
			return errorResponse('Failed to verify authentication', 500, origin)
		}
	}

	return null
}
