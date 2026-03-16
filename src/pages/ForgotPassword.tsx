import { useState, FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { Mail, ArrowLeft, AlertCircle, CheckCircle } from 'lucide-react'
import { useSiteSettings } from '../hooks/useSiteSettings'
import { API_URL } from '../config/env'

export default function ForgotPassword() {
    const [email, setEmail] = useState('')
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState('')
    const [success, setSuccess] = useState(false)
    // Hook necessário para carregar as variáveis CSS do tema
    useSiteSettings()

    const handleSubmit = async (e: FormEvent) => {
        e.preventDefault()
        setError('')
        setLoading(true)

        try {
            const response = await fetch(`${API_URL}/auth/forgot-password`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ email }),
            })

            const data = await response.json()

            if (!response.ok) {
                throw new Error(data.error || 'Failed to send reset email')
            }

            setSuccess(true)
        } catch (err) {
            setError(err instanceof Error ? err.message : 'An error occurred')
        } finally {
            setLoading(false)
        }
    }

    return (
        <div className="min-h-screen relative flex items-center justify-center overflow-hidden" style={{ backgroundColor: 'hsl(var(--background))' }}>
            {/* Background with gradient overlay */}
            <div className="absolute inset-0" style={{ background: 'linear-gradient(to bottom right, hsl(var(--background)), hsl(var(--header-bg)))' }}>
                <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-primary/20 via-transparent to-transparent"></div>
                <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_bottom_left,_var(--tw-gradient-stops))] from-primary/10 via-transparent to-transparent"></div>
            </div>

            {/* Animated background elements */}
            <div className="absolute inset-0 overflow-hidden">
                <div className="absolute -top-1/2 -left-1/2 w-full h-full bg-gradient-to-br from-primary/10 to-transparent rounded-full blur-3xl animate-pulse"></div>
                <div className="absolute -bottom-1/2 -right-1/2 w-full h-full bg-gradient-to-tl from-primary/10 to-transparent rounded-full blur-3xl animate-pulse delay-1000"></div>
            </div>

            {/* Card */}
            <div className="relative z-10 w-full max-w-md px-6">
                {/* Back Button */}
                <Link
                    to="/login"
                    className="inline-flex items-center gap-2 transition-colors mb-8 opacity-70 hover:opacity-100"
                    style={{ color: 'hsl(var(--body-text))' }}
                >
                    <ArrowLeft size={20} />
                    <span>Voltar para login</span>
                </Link>

                {/* Logo/Title */}
                <div className="text-center mb-8">
                    <h1 className="text-4xl font-bold mb-2 tracking-tight" style={{ color: 'hsl(var(--header-text))' }}>
                        Esqueceu sua senha?
                    </h1>
                    <p style={{ color: 'hsl(var(--body-text))', opacity: 0.7 }}>
                        Não se preocupe, enviaremos instruções para redefinir
                    </p>
                </div>

                {/* Card with glassmorphism effect */}
                <div className="backdrop-blur-xl rounded-2xl shadow-2xl border border-border/30 p-8" style={{ backgroundColor: 'hsl(var(--header-bg) / 0.8)' }}>
                    {success ? (
                        <div className="text-center space-y-6">
                            <div className="inline-flex items-center justify-center w-16 h-16 bg-green-500/20 rounded-full">
                                <CheckCircle className="text-green-500" size={32} />
                            </div>
                            <div>
                                <h3 className="text-xl font-semibold text-white mb-2">
                                    Email Enviado!
                                </h3>
                                <p className="text-gray-400 text-sm">
                                    Se existe uma conta com o email <strong className="text-white">{email}</strong>,
                                    você receberá um link para redefinir sua senha.
                                </p>
                                <p className="text-gray-500 text-xs mt-4">
                                    O link expira em 10 minutos.
                                </p>
                            </div>
                            <Link
                                to="/login"
                                className="block w-full text-white font-semibold py-3.5 rounded-lg transition-all duration-200 transform hover:scale-[1.02] active:scale-[0.98] shadow-lg text-center"
                                style={{ backgroundColor: 'hsl(var(--primary))', boxShadow: '0 10px 15px -3px hsl(var(--primary) / 0.3)' }}
                            >
                                Voltar para Login
                            </Link>
                        </div>
                    ) : (
                        <form onSubmit={handleSubmit} className="space-y-6">
                            {/* Error Message */}
                            {error && (
                                <div className="bg-red-500/10 border border-red-500/50 rounded-lg p-4 flex items-start gap-3 animate-shake">
                                    <AlertCircle className="text-red-500 flex-shrink-0 mt-0.5" size={20} />
                                    <p className="text-red-400 text-sm">{error}</p>
                                </div>
                            )}

                            {/* Email Field */}
                            <div className="space-y-2">
                                <label htmlFor="email" className="block text-sm font-medium" style={{ color: 'hsl(var(--body-text))' }}>
                                    Email
                                </label>
                                <div className="relative">
                                    <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                                        <Mail className="opacity-50" style={{ color: 'hsl(var(--body-text))' }} size={20} />
                                    </div>
                                    <input
                                        type="email"
                                        id="email"
                                        value={email}
                                        onChange={(e) => setEmail(e.target.value)}
                                        className="w-full pl-12 pr-4 py-3.5 bg-white/5 border border-border/30 rounded-lg placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all"
                                        style={{ color: 'hsl(var(--body-text))' }}
                                        placeholder="seu@email.com"
                                        required
                                        autoComplete="email"
                                    />
                                </div>
                            </div>

                            {/* Submit Button */}
                            <button
                                type="submit"
                                disabled={loading}
                                className="w-full text-white font-semibold py-3.5 rounded-lg transition-all duration-200 transform hover:scale-[1.02] active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none shadow-lg hover:brightness-110"
                                style={{ backgroundColor: 'hsl(var(--primary))', boxShadow: '0 10px 15px -3px hsl(var(--primary) / 0.3)' }}
                            >
                                {loading ? (
                                    <span className="flex items-center justify-center gap-2">
                                        <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24">
                                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                                        </svg>
                                        Enviando...
                                    </span>
                                ) : (
                                    'Enviar Link de Recuperação'
                                )}
                            </button>
                        </form>
                    )}
                </div>
            </div>
        </div>
    )
}
