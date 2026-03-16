import * as bcrypt from 'bcryptjs'

const SALT_ROUNDS = 10

/**
 * Hash a password using bcrypt
 */
export async function hashPassword(password: string): Promise<string> {
    return bcrypt.hash(password, SALT_ROUNDS)
}

/**
 * Verify a password against a hash
 */
export async function verifyPassword(password: string, hash: string): Promise<boolean> {
    return bcrypt.compare(password, hash)
}

/**
 * Generate a JWT token for a user
 * Token expires in 6 months (180 days)
 */
export async function generateJWT(email: string, secret: string): Promise<string> {
    const payload = {
        email,
        iat: Math.floor(Date.now() / 1000),
        exp: Math.floor(Date.now() / 1000) + (180 * 24 * 60 * 60), // 180 days
    }

    const encoder = new TextEncoder()
    const header = btoa(JSON.stringify({ alg: 'HS256', typ: 'JWT' }))
    const body = btoa(JSON.stringify(payload))
    const data = encoder.encode(`${header}.${body}`)

    // Import secret key
    const key = await crypto.subtle.importKey(
        'raw',
        encoder.encode(secret),
        { name: 'HMAC', hash: 'SHA-256' },
        false,
        ['sign']
    )

    // Sign the data
    const signatureBuffer = await crypto.subtle.sign('HMAC', key, data)
    const signature = btoa(String.fromCharCode(...new Uint8Array(signatureBuffer)))
        .replace(/\+/g, '-')
        .replace(/\//g, '_')
        .replace(/=/g, '')

    return `${header}.${body}.${signature}`
}

/**
 * Verify and decode a JWT token
 */
export async function verifyJWT(token: string, secret: string): Promise<{ email: string } | null> {
    try {
        const [header, body, signature] = token.split('.')

        const encoder = new TextEncoder()
        const data = encoder.encode(`${header}.${body}`)

        // Import secret key
        const key = await crypto.subtle.importKey(
            'raw',
            encoder.encode(secret),
            { name: 'HMAC', hash: 'SHA-256' },
            false,
            ['verify']
        )

        // Decode signature
        const signatureBuffer = Uint8Array.from(
            atob(signature.replace(/-/g, '+').replace(/_/g, '/')),
            c => c.charCodeAt(0)
        )

        // Verify signature
        const isValid = await crypto.subtle.verify('HMAC', key, signatureBuffer, data)

        if (!isValid) {
            return null
        }

        // Decode payload
        const payload = JSON.parse(atob(body))

        // Check expiration
        if (payload.exp && payload.exp < Math.floor(Date.now() / 1000)) {
            return null
        }

        return { email: payload.email }
    } catch {
        return null
    }
}

/**
 * Generate a secure random token for password reset
 */
export function generateResetToken(): string {
    const array = new Uint8Array(32)
    crypto.getRandomValues(array)
    return Array.from(array, byte => byte.toString(16).padStart(2, '0')).join('')
}

/**
 * Extract JWT token from Authorization header
 */
export function extractToken(request: Request): string | null {
    const authHeader = request.headers.get('Authorization')
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return null
    }
    return authHeader.substring(7)
}

/**
 * Validate email format
 */
export function isValidEmail(email: string): boolean {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    return emailRegex.test(email)
}

/**
 * Validate password strength
 * At least 8 characters
 */
export function isValidPassword(password: string): boolean {
    return password.length >= 8
}
