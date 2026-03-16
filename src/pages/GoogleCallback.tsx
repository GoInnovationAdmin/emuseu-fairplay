import { useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { Fingerprint } from 'lucide-react'
import { useAuth } from '../hooks/useAuth'
import { useWebAuthn } from '../hooks/useWebAuthn'
import { API_URL } from '../config/env'

export default function GoogleCallback() {
	const [searchParams] = useSearchParams()
	const navigate = useNavigate()
	const { setAuthData } = useAuth()
	const { loading: webAuthnLoading, isAvailable, register: registerPasskey } = useWebAuthn()
	const [error, setError] = useState<string | null>(null)
	const [showPasskeyPrompt, setShowPasskeyPrompt] = useState(false)
	const [userEmail, setUserEmail] = useState<string>('')
	const [biometricAvailable, setBiometricAvailable] = useState(false)

	// Check biometric availability
	useEffect(() => {
		isAvailable().then(available => {
			setBiometricAvailable(available)
		})
	}, [])

	const handleRegisterPasskey = async () => {
		if (!userEmail) return
		
		const success = await registerPasskey(userEmail)
		if (success) {
			setShowPasskeyPrompt(false)
			alert('Passkey registrada com sucesso! Agora você pode usar login com biometria.')
			navigate('/')
		}
	}

	useEffect(() => {
		const token = searchParams.get('token')

		if (!token) {
			setError('Token não recebido')
			setTimeout(() => navigate('/login?error=no_token'), 2000)
			return
		}

		// Fetch user data with the token
		const fetchUserData = async () => {
			try {
				const response = await fetch(`${API_URL}/auth/me`, {
					headers: {
						'Authorization': `Bearer ${token}`,
					},
				})

				if (!response.ok) {
					throw new Error('Failed to fetch user data')
				}

				const data = await response.json()

				if (data.success && data.user) {
					// Set auth data in context and localStorage
					setAuthData(token, data.user)
					setUserEmail(data.user.email)
					
					// After successful login, offer to register passkey if biometric is available
					const bioAvailable = await isAvailable()
					if (bioAvailable) {
						setShowPasskeyPrompt(true)
					} else {
						navigate('/')
					}
				} else {
					throw new Error('Invalid response')
				}
			} catch (err) {
				console.error('Google callback error:', err)
				setError('Erro ao processar login')
				setTimeout(() => navigate('/login?error=callback_error'), 2000)
			}
		}

		fetchUserData()
	}, [searchParams, navigate, setAuthData, biometricAvailable])

	return (
		<>
			{/* Passkey Registration Modal */}
			{showPasskeyPrompt && (
				<div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
					<div className="bg-background border border-border rounded-2xl p-8 max-w-md mx-4 shadow-2xl">
						<div className="text-center space-y-4">
							<div className="w-16 h-16 mx-auto bg-gradient-to-r from-purple-600 to-blue-600 rounded-full flex items-center justify-center">
								<Fingerprint size={32} className="text-white" />
							</div>
							<h2 className="text-2xl font-bold" style={{ color: 'hsl(var(--body-text))' }}>
								Ativar Login com Biometria?
							</h2>
							<p className="text-sm opacity-80" style={{ color: 'hsl(var(--body-text))' }}>
								Configure o Touch ID para fazer login de forma rápida e segura nas próximas vezes, sem precisar digitar senha.
							</p>
							<div className="flex gap-3 pt-4">
								<button
									onClick={handleRegisterPasskey}
									disabled={webAuthnLoading}
									className="flex-1 py-3 bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 text-white font-medium rounded-lg transition-all disabled:opacity-50"
								>
									{webAuthnLoading ? 'Configurando...' : 'Sim, Ativar'}
								</button>
								<button
									onClick={() => {
										setShowPasskeyPrompt(false)
										navigate('/')
									}}
									className="flex-1 py-3 border border-border hover:bg-background/50 rounded-lg font-medium transition-all"
									style={{ color: 'hsl(var(--body-text))' }}
								>
									Agora Não
								</button>
							</div>
						</div>
					</div>
				</div>
			)}

			<div className="min-h-screen flex items-center justify-center" style={{ backgroundColor: 'hsl(var(--background))' }}>
				<div className="text-center">
					{error ? (
						<>
							<div className="text-red-500 text-xl mb-4">{error}</div>
							<p className="text-muted-foreground">Redirecionando...</p>
						</>
					) : (
						<>
							<div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
							<p className="text-lg" style={{ color: 'hsl(var(--body-text))' }}>
								Processando login com Google...
							</p>
						</>
					)}
				</div>
			</div>
		</>
	)
}
