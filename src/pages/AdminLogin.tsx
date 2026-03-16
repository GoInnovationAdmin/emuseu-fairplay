import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Lock } from 'lucide-react'
import { API_URL } from '../config/env'

export default function AdminLogin() {
	const [loginMode, setLoginMode] = useState<'token' | 'credentials'>('credentials')
	const [token, setToken] = useState('')
	const [email, setEmail] = useState('')
	const [password, setPassword] = useState('')
	const [error, setError] = useState('')
	const [loading, setLoading] = useState(false)
	const navigate = useNavigate()

	const handleSubmit = async (e: React.FormEvent) => {
		e.preventDefault()
		setError('')
		setLoading(true)

		try {
			if (loginMode === 'token') {
				// Login com token master
				localStorage.setItem('admin_token', token)
				navigate('/admin')
			} else {
				// Login com email/senha
				const res = await fetch(`${API_URL}/admin/login`, {
					method: 'POST',
					headers: { 'Content-Type': 'application/json' },
					body: JSON.stringify({ email, password }),
				})

				const data = await res.json()

				if (!res.ok) {
					setError(data.error || 'Email ou senha inválidos')
					setLoading(false)
					return
				}

				localStorage.setItem('admin_token', data.token)
				navigate('/admin')
			}
		} catch (err) {
			setError('Erro ao fazer login')
			setLoading(false)
		}
	}

	return (
		<div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-background to-secondary">
			<div className="w-full max-w-md">
				<div className="bg-card rounded-lg shadow-xl p-8 border border-border">
					<div className="text-center mb-8">
						<div className="inline-flex items-center justify-center w-16 h-16 bg-primary/10 rounded-full mb-4">
							<Lock size={32} className="text-primary" />
						</div>
						<h1 className="text-3xl font-bold mb-2">Admin Login</h1>
					</div>

					{/* Toggle entre modos */}
					<div className="flex gap-2 mb-6">
						<button
							type="button"
							onClick={() => setLoginMode('credentials')}
							className={`flex-1 py-2 rounded-lg text-sm font-medium transition ${
								loginMode === 'credentials'
									? 'bg-primary text-primary-foreground'
									: 'bg-muted text-muted-foreground hover:bg-muted/80'
							}`}
						>
							Email/Senha
						</button>
						<button
							type="button"
							onClick={() => setLoginMode('token')}
							className={`flex-1 py-2 rounded-lg text-sm font-medium transition ${
								loginMode === 'token'
									? 'bg-primary text-primary-foreground'
									: 'bg-muted text-muted-foreground hover:bg-muted/80'
							}`}
						>
							Token Master
						</button>
					</div>

					<form onSubmit={handleSubmit}>
						{loginMode === 'credentials' ? (
							<>
								<div className="mb-4">
									<label htmlFor="email" className="block text-sm font-medium mb-2">
										Email
									</label>
									<input
										type="email"
										id="email"
										value={email}
										onChange={(e) => setEmail(e.target.value)}
										className="w-full px-4 py-3 bg-background border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
										placeholder="seu@email.com"
										required
									/>
								</div>
								<div className="mb-6">
									<label htmlFor="password" className="block text-sm font-medium mb-2">
										Senha
									</label>
									<input
										type="password"
										id="password"
										value={password}
										onChange={(e) => setPassword(e.target.value)}
										className="w-full px-4 py-3 bg-background border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
										placeholder="••••••••"
										required
									/>
								</div>
							</>
						) : (
							<div className="mb-6">
								<label htmlFor="token" className="block text-sm font-medium mb-2">
									Token Master
								</label>
								<input
									type="password"
									id="token"
									value={token}
									onChange={(e) => setToken(e.target.value)}
									className="w-full px-4 py-3 bg-background border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
									placeholder="Digite o token master"
									required
								/>
							</div>
						)}

						{error && (
							<div className="mb-4 p-3 bg-red-500/10 border border-red-500/20 rounded-lg text-red-500 text-sm">
								{error}
							</div>
						)}

						<button
							type="submit"
							disabled={loading}
							className="w-full bg-primary hover:bg-primary/90 text-primary-foreground py-3 rounded-lg font-semibold transition disabled:opacity-50"
						>
							{loading ? 'Entrando...' : 'Entrar'}
						</button>
					</form>
				</div>
			</div>
		</div>
	)
}
