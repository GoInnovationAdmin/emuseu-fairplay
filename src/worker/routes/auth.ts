import { getCorsHeaders, errorResponse } from '../utils/cors'
import {
    hashPassword,
    verifyPassword,
    generateJWT,
    verifyJWT,
    generateResetToken,
    extractToken,
    isValidEmail,
    isValidPassword,
} from '../utils/auth-utils'
import { sendPasswordResetEmail, sendEmailVerification } from '../utils/email'

interface Env {
    DB: D1Database
    JWT_SECRET?: string
    RESEND_API_KEY?: string // Fallback - prefer database config
    R2_PUBLIC_URL?: string
}

interface ResendSettings {
    resend_api_key?: string
    resend_from_email?: string
    resend_from_name?: string
}

interface User {
    email: string
    name: string
    phone: string
    company?: string
    password_hash?: string
    is_active: number
    email_verified: number
    access_expires_at?: string
    google_id?: string
    avatar_url?: string
    created_at: string
    updated_at: string
}

interface GoogleOAuthSettings {
    google_oauth_enabled?: string
    google_client_id?: string
    google_client_secret?: string
    google_redirect_uri?: string
    google_js_origin?: string
}

interface GoogleTokenResponse {
    access_token: string
    expires_in: number
    token_type: string
    scope: string
    id_token?: string
}

interface GoogleUserInfo {
    id: string
    email: string
    verified_email: boolean
    name: string
    given_name?: string
    family_name?: string
    picture?: string
}

// URLs fixas do Google OAuth
const GOOGLE_AUTH_URL = 'https://accounts.google.com/o/oauth2/auth'
const GOOGLE_TOKEN_URL = 'https://oauth2.googleapis.com/token'
const GOOGLE_USERINFO_URL = 'https://www.googleapis.com/oauth2/v2/userinfo'

export async function handleAuthRoutes(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url)
    const path = url.pathname
    const origin = request.headers.get('Origin')

    try {
        // POST /api/auth/register - User registration
        if (path === '/api/auth/register' && request.method === 'POST') {
            const body = await request.json() as { email: string; name: string; phone: string; password: string }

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
                `INSERT INTO users (email, name, phone, password_hash, is_active, email_verified, created_at, updated_at)
				VALUES (?, ?, ?, ?, 1, 0, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)`
            ).bind(body.email, body.name, body.phone, passwordHash).run()

            // Generate verification token
            const verificationToken = generateResetToken()
            const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString() // 24 hours

            // Store verification token
            await env.DB.prepare(
                `INSERT INTO email_verification_tokens (token, email, expires_at, used, created_at)
				VALUES (?, ?, ?, 0, CURRENT_TIMESTAMP)`
            ).bind(verificationToken, body.email, expiresAt).run()

            // Get site settings for email (including Resend config)
            const settingsResult = await env.DB.prepare(
                "SELECT site_name, resend_api_key, resend_from_email, resend_from_name FROM site_settings WHERE id = 1"
            ).first() as { site_name?: string } & ResendSettings | null
            const siteName = settingsResult?.site_name || 'Go Play'

            // Send verification email - prefer database config, fallback to env
            const resendApiKey = settingsResult?.resend_api_key || env.RESEND_API_KEY || ''
            const fromEmail = settingsResult?.resend_from_email || 'noreply@goinnovation.ai'
            const fromName = settingsResult?.resend_from_name || undefined
            const baseUrl = env.R2_PUBLIC_URL || 'https://play.goinnovation.ai'

            const emailResult = await sendEmailVerification(body.email, verificationToken, resendApiKey, baseUrl, siteName, fromEmail, fromName)

            if (!emailResult.success) {
                console.error('Failed to send verification email:', emailResult.error)
            }

            // Return success without auto-login (user needs to verify email first)
            return new Response(
                JSON.stringify({
                    success: true,
                    message: 'Conta criada com sucesso! Verifique seu email para ativar sua conta.',
                    email: body.email,
                    email_sent: emailResult.success,
                }),
                {
                    status: 201,
                    headers: { ...getCorsHeaders(origin), 'Content-Type': 'application/json' },
                }
            )
        }

        // POST /api/auth/login - User login
        if (path === '/api/auth/login' && request.method === 'POST') {
            const body = await request.json() as { email: string; password: string }

            // Validate input
            if (!body.email || !body.password) {
                return errorResponse('Email and password are required', 400, origin)
            }

            // Get user from database
            const user = await env.DB.prepare(
                'SELECT * FROM users WHERE email = ?'
            ).bind(body.email).first() as User | null

            if (!user) {
                return errorResponse('Invalid email or password', 401, origin)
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

            // Verify password
            const isValidPassword = await verifyPassword(body.password, user.password_hash || '')

            if (!isValidPassword) {
                return errorResponse('Invalid email or password', 401, origin)
            }

            // Update last login timestamp
            const updateResult = await env.DB.prepare(
                "UPDATE users SET last_login_at = datetime('now') WHERE email = ?"
            ).bind(user.email).run()
            console.log('Last login updated:', updateResult.success, 'for', user.email)

            // Generate JWT token
            const jwtSecret = env.JWT_SECRET || 'default-secret-change-me'
            const token = await generateJWT(user.email, jwtSecret)

            // Return user data and token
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
        }

        // POST /api/auth/forgot-password - Request password reset
        if (path === '/api/auth/forgot-password' && request.method === 'POST') {
            const body = await request.json() as { email: string }

            // Validate input
            if (!body.email) {
                return errorResponse('Email is required', 400, origin)
            }

            // Check if user exists
            const user = await env.DB.prepare(
                'SELECT email FROM users WHERE email = ?'
            ).bind(body.email).first()

            if (!user) {
                // Return success even if user doesn't exist (security best practice)
                return new Response(
                    JSON.stringify({
                        success: true,
                        message: 'If the email exists, a password reset link has been sent',
                    }),
                    {
                        status: 200,
                        headers: { ...getCorsHeaders(origin), 'Content-Type': 'application/json' },
                    }
                )
            }

            // Generate reset token
            const resetToken = generateResetToken()

            // Calculate expiration (10 minutes from now)
            const expiresAt = new Date(Date.now() + 10 * 60 * 1000).toISOString()

            // Store reset token
            await env.DB.prepare(
                `INSERT INTO password_reset_tokens (token, email, expires_at, used, created_at)
				VALUES (?, ?, ?, 0, CURRENT_TIMESTAMP)`
            ).bind(resetToken, body.email, expiresAt).run()

            // Get site settings for email (including Resend config)
            const settingsResult = await env.DB.prepare(
                "SELECT site_name, resend_api_key, resend_from_email, resend_from_name FROM site_settings WHERE id = 1"
            ).first() as { site_name?: string } & ResendSettings | null
            const siteName = settingsResult?.site_name || 'Go Play'

            // Send email - prefer database config, fallback to env
            const resendApiKey = settingsResult?.resend_api_key || env.RESEND_API_KEY || ''
            const fromEmail = settingsResult?.resend_from_email || 'noreply@goinnovation.ai'
            const fromName = settingsResult?.resend_from_name || undefined
            const baseUrl = env.R2_PUBLIC_URL || 'https://play.goinnovation.ai'

            const emailResult = await sendPasswordResetEmail(body.email, resetToken, resendApiKey, baseUrl, siteName, fromEmail, fromName)

            if (!emailResult.success) {
                console.error('Failed to send password reset email:', emailResult.error)
                // Don't expose email sending errors to user
            }

            return new Response(
                JSON.stringify({
                    success: true,
                    message: 'If the email exists, a password reset link has been sent',
                }),
                {
                    status: 200,
                    headers: { ...getCorsHeaders(origin), 'Content-Type': 'application/json' },
                }
            )
        }

        // POST /api/auth/reset-password - Reset password with token
        if (path === '/api/auth/reset-password' && request.method === 'POST') {
            const body = await request.json() as { token: string; password: string }

            // Validate input
            if (!body.token || !body.password) {
                return errorResponse('Token and password are required', 400, origin)
            }

            if (!isValidPassword(body.password)) {
                return errorResponse('Password must be at least 8 characters', 400, origin)
            }

            // Get reset token from database
            const resetToken = await env.DB.prepare(
                'SELECT * FROM password_reset_tokens WHERE token = ? AND used = 0'
            ).bind(body.token).first() as { token: string; email: string; expires_at: string; used: number } | null

            if (!resetToken) {
                return errorResponse('Invalid or expired reset token', 400, origin)
            }

            // Check if token is expired
            const expiresAt = new Date(resetToken.expires_at).getTime()
            if (expiresAt < Date.now()) {
                return errorResponse('Reset token has expired', 400, origin)
            }

            // Hash new password
            const passwordHash = await hashPassword(body.password)

            // Update user password
            await env.DB.prepare(
                'UPDATE users SET password_hash = ?, updated_at = CURRENT_TIMESTAMP WHERE email = ?'
            ).bind(passwordHash, resetToken.email).run()

            // Mark token as used
            await env.DB.prepare(
                'UPDATE password_reset_tokens SET used = 1 WHERE token = ?'
            ).bind(body.token).run()

            return new Response(
                JSON.stringify({
                    success: true,
                    message: 'Password has been reset successfully',
                }),
                {
                    status: 200,
                    headers: { ...getCorsHeaders(origin), 'Content-Type': 'application/json' },
                }
            )
        }

        // GET /api/auth/me - Get current user
        if (path === '/api/auth/me' && request.method === 'GET') {
            // Extract and verify JWT token
            const token = extractToken(request)

            if (!token) {
                return errorResponse('No token provided', 401, origin)
            }

            const jwtSecret = env.JWT_SECRET || 'default-secret-change-me'
            const decoded = await verifyJWT(token, jwtSecret)

            if (!decoded) {
                return errorResponse('Invalid or expired token', 401, origin)
            }

            // Get user from database
            const user = await env.DB.prepare(
                'SELECT email, name, phone, is_active, email_verified, created_at FROM users WHERE email = ?'
            ).bind(decoded.email).first() as User | null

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
                    },
                }),
                {
                    status: 200,
                    headers: { ...getCorsHeaders(origin), 'Content-Type': 'application/json' },
                }
            )
        }

        // POST /api/auth/verify-email - Verify email with token
        if (request.method === 'POST' && path === '/api/auth/verify-email') {
            const body = await request.json() as { token: string }

            if (!body.token) {
                return errorResponse('Token is required', 400, origin)
            }

            // Find token
            const tokenRecord = await env.DB.prepare(
                `SELECT * FROM email_verification_tokens WHERE token = ? AND used = 0`
            ).bind(body.token).first() as { token: string; email: string; expires_at: string; used: number } | null

            if (!tokenRecord) {
                return errorResponse('Invalid or expired verification token', 400, origin)
            }

            // Check if expired
            if (new Date(tokenRecord.expires_at) < new Date()) {
                return errorResponse('Verification token has expired', 400, origin)
            }

            // Mark user as verified
            await env.DB.prepare(
                `UPDATE users SET email_verified = 1, updated_at = CURRENT_TIMESTAMP WHERE email = ?`
            ).bind(tokenRecord.email).run()

            // Mark token as used
            await env.DB.prepare(
                `UPDATE email_verification_tokens SET used = 1 WHERE token = ?`
            ).bind(body.token).run()

            // Generate JWT token for auto-login
            const jwtSecret = env.JWT_SECRET || 'default-secret-change-me'
            const token = await generateJWT(tokenRecord.email, jwtSecret)

            // Get user data
            const user = await env.DB.prepare(
                `SELECT email, name, phone, is_active, email_verified, created_at FROM users WHERE email = ?`
            ).bind(tokenRecord.email).first() as User | null

            return new Response(
                JSON.stringify({
                    success: true,
                    message: 'Email verificado com sucesso!',
                    token,
                    user: {
                        email: user?.email,
                        name: user?.name,
                        phone: user?.phone,
                        is_active: Boolean(user?.is_active),
                        email_verified: true,
                    },
                }),
                {
                    status: 200,
                    headers: { ...getCorsHeaders(origin), 'Content-Type': 'application/json' },
                }
            )
        }

        // GET /api/auth/google - Initiate Google OAuth flow
        if (path === '/api/auth/google' && request.method === 'GET') {
            // Get Google OAuth settings from database
            const settings = await env.DB.prepare(
                'SELECT google_oauth_enabled, google_client_id, google_redirect_uri FROM site_settings WHERE id = 1'
            ).first() as GoogleOAuthSettings | null

            if (!settings || settings.google_oauth_enabled !== 'true') {
                return errorResponse('Google OAuth is not enabled', 400, origin)
            }

            if (!settings.google_client_id || !settings.google_redirect_uri) {
                return errorResponse('Google OAuth is not configured properly', 500, origin)
            }

            // Build Google OAuth URL
            const params = new URLSearchParams({
                client_id: settings.google_client_id,
                redirect_uri: settings.google_redirect_uri,
                response_type: 'code',
                scope: 'openid email profile',
                access_type: 'offline',
                prompt: 'select_account',
            })

            const googleAuthUrl = `${GOOGLE_AUTH_URL}?${params.toString()}`

            // Redirect to Google
            return Response.redirect(googleAuthUrl, 302)
        }

        // GET /api/auth/google/callback - Handle Google OAuth callback
        if (path === '/api/auth/google/callback' && request.method === 'GET') {
            const code = url.searchParams.get('code')
            const error = url.searchParams.get('error')

            // Get settings for redirect URL
            const settings = await env.DB.prepare(
                'SELECT google_oauth_enabled, google_client_id, google_client_secret, google_redirect_uri, google_js_origin FROM site_settings WHERE id = 1'
            ).first() as GoogleOAuthSettings | null

            const frontendUrl = settings?.google_js_origin || env.R2_PUBLIC_URL || 'https://play.goinnovation.ai'

            if (error) {
                console.error('Google OAuth error:', error)
                return Response.redirect(`${frontendUrl}/#/login?error=google_auth_failed`, 302)
            }

            if (!code) {
                return Response.redirect(`${frontendUrl}/#/login?error=no_code`, 302)
            }

            if (!settings || settings.google_oauth_enabled !== 'true') {
                return Response.redirect(`${frontendUrl}/#/login?error=oauth_disabled`, 302)
            }

            if (!settings.google_client_id || !settings.google_client_secret || !settings.google_redirect_uri) {
                return Response.redirect(`${frontendUrl}/#/login?error=oauth_misconfigured`, 302)
            }

            try {
                // Exchange code for tokens
                const tokenResponse = await fetch(GOOGLE_TOKEN_URL, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/x-www-form-urlencoded',
                    },
                    body: new URLSearchParams({
                        code,
                        client_id: settings.google_client_id,
                        client_secret: settings.google_client_secret,
                        redirect_uri: settings.google_redirect_uri,
                        grant_type: 'authorization_code',
                    }),
                })

                if (!tokenResponse.ok) {
                    const errorText = await tokenResponse.text()
                    console.error('Token exchange failed:', errorText)
                    return Response.redirect(`${frontendUrl}/#/login?error=token_exchange_failed`, 302)
                }

                const tokens = await tokenResponse.json() as GoogleTokenResponse

                // Get user info from Google
                const userInfoResponse = await fetch(GOOGLE_USERINFO_URL, {
                    headers: {
                        Authorization: `Bearer ${tokens.access_token}`,
                    },
                })

                if (!userInfoResponse.ok) {
                    console.error('Failed to get user info')
                    return Response.redirect(`${frontendUrl}/#/login?error=userinfo_failed`, 302)
                }

                const googleUser = await userInfoResponse.json() as GoogleUserInfo

                // Check if user exists by google_id or email
                let user = await env.DB.prepare(
                    'SELECT * FROM users WHERE google_id = ? OR email = ?'
                ).bind(googleUser.id, googleUser.email).first() as User | null

                if (user) {
                    // Update existing user with Google info if not already linked
                    if (!user.google_id) {
                        await env.DB.prepare(
                            'UPDATE users SET google_id = ?, avatar_url = ?, email_verified = 1, updated_at = CURRENT_TIMESTAMP WHERE email = ?'
                        ).bind(googleUser.id, googleUser.picture || null, googleUser.email).run()
                    }
                } else {
                    // Create new user (password_hash is empty string for Google OAuth users - they can't login with password)
                    await env.DB.prepare(
                        `INSERT INTO users (email, name, phone, password_hash, google_id, avatar_url, is_active, email_verified, created_at, updated_at)
                        VALUES (?, ?, '', '', ?, ?, 1, 1, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)`
                    ).bind(googleUser.email, googleUser.name, googleUser.id, googleUser.picture || null).run()

                    // Get the newly created user
                    user = await env.DB.prepare(
                        'SELECT * FROM users WHERE google_id = ?'
                    ).bind(googleUser.id).first() as User | null
                }

                if (!user) {
                    return Response.redirect(`${frontendUrl}/#/login?error=user_creation_failed`, 302)
                }

                console.log('Google OAuth: User authenticated:', user.email)
                
                // Check if user is active
                if (!user.is_active) {
                    console.log('Google OAuth: User inactive:', user.email)
                    return Response.redirect(`${frontendUrl}/#/login?error=account_inactive`, 302)
                }

                // Check if access has expired
                if (user.access_expires_at) {
                    const expiryDate = new Date(user.access_expires_at)
                    const today = new Date()
                    today.setHours(0, 0, 0, 0)
                    
                    if (expiryDate < today) {
                        console.log('Google OAuth: Access expired for:', user.email)
                        return Response.redirect(`${frontendUrl}/#/login?error=access_expired`, 302)
                    }
                }

                // Update last login timestamp
                console.log('Google OAuth: Updating last_login_at for:', user.email)
                const updateResult = await env.DB.prepare(
                    "UPDATE users SET last_login_at = datetime('now') WHERE email = ?"
                ).bind(user.email).run()
                console.log('Google OAuth: Update result:', updateResult.success, 'meta:', updateResult.meta)

                // Generate JWT token
                const jwtSecret = env.JWT_SECRET || 'default-secret-change-me'
                const token = await generateJWT(user.email, jwtSecret)

                // Redirect to frontend with token
                return Response.redirect(`${frontendUrl}/#/auth/google/callback?token=${token}`, 302)

            } catch (err) {
                console.error('Google OAuth callback error:', err)
                return Response.redirect(`${frontendUrl}/#/login?error=callback_error`, 302)
            }
        }

        // GET /api/auth/google/status - Check if Google OAuth is enabled (public)
        if (path === '/api/auth/google/status' && request.method === 'GET') {
            const settings = await env.DB.prepare(
                'SELECT google_oauth_enabled FROM site_settings WHERE id = 1'
            ).first() as { google_oauth_enabled?: string } | null

            return new Response(
                JSON.stringify({
                    success: true,
                    enabled: settings?.google_oauth_enabled === 'true',
                }),
                {
                    status: 200,
                    headers: { ...getCorsHeaders(origin), 'Content-Type': 'application/json' },
                }
            )
        }

        return new Response('Not Found', { status: 404, headers: getCorsHeaders(origin) })
    } catch (error) {
        console.error('Auth route error:', error)
        return errorResponse(
            error instanceof Error ? error.message : 'Internal Server Error',
            500,
            origin
        )
    }
}

