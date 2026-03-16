import { useState, useEffect } from 'react'
import { Search, UserPlus, Edit2, Trash2, ToggleLeft, ToggleRight, X, Save, RefreshCw } from 'lucide-react'
import { API_URL } from '../../config/env'

interface User {
    email: string
    name: string
    phone: string
    company?: string
    is_active: boolean
    email_verified: boolean
    last_login_at?: string
    access_expires_at?: string
    created_at: string
    updated_at: string
}

export default function UserManager() {
    const [users, setUsers] = useState<User[]>([])
    const [loading, setLoading] = useState(true)
    const [search, setSearch] = useState('')
    const [page, setPage] = useState(1)
    const [totalPages, setTotalPages] = useState(1)
    const [showEditModal, setShowEditModal] = useState(false)
    const [showCreateModal, setShowCreateModal] = useState(false)
    const [editingUser, setEditingUser] = useState<User | null>(null)
    const [formData, setFormData] = useState({ name: '', email: '', phone: '', company: '', password: '', access_expires_at: '', sendEmail: false })
    const [error, setError] = useState('')

    // Função para gerar senha aleatória de 8 caracteres (sem caracteres especiais)
    const generatePassword = () => {
        const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789'
        let password = ''
        for (let i = 0; i < 8; i++) {
            password += chars.charAt(Math.floor(Math.random() * chars.length))
        }
        return password
    }

    const handleGeneratePassword = () => {
        const newPassword = generatePassword()
        setFormData(prev => ({ ...prev, password: newPassword }))
    }

    useEffect(() => {
        fetchUsers()
    }, [page, search])

    const fetchUsers = async () => {
        setLoading(true)
        try {
            const token = localStorage.getItem('admin_token')
            const params = new URLSearchParams({
                page: page.toString(),
                limit: '20',
                ...(search && { search }),
            })

            const response = await fetch(`${API_URL}/users?${params}`, {
                headers: {
                    'Authorization': `Bearer ${token}`,
                },
            })

            const data = await response.json()
            if (data.success) {
                setUsers(data.data)
                setTotalPages(data.pagination.totalPages)
            }
        } catch (error) {
            console.error('Failed to fetch users:', error)
        } finally {
            setLoading(false)
        }
    }

    const handleDelete = async (email: string) => {
        if (!confirm(`Tem certeza que deseja deletar o usuário ${email}?`)) return

        try {
            const token = localStorage.getItem('admin_token')
            const response = await fetch(`${API_URL}/users/${encodeURIComponent(email)}`, {
                method: 'DELETE',
                headers: {
                    'Authorization': `Bearer ${token}`,
                },
            })

            if (response.ok) {
                fetchUsers()
            }
        } catch (error) {
            console.error('Failed to delete user:', error)
        }
    }

    const handleToggleStatus = async (email: string, currentStatus: boolean) => {
        try {
            const token = localStorage.getItem('admin_token')
            const response = await fetch(`${API_URL}/users/${encodeURIComponent(email)}/status`, {
                method: 'PATCH',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ is_active: !currentStatus }),
            })

            if (response.ok) {
                fetchUsers()
            }
        } catch (error) {
            console.error('Failed to toggle user status:', error)
        }
    }

    const handleEdit = (user: User) => {
        setEditingUser(user)
        setFormData({ 
            name: user.name, 
            email: user.email, 
            phone: user.phone, 
            company: user.company || '', 
            password: '', 
            access_expires_at: user.access_expires_at || '', 
            sendEmail: false 
        })
        setShowEditModal(true)
    }

    const handleSaveEdit = async () => {
        if (!editingUser) return

        try {
            const token = localStorage.getItem('admin_token')
            const updateData: any = {}
            if (formData.name !== editingUser.name) updateData.name = formData.name
            if (formData.phone !== editingUser.phone) updateData.phone = formData.phone
            if (formData.company !== (editingUser.company || '')) updateData.company = formData.company || null
            if (formData.access_expires_at !== (editingUser.access_expires_at || '')) updateData.access_expires_at = formData.access_expires_at || null
            if (formData.password) {
                if (formData.password.length < 8) {
                    setError('A senha deve ter pelo menos 8 caracteres')
                    return
                }
                updateData.password = formData.password
            }

            if (Object.keys(updateData).length === 0) {
                setError('Nenhum campo foi alterado')
                return
            }

            const response = await fetch(`${API_URL}/users/${encodeURIComponent(editingUser.email)}`, {
                method: 'PUT',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(updateData),
            })

            if (response.ok) {
                setShowEditModal(false)
                setEditingUser(null)
                fetchUsers()
            } else {
                const data = await response.json().catch(() => null)
                setError(data?.error || `Erro ao atualizar usuário (${response.status})`)
            }
        } catch (error) {
            console.error('Failed to update user:', error)
            setError('Erro de conexão ao atualizar usuário')
        }
    }

    const handleCreate = async () => {
        setError('')
        
        // Validação no frontend
        if (!formData.name.trim()) {
            setError('Nome é obrigatório')
            return
        }
        if (!formData.email.trim()) {
            setError('Email é obrigatório')
            return
        }
        if (!formData.phone.trim()) {
            setError('Telefone é obrigatório')
            return
        }
        if (!formData.password || formData.password.length < 8) {
            setError('Senha deve ter no mínimo 8 caracteres')
            return
        }
        
        try {
            const token = localStorage.getItem('admin_token')
            console.log('📤 Enviando dados do usuário:', formData)
            const response = await fetch(`${API_URL}/users`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(formData),
            })

            const data = await response.json()
            
            if (response.ok) {
                setShowCreateModal(false)
                setFormData({ name: '', email: '', phone: '', company: '', password: '', access_expires_at: '', sendEmail: false })
                setError('')
                fetchUsers()
            } else {
                setError(data.error || 'Erro ao criar usuário')
            }
        } catch (error) {
            console.error('Failed to create user:', error)
            setError('Erro de conexão. Tente novamente.')
        }
    }

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <h2 className="text-2xl font-bold">Gerenciar Usuários</h2>
                <button
                    onClick={() => {
                        setFormData({ name: '', email: '', phone: '', company: '', password: '', access_expires_at: '', sendEmail: false })
                        setShowCreateModal(true)
                    }}
                    className="flex items-center gap-2 bg-primary hover:bg-primary/90 text-primary-foreground px-4 py-2 rounded-lg transition"
                >
                    <UserPlus size={20} />
                    Novo Usuário
                </button>
            </div>

            {/* Search */}
            <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={20} />
                <input
                    type="text"
                    value={search}
                    onChange={(e) => {
                        setSearch(e.target.value)
                        setPage(1)
                    }}
                    placeholder="Buscar por email, nome ou telefone..."
                    className="w-full pl-10 pr-4 py-2 bg-card border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                />
            </div>

            {/* Users Table */}
            <div className="bg-card rounded-lg border border-border overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full">
                        <thead className="bg-muted">
                            <tr>
                                <th className="px-4 py-3 text-left text-sm font-medium">Email</th>
                                <th className="px-4 py-3 text-left text-sm font-medium">Nome</th>
                                <th className="px-4 py-3 text-left text-sm font-medium">Telefone</th>
                                <th className="px-4 py-3 text-left text-sm font-medium">Status</th>
                                <th className="px-4 py-3 text-left text-sm font-medium">Último Login</th>
                                <th className="px-4 py-3 text-left text-sm font-medium">Cadastro</th>
                                <th className="px-4 py-3 text-right text-sm font-medium">Ações</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-border">
                            {loading ? (
                                <tr>
                                    <td colSpan={7} className="px-4 py-8 text-center text-muted-foreground">
                                        Carregando...
                                    </td>
                                </tr>
                            ) : users.length === 0 ? (
                                <tr>
                                    <td colSpan={7} className="px-4 py-8 text-center text-muted-foreground">
                                        Nenhum usuário encontrado
                                    </td>
                                </tr>
                            ) : (
                                users.map((user) => (
                                    <tr key={user.email} className="hover:bg-muted/50">
                                        <td className="px-4 py-3 text-sm">{user.email}</td>
                                        <td className="px-4 py-3 text-sm">{user.name}</td>
                                        <td className="px-4 py-3 text-sm">{user.phone}</td>
                                        <td className="px-4 py-3 text-sm">
                                            {(() => {
                                                const isExpired = user.access_expires_at && new Date(user.access_expires_at) < new Date()
                                                if (isExpired) {
                                                    return (
                                                        <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-red-500/10 text-red-500">
                                                            Expirado
                                                        </span>
                                                    )
                                                }
                                                return (
                                                    <span
                                                        className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${user.is_active
                                                                ? 'bg-green-500/10 text-green-500'
                                                                : 'bg-red-500/10 text-red-500'
                                                            }`}
                                                    >
                                                        {user.is_active ? 'Ativo' : 'Inativo'}
                                                    </span>
                                                )
                                            })()}
                                        </td>
                                        <td className="px-4 py-3 text-sm text-muted-foreground">
                                            {user.last_login_at ? new Date(user.last_login_at).toLocaleDateString('pt-BR') : '-'}
                                        </td>
                                        <td className="px-4 py-3 text-sm text-muted-foreground">
                                            {new Date(user.created_at).toLocaleDateString('pt-BR')}
                                        </td>
                                        <td className="px-4 py-3 text-sm">
                                            <div className="flex items-center justify-end gap-2">
                                                <button
                                                    onClick={() => handleEdit(user)}
                                                    className="p-2 hover:bg-muted rounded-lg transition"
                                                    title="Editar"
                                                >
                                                    <Edit2 size={16} />
                                                </button>
                                                <button
                                                    onClick={() => handleToggleStatus(user.email, user.is_active)}
                                                    className="p-2 hover:bg-muted rounded-lg transition"
                                                    title={user.is_active ? 'Desativar' : 'Ativar'}
                                                >
                                                    {user.is_active ? <ToggleRight size={16} /> : <ToggleLeft size={16} />}
                                                </button>
                                                <button
                                                    onClick={() => handleDelete(user.email)}
                                                    className="p-2 hover:bg-red-500/10 text-red-500 rounded-lg transition"
                                                    title="Deletar"
                                                >
                                                    <Trash2 size={16} />
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
                <div className="flex items-center justify-center gap-2">
                    <button
                        onClick={() => setPage(p => Math.max(1, p - 1))}
                        disabled={page === 1}
                        className="px-4 py-2 bg-card border border-border rounded-lg hover:bg-muted disabled:opacity-50 disabled:cursor-not-allowed transition"
                    >
                        Anterior
                    </button>
                    <span className="px-4 py-2">
                        Página {page} de {totalPages}
                    </span>
                    <button
                        onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                        disabled={page === totalPages}
                        className="px-4 py-2 bg-card border border-border rounded-lg hover:bg-muted disabled:opacity-50 disabled:cursor-not-allowed transition"
                    >
                        Próxima
                    </button>
                </div>
            )}

            {/* Edit Modal */}
            {showEditModal && editingUser && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
                    <div className="bg-card rounded-lg border border-border p-6 w-full max-w-md">
                        <div className="flex items-center justify-between mb-4">
                            <h3 className="text-lg font-semibold">Editar Usuário</h3>
                            <button onClick={() => setShowEditModal(false)} className="p-2 hover:bg-muted rounded-lg">
                                <X size={20} />
                            </button>
                        </div>
                        <div className="space-y-4">
                            <div>
                                <label className="block text-sm font-medium mb-1">Email</label>
                                <input
                                    type="email"
                                    value={formData.email}
                                    disabled
                                    className="w-full px-3 py-2 bg-muted border border-border rounded-lg opacity-50 cursor-not-allowed"
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium mb-1">Nome</label>
                                <input
                                    type="text"
                                    value={formData.name}
                                    onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                                    className="w-full px-3 py-2 bg-background border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium mb-1">Telefone</label>
                                <input
                                    type="tel"
                                    value={formData.phone}
                                    onChange={(e) => setFormData(prev => ({ ...prev, phone: e.target.value }))}
                                    className="w-full px-3 py-2 bg-background border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium mb-1">Empresa (opcional)</label>
                                <input
                                    type="text"
                                    value={formData.company}
                                    onChange={(e) => setFormData(prev => ({ ...prev, company: e.target.value }))}
                                    className="w-full px-3 py-2 bg-background border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium mb-1">Acesso Expira Em (opcional)</label>
                                <input
                                    type="date"
                                    value={formData.access_expires_at}
                                    onChange={(e) => setFormData(prev => ({ ...prev, access_expires_at: e.target.value }))}
                                    className="w-full px-3 py-2 bg-background border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                                />
                                <p className="text-xs text-muted-foreground mt-1">Deixe vazio para nunca expirar</p>
                            </div>
                            <div>
                                <label className="block text-sm font-medium mb-1">Nova Senha (opcional)</label>
                                <input
                                    type="password"
                                    value={formData.password}
                                    onChange={(e) => setFormData(prev => ({ ...prev, password: e.target.value }))}
                                    placeholder="Deixe em branco para não alterar"
                                    className="w-full px-3 py-2 bg-background border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                                />
                            </div>
                            <div className="flex gap-2 pt-4">
                                <button
                                    onClick={handleSaveEdit}
                                    className="flex-1 flex items-center justify-center gap-2 bg-primary hover:bg-primary/90 text-primary-foreground px-4 py-2 rounded-lg transition"
                                >
                                    <Save size={20} />
                                    Salvar
                                </button>
                                <button
                                    onClick={() => setShowEditModal(false)}
                                    className="flex-1 bg-muted hover:bg-muted/80 px-4 py-2 rounded-lg transition"
                                >
                                    Cancelar
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Create Modal */}
            {showCreateModal && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
                    <div className="bg-card rounded-lg border border-border p-6 w-full max-w-md">
                        <div className="flex items-center justify-between mb-4">
                            <h3 className="text-lg font-semibold">Novo Usuário</h3>
                            <button onClick={() => { setShowCreateModal(false); setError('') }} className="p-2 hover:bg-muted rounded-lg">
                                <X size={20} />
                            </button>
                        </div>
                        <div className="space-y-4">
                            {error && (
                                <div className="p-3 bg-destructive/10 border border-destructive/20 rounded-lg text-destructive text-sm">
                                    {error}
                                </div>
                            )}
                            <div>
                                <label className="block text-sm font-medium mb-1">Nome *</label>
                                <input
                                    type="text"
                                    value={formData.name}
                                    onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                                    className="w-full px-3 py-2 bg-background border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                                    required
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium mb-1">Email *</label>
                                <input
                                    type="email"
                                    value={formData.email}
                                    onChange={(e) => setFormData(prev => ({ ...prev, email: e.target.value }))}
                                    className="w-full px-3 py-2 bg-background border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                                    required
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium mb-1">Telefone *</label>
                                <input
                                    type="tel"
                                    value={formData.phone}
                                    onChange={(e) => setFormData(prev => ({ ...prev, phone: e.target.value }))}
                                    className="w-full px-3 py-2 bg-background border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                                    required
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium mb-1">Empresa (opcional)</label>
                                <input
                                    type="text"
                                    value={formData.company}
                                    onChange={(e) => setFormData(prev => ({ ...prev, company: e.target.value }))}
                                    className="w-full px-3 py-2 bg-background border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium mb-1">Acesso Expira Em (opcional)</label>
                                <input
                                    type="date"
                                    value={formData.access_expires_at}
                                    onChange={(e) => setFormData(prev => ({ ...prev, access_expires_at: e.target.value }))}
                                    className="w-full px-3 py-2 bg-background border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                                />
                                <p className="text-xs text-muted-foreground mt-1">Deixe vazio para nunca expirar</p>
                            </div>
                            <div>
                                <label className="block text-sm font-medium mb-1">Senha *</label>
                                <div className="flex gap-2">
                                    <input
                                        type="password"
                                        value={formData.password}
                                        onChange={(e) => setFormData(prev => ({ ...prev, password: e.target.value }))}
                                        placeholder="Mínimo 8 caracteres"
                                        className="flex-1 px-3 py-2 bg-background border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                                        required
                                    />
                                    <button
                                        type="button"
                                        onClick={handleGeneratePassword}
                                        className="px-3 py-2 bg-muted hover:bg-muted/80 border border-border rounded-lg transition flex items-center gap-2"
                                        title="Gerar senha aleatória"
                                    >
                                        <RefreshCw size={16} />
                                        Gerar Senha
                                    </button>
                                </div>
                            </div>
                            <div>
                                <label className="flex items-center gap-2 cursor-pointer">
                                    <input
                                        type="checkbox"
                                        checked={formData.sendEmail}
                                        onChange={(e) => setFormData(prev => ({ ...prev, sendEmail: e.target.checked }))}
                                        className="w-4 h-4"
                                    />
                                    <span className="text-sm">Enviar dados de acesso por email</span>
                                </label>
                            </div>
                            <div className="flex gap-2 pt-4">
                                <button
                                    onClick={handleCreate}
                                    className="flex-1 flex items-center justify-center gap-2 bg-primary hover:bg-primary/90 text-primary-foreground px-4 py-2 rounded-lg transition"
                                >
                                    <UserPlus size={20} />
                                    Criar
                                </button>
                                <button
                                    onClick={() => setShowCreateModal(false)}
                                    className="flex-1 bg-muted hover:bg-muted/80 px-4 py-2 rounded-lg transition"
                                >
                                    Cancelar
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    )
}
