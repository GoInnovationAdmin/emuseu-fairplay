import { createContext, useContext, useState, useEffect, ReactNode } from 'react'

const API_URL = import.meta.env.VITE_API_URL || 'https://abottsplay-api.guerra-996.workers.dev/api'

interface User {
    email: string
    name: string
    phone: string
    is_active: boolean
    email_verified: boolean
    created_at?: string
}

interface AuthContextType {
    user: User | null
    token: string | null
    isAuthenticated: boolean
    isLoading: boolean
    login: (email: string, password: string) => Promise<void>
    register: (name: string, email: string, phone: string, password: string) => Promise<void>
    logout: () => void
    refreshUser: () => Promise<void>
    setAuthData: (token: string, user: User) => void
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export function AuthProvider({ children }: { children: ReactNode }) {
    const [user, setUser] = useState<User | null>(null)
    const [token, setToken] = useState<string | null>(null)
    const [isLoading, setIsLoading] = useState(true)

    // Auto-login on mount if token exists
    useEffect(() => {
        const storedToken = localStorage.getItem('user_token')
        const storedUser = localStorage.getItem('user_data')

        if (storedToken && storedUser) {
            try {
                const userData = JSON.parse(storedUser)
                setToken(storedToken)
                setUser(userData)

                // Verify token is still valid
                verifyToken(storedToken).catch(() => {
                    // Token invalid, clear storage
                    localStorage.removeItem('user_token')
                    localStorage.removeItem('user_data')
                    setToken(null)
                    setUser(null)
                })
            } catch (error) {
                console.error('Failed to parse stored user data:', error)
                localStorage.removeItem('user_token')
                localStorage.removeItem('user_data')
            }
        }

        setIsLoading(false)
    }, [])

    const verifyToken = async (authToken: string) => {
        const response = await fetch(`${API_URL}/auth/me`, {
            headers: {
                'Authorization': `Bearer ${authToken}`,
            },
        })

        if (!response.ok) {
            throw new Error('Invalid token')
        }

        const data = await response.json()
        setUser(data.user)
        localStorage.setItem('user_data', JSON.stringify(data.user))
    }

    const login = async (email: string, password: string) => {
        const response = await fetch(`${API_URL}/auth/login`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ email, password }),
        })

        const data = await response.json()

        if (!response.ok) {
            // Mapear mensagens de erro para português amigável
            let errorMessage = data.error || 'Login failed'
            if (errorMessage.includes('Access expired')) {
                errorMessage = 'Acesso expirado, por favor entre em contato.'
            } else if (errorMessage.includes('Account is inactive')) {
                errorMessage = 'Sua conta está inativa.'
            } else if (errorMessage.includes('Invalid email or password')) {
                errorMessage = 'Email ou senha inválidos.'
            }
            throw new Error(errorMessage)
        }

        setToken(data.token)
        setUser(data.user)
        localStorage.setItem('user_token', data.token)
        localStorage.setItem('user_data', JSON.stringify(data.user))
    }

    const register = async (name: string, email: string, phone: string, password: string) => {
        const response = await fetch(`${API_URL}/auth/register`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ name, email, phone, password }),
        })

        const data = await response.json()

        if (!response.ok) {
            throw new Error(data.error || 'Registration failed')
        }

        setToken(data.token)
        setUser(data.user)
        localStorage.setItem('user_token', data.token)
        localStorage.setItem('user_data', JSON.stringify(data.user))
    }

    const logout = () => {
        setToken(null)
        setUser(null)
        localStorage.removeItem('user_token')
        localStorage.removeItem('user_data')
        // Recarregar a página para limpar o estado
        window.location.href = '/'
    }

    const refreshUser = async () => {
        if (!token) return

        try {
            await verifyToken(token)
        } catch (error) {
            logout()
        }
    }

    // Set auth data directly (used for Google OAuth callback)
    const setAuthData = (newToken: string, userData: User) => {
        setToken(newToken)
        setUser(userData)
        localStorage.setItem('user_token', newToken)
        localStorage.setItem('user_data', JSON.stringify(userData))
    }

    const value: AuthContextType = {
        user,
        token,
        isAuthenticated: !!user && !!token,
        isLoading,
        login,
        register,
        logout,
        refreshUser,
        setAuthData,
    }

    return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
    const context = useContext(AuthContext)
    if (context === undefined) {
        throw new Error('useAuth must be used within an AuthProvider')
    }
    return context
}
