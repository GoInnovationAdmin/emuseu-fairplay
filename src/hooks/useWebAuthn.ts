import { useState } from 'react'
import { API_URL } from '../config/env'

// Helper functions for base64url encoding/decoding
function bufferToBase64url(buffer: ArrayBuffer): string {
	const bytes = new Uint8Array(buffer)
	let binary = ''
	for (let i = 0; i < bytes.byteLength; i++) {
		binary += String.fromCharCode(bytes[i])
	}
	return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, '')
}

export function useWebAuthn() {
	const [loading, setLoading] = useState(false)
	const [error, setError] = useState('')

	const isAvailable = async (): Promise<boolean> => {
		return !!(window.PublicKeyCredential && navigator.credentials)
	}

	const register = async (email: string): Promise<boolean> => {
		setLoading(true)
		setError('')

		try {
			// Check if WebAuthn is available
			if (!await isAvailable()) {
				throw new Error('WebAuthn não está disponível neste navegador')
			}

			// Get challenge from server
			const challengeResponse = await fetch(`${API_URL}/auth/webauthn/register/challenge`, {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ email }),
			})

			if (!challengeResponse.ok) {
				const data = await challengeResponse.json()
				throw new Error(data.error || 'Failed to get challenge')
			}

			const { challenge, user } = await challengeResponse.json()

			// Create credential using WebAuthn API
			const credential = await navigator.credentials.create({
				publicKey: {
					challenge: new TextEncoder().encode(challenge),
					rp: {
						name: 'GoPlay',
						id: window.location.hostname,
					},
					user: {
						id: new TextEncoder().encode(user.id),
						name: user.id,
						displayName: user.name,
					},
					pubKeyCredParams: [
						{ alg: -7, type: 'public-key' }, // ES256
						{ alg: -257, type: 'public-key' }, // RS256
					],
					authenticatorSelection: {
						authenticatorAttachment: 'platform',
						userVerification: 'preferred',
						residentKey: 'preferred',
						requireResidentKey: false,
					},
					timeout: 60000,
					attestation: 'none',
				},
			}) as PublicKeyCredential

			if (!credential) {
				throw new Error('Falha ao criar credencial')
			}

			// Extract credential data
			const response = credential.response as AuthenticatorAttestationResponse
			const credentialId = bufferToBase64url(credential.rawId)
			const publicKey = bufferToBase64url(response.getPublicKey()!)

			// Send registration to server
			const verifyResponse = await fetch(`${API_URL}/auth/webauthn/register/verify`, {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ email, credentialId, publicKey }),
			})

			if (!verifyResponse.ok) {
				const data = await verifyResponse.json()
				throw new Error(data.error || 'Failed to verify registration')
			}

			setLoading(false)
			return true
		} catch (err) {
			let errorMessage = 'Falha ao registrar passkey'
			
			if (err instanceof Error) {
				// Map technical errors to user-friendly messages
				if (err.message.includes('timed out') || err.message.includes('not allowed')) {
					errorMessage = 'Operação cancelada ou tempo esgotado. Tente novamente.'
				} else if (err.message.includes('cancelled') || err.message.includes('abort')) {
					errorMessage = 'Registro cancelado.'
				} else if (err.message.includes('NotSupportedError')) {
					errorMessage = 'Seu dispositivo não suporta este tipo de autenticação.'
				} else if (err.message.includes('SecurityError')) {
					errorMessage = 'Erro de segurança. Certifique-se de estar usando HTTPS.'
				} else if (err.name === 'NotAllowedError') {
					errorMessage = 'Permissão negada. Certifique-se de permitir o uso de biometria.'
				} else {
					errorMessage = err.message
				}
			}
			
			setError(errorMessage)
			setLoading(false)
			return false
		}
	}

	const authenticate = async (): Promise<{ token: string; user: any } | null> => {
		setLoading(true)
		setError('')

		try {
			// Check if WebAuthn is available
			if (!await isAvailable()) {
				throw new Error('WebAuthn não está disponível neste navegador')
			}

			// Get challenge from server (without email to allow any credential)
			const challengeResponse = await fetch(`${API_URL}/auth/webauthn/login/challenge`, {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({}),
			})

			if (!challengeResponse.ok) {
				const data = await challengeResponse.json()
				throw new Error(data.error || 'Failed to get challenge')
			}

			const { challenge } = await challengeResponse.json()

			// Authenticate using WebAuthn API
			// Note: QR code appears if no passkey is registered on this device
			const assertion = await navigator.credentials.get({
				publicKey: {
					challenge: new TextEncoder().encode(challenge),
					rpId: window.location.hostname,
					userVerification: 'required',
					timeout: 60000,
				},
			}) as PublicKeyCredential

			if (!assertion) {
				throw new Error('Falha na autenticação')
			}

			const credentialId = bufferToBase64url(assertion.rawId)

			// Send authentication to server
			const verifyResponse = await fetch(`${API_URL}/auth/webauthn/login/verify`, {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ credentialId }),
			})

			if (!verifyResponse.ok) {
				const data = await verifyResponse.json()
				throw new Error(data.error || 'Failed to verify authentication')
			}

			const result = await verifyResponse.json()
			setLoading(false)
			return { token: result.token, user: result.user }
		} catch (err) {
			let errorMessage = 'Falha na autenticação'
			
			if (err instanceof Error) {
				// Map technical errors to user-friendly messages
				if (err.message.includes('timed out') || err.message.includes('not allowed')) {
					errorMessage = 'Você ainda não configurou login com biometria. Faça login com email e senha primeiro para configurar.'
				} else if (err.message.includes('cancelled') || err.message.includes('abort')) {
					errorMessage = 'Autenticação cancelada.'
				} else if (err.message.includes('NotSupportedError')) {
					errorMessage = 'Seu dispositivo não suporta login com biometria.'
				} else if (err.message.includes('SecurityError')) {
					errorMessage = 'Erro de segurança. Certifique-se de estar usando HTTPS.'
				} else if (err.name === 'NotAllowedError') {
					errorMessage = 'Você ainda não configurou login com biometria. Faça login com email e senha primeiro para configurar.'
				} else {
					errorMessage = err.message
				}
			}
			
			setError(errorMessage)
			setLoading(false)
			return null
		}
	}

	return {
		loading,
		error,
		isAvailable,
		register,
		authenticate,
	}
}
