import { useState, FormEvent, useEffect } from 'react'
import { useNavigate, Link, useSearchParams } from 'react-router-dom'
import { LogIn, Mail, Lock, AlertCircle, ArrowLeft, Fingerprint } from 'lucide-react'
import { useAuth } from '../hooks/useAuth'
import { useSiteSettings } from '../hooks/useSiteSettings'
import { useWebAuthn } from '../hooks/useWebAuthn'
import { API_URL } from '../config/env'

export default function Login() {
    const [email, setEmail] = useState('')
    const [password, setPassword] = useState('')
    const [rememberMe, setRememberMe] = useState(true)
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState('')
    const navigate = useNavigate()
    const { settings, isLoading: settingsLoading } = useSiteSettings()
    const { login: authLogin, setAuthData } = useAuth()
    const { loading: webAuthnLoading, error: webAuthnError, isAvailable, authenticate, register: registerPasskey } = useWebAuthn()
    const [biometricAvailable, setBiometricAvailable] = useState(false)
    const [showPasskeyPrompt, setShowPasskeyPrompt] = useState(false)
    
    const allowRegistration = settings?.allow_registration !== 'false'
    const googleOAuthEnabled = settings?.google_oauth_enabled === 'true'
    const [searchParams] = useSearchParams()

    // Check biometric availability
    useEffect(() => {
        isAvailable().then(available => {
            setBiometricAvailable(available)
        })
    }, [])

    // Check for error from Google OAuth callback
    useEffect(() => {
        const errorParam = searchParams.get('error')
        if (errorParam) {
            const errorMessages: Record<string, string> = {
                'google_auth_failed': 'Falha na autenticação com Google. Tente novamente.',
                'no_code': 'Código de autorização não recebido.',
                'oauth_disabled': 'Login com Google está desabilitado.',
                'oauth_misconfigured': 'Login com Google não está configurado corretamente.',
                'token_exchange_failed': 'Falha ao trocar código por token.',
                'userinfo_failed': 'Falha ao obter informações do usuário.',
                'user_creation_failed': 'Falha ao criar usuário.',
                'account_inactive': 'Sua conta está inativa.',
                'access_expired': 'Acesso expirado, por favor entre em contato.',
                'callback_error': 'Erro no callback de autenticação.',
            }
            setError(errorMessages[errorParam] || 'Erro na autenticação com Google.')
        }
    }, [searchParams])

    // Display WebAuthn errors
    useEffect(() => {
        if (webAuthnError) {
            setError(webAuthnError)
        }
    }, [webAuthnError])

    const handleGoogleLogin = () => {
        // Redirect to backend Google OAuth endpoint
        window.location.href = `${API_URL}/auth/google`
    }

    const handleBiometricLogin = async () => {
        setError('')
        const result = await authenticate()
        if (result) {
            setAuthData(result.token, result.user)
            navigate('/')
        }
    }

    const handleRegisterPasskey = async () => {
        if (!email) return
        
        const success = await registerPasskey(email)
        if (success) {
            setShowPasskeyPrompt(false)
            alert('Passkey registrada com sucesso! Agora você pode usar login com biometria.')
            navigate('/')
        }
    }

    const handleSubmit = async (e: FormEvent) => {
        e.preventDefault()
        setError('')
        setLoading(true)

        try {
            await authLogin(email, password)
            
            // After successful login, offer to register passkey if biometric is available
            if (biometricAvailable) {
                setShowPasskeyPrompt(true)
            } else {
                navigate('/')
            }
        } catch (err) {
            setError(err instanceof Error ? err.message : 'An error occurred')
        } finally {
            setLoading(false)
        }
    }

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

            {/* Login Card */}
            <div className="relative z-10 w-full max-w-md px-6">
                {/* Logo/Title */}
                <div className="text-center mb-8">
                    <h1 className="text-5xl font-bold mb-2 tracking-tight" style={{ color: 'hsl(var(--header-text))' }}>
                        {settings?.site_name || 'Carregando...'}
                    </h1>
                    <p className="text-lg opacity-70" style={{ color: 'hsl(var(--body-text))' }}>Entre para continuar</p>
                </div>

                {/* Card with glassmorphism effect */}
                <div className="backdrop-blur-xl rounded-2xl shadow-2xl border border-border/30 p-8" style={{ backgroundColor: 'hsl(var(--header-bg) / 0.8)' }}>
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
                                    <Mail className="text-gray-500" size={20} />
                                </div>
                                <input
                                    type="email"
                                    id="email"
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    className="w-full pl-12 pr-4 py-3.5 bg-background/50 border border-border rounded-lg placeholder-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all"
                                    style={{ color: 'hsl(var(--body-text))' }}
                                    placeholder="seu@email.com"
                                    required
                                    autoComplete="email"
                                />
                            </div>
                        </div>

                        {/* Password Field */}
                        <div className="space-y-2">
                            <label htmlFor="password" className="block text-sm font-medium" style={{ color: 'hsl(var(--body-text))' }}>
                                Senha
                            </label>
                            <div className="relative">
                                <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                                    <Lock className="text-gray-500" size={20} />
                                </div>
                                <input
                                    type="password"
                                    id="password"
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    className="w-full pl-12 pr-4 py-3.5 bg-background/50 border border-border rounded-lg placeholder-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all"
                                    style={{ color: 'hsl(var(--body-text))' }}
                                    placeholder="••••••••"
                                    required
                                    autoComplete="current-password"
                                />
                            </div>
                        </div>

                        {/* Remember Me & Forgot Password */}
                        <div className="flex items-center justify-between">
                            <label className="flex items-center cursor-pointer group">
                                <input
                                    type="checkbox"
                                    checked={rememberMe}
                                    onChange={(e) => setRememberMe(e.target.checked)}
                                    className="w-4 h-4 rounded border-white/20 bg-white/5 text-red-600 focus:ring-2 focus:ring-red-500 focus:ring-offset-0 cursor-pointer"
                                />
                                <span className="ml-2 text-sm opacity-70 transition-colors" style={{ color: 'hsl(var(--body-text))' }}>
                                    Lembrar de mim
                                </span>
                            </label>
                            <Link
                                to="/forgot-password"
                                className="text-sm text-primary hover:opacity-80 transition-colors"
                            >
                                Esqueceu a senha?
                            </Link>
                        </div>

                        {/* Submit Button */}
                        <button
                            type="submit"
                            disabled={loading}
                            className="w-full bg-primary hover:bg-primary/90 text-primary-foreground font-semibold py-3.5 rounded-lg transition-all duration-200 transform hover:scale-[1.02] active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none shadow-lg"
                        >
                            {loading ? (
                                <span className="flex items-center justify-center gap-2">
                                    <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24">
                                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                                    </svg>
                                    Entrando...
                                </span>
                            ) : (
                                <span className="flex items-center justify-center gap-2">
                                    <LogIn size={20} />
                                    Entrar
                                </span>
                            )}
                        </button>

                        {/* Alternative Login Methods */}
                        {(googleOAuthEnabled || biometricAvailable) && (
                            <>
                                <div className="relative">
                                    <div className="absolute inset-0 flex items-center">
                                        <div className="w-full border-t border-border/30"></div>
                                    </div>
                                    <div className="relative flex justify-center text-sm">
                                        <span className="px-4 opacity-60" style={{ backgroundColor: 'hsl(var(--header-bg))', color: 'hsl(var(--body-text))' }}>ou</span>
                                    </div>
                                </div>

                                {/* Google Login Button */}
                                {googleOAuthEnabled && (
                                    <button
                                        type="button"
                                        onClick={handleGoogleLogin}
                                        className="w-full flex items-center justify-center gap-3 py-3.5 bg-white hover:bg-gray-50 text-gray-700 font-medium rounded-lg transition-all duration-200 transform hover:scale-[1.02] active:scale-[0.98] shadow-md border border-gray-200"
                                    >
                                        <svg className="w-5 h-5" viewBox="0 0 24 24">
                                            <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                                            <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                                            <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
                                            <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
                                        </svg>
                                        Entrar com Google
                                    </button>
                                )}

                                {/* Biometric Login Button */}
                                {biometricAvailable && (
                                    <button
                                        type="button"
                                        onClick={handleBiometricLogin}
                                        disabled={webAuthnLoading}
                                        className="w-full flex items-center justify-center gap-3 py-3.5 bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 text-white font-medium rounded-lg transition-all duration-200 transform hover:scale-[1.02] active:scale-[0.98] shadow-md disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none"
                                    >
                                        <Fingerprint size={20} />
                                        {webAuthnLoading ? 'Autenticando...' : 'Entrar com Biometria'}
                                    </button>
                                )}
                            </>
                        )}

                        {/* Botão Voltar */}
                        <Link
                            to="/"
                            className="flex items-center justify-center gap-2 w-full py-3 opacity-70 hover:opacity-100 transition-colors"
                            style={{ color: 'hsl(var(--body-text))' }}
                        >
                            <ArrowLeft size={18} />
                            <span>Voltar para Home</span>
                        </Link>
                    </form>

                    {/* Divider */}
                    {!settingsLoading && allowRegistration && (
                        <>
                            <div className="relative my-8">
                                <div className="absolute inset-0 flex items-center">
                                    <div className="w-full border-t border-border/30"></div>
                                </div>
                                <div className="relative flex justify-center text-sm">
                                    <span className="px-4 opacity-60" style={{ backgroundColor: 'hsl(var(--header-bg))', color: 'hsl(var(--body-text))' }}>Novo por aqui?</span>
                                </div>
                            </div>

                            {/* Sign Up Link */}
                            <Link
                                to="/register"
                                className="block w-full text-center py-3.5 border border-border/50 hover:border-border rounded-lg font-medium transition-all duration-200 hover:bg-background/20"
                                style={{ color: 'hsl(var(--body-text))' }}
                            >
                                Criar uma conta
                            </Link>
                        </>
                    )}
                </div>

                {/* Footer */}
                <p className="text-center text-sm mt-8 opacity-60" style={{ color: 'hsl(var(--body-text))' }}>
                    Ao continuar, você concorda com nossos{' '}
                    <Link to="/p/termos" className="underline hover:opacity-80" style={{ color: 'hsl(var(--body-text))' }}>
                        Termos de Uso
                    </Link>
                </p>
            </div>
        </div>
        </>
    )
}
