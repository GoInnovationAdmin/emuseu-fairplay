import { useState, useEffect } from 'react'
import { useNavigate, useSearchParams, Link } from 'react-router-dom'
import { CheckCircle2, AlertCircle, Loader2 } from 'lucide-react'
import { useSiteSettings } from '../hooks/useSiteSettings'

const API_URL = import.meta.env.VITE_API_URL || 'https://abottsplay-api.guerra-996.workers.dev/api'

export default function VerifyEmail() {
    const [searchParams] = useSearchParams()
    const [status, setStatus] = useState<'verifying' | 'success' | 'error'>('verifying')
    const [error, setError] = useState('')
    const navigate = useNavigate()
    const { settings } = useSiteSettings()
    const token = searchParams.get('token')

    useEffect(() => {
        if (!token) {
            setStatus('error')
            setError('Token de verificação não encontrado')
            return
        }

        verifyEmail()
    }, [token])

    const verifyEmail = async () => {
        try {
            const response = await fetch(`${API_URL}/auth/verify-email`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ token }),
            })

            const data = await response.json()

            if (response.ok && data.success) {
                // Store token and user data
                localStorage.setItem('user_token', data.token)
                localStorage.setItem('user_data', JSON.stringify(data.user))

                setStatus('success')

                // Redirect to home after 3 seconds
                setTimeout(() => {
                    navigate('/')
                }, 3000)
            } else {
                setStatus('error')
                setError(data.error || 'Falha ao verificar email')
            }
        } catch (err) {
            setStatus('error')
            setError('Erro ao verificar email. Tente novamente.')
        }
    }

    return (
        <div className="min-h-screen flex items-center justify-center p-4 relative overflow-hidden bg-black">
            {/* Animated background */}
            <div className="absolute inset-0 bg-gradient-to-br from-black via-gray-900 to-red-950 opacity-50" />
            <div className="absolute inset-0">
                <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-red-600/20 rounded-full blur-3xl animate-pulse" />
                <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-red-800/20 rounded-full blur-3xl animate-pulse delay-1000" />
            </div>

            {/* Content */}
            <div className="relative w-full max-w-md">
                <div className="bg-black/40 backdrop-blur-xl rounded-2xl p-8 border border-white/10 shadow-2xl">
                    {/* Logo/Title */}
                    <div className="text-center mb-8">
                        <h1 className="text-5xl font-bold text-white mb-2 tracking-tight">
                            {settings?.site_name || 'Carregando...'}
                        </h1>
                    </div>

                    {/* Status Content */}
                    {status === 'verifying' && (
                        <div className="text-center py-8">
                            <Loader2 className="w-16 h-16 text-red-600 mx-auto mb-4 animate-spin" />
                            <h2 className="text-2xl font-semibold text-white mb-2">
                                Verificando seu email...
                            </h2>
                            <p className="text-gray-400">
                                Aguarde enquanto confirmamos sua conta
                            </p>
                        </div>
                    )}

                    {status === 'success' && (
                        <div className="text-center py-8">
                            <div className="w-16 h-16 bg-green-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
                                <CheckCircle2 className="w-10 h-10 text-green-500" />
                            </div>
                            <h2 className="text-2xl font-semibold text-white mb-2">
                                ✓ Email Verificado!
                            </h2>
                            <p className="text-gray-400 mb-6">
                                Sua conta foi ativada com sucesso. Você será redirecionado em instantes...
                            </p>
                            <div className="w-full bg-gray-800 rounded-full h-2 overflow-hidden">
                                <div className="h-full bg-gradient-to-r from-red-600 to-red-800 animate-progress" />
                            </div>
                        </div>
                    )}

                    {status === 'error' && (
                        <div className="text-center py-8">
                            <div className="w-16 h-16 bg-red-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
                                <AlertCircle className="w-10 h-10 text-red-500" />
                            </div>
                            <h2 className="text-2xl font-semibold text-white mb-2">
                                Erro na Verificação
                            </h2>
                            <p className="text-red-400 mb-6">
                                {error}
                            </p>
                            <div className="space-y-3">
                                <Link
                                    to="/login"
                                    className="block w-full px-6 py-3 bg-gradient-to-r from-red-600 to-red-800 hover:from-red-700 hover:to-red-900 text-white font-semibold rounded-lg transition-all duration-300 transform hover:scale-105"
                                >
                                    Ir para Login
                                </Link>
                                <Link
                                    to="/register"
                                    className="block w-full px-6 py-3 border border-white/20 hover:bg-white/5 text-white font-semibold rounded-lg transition-all duration-300"
                                >
                                    Criar Nova Conta
                                </Link>
                            </div>
                        </div>
                    )}
                </div>
            </div>

            <style>{`
				@keyframes progress {
					from { width: 0%; }
					to { width: 100%; }
				}
				.animate-progress {
					animation: progress 3s linear forwards;
				}
			`}</style>
        </div>
    )
}
