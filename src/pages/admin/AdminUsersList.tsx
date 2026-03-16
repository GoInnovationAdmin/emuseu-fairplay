import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Plus, Edit2, Trash2, X } from 'lucide-react'
import { API_URL } from '../../config/env'

const PERMISSIONS = [
	{ key: 'content', label: 'Conteúdo' },
	{ key: 'bulk_import', label: 'Importação em Lote' },
	{ key: 'pages', label: 'Páginas' },
	{ key: 'files', label: 'Arquivos' },
	{ key: 'banners', label: 'Banners' },
	{ key: 'hero', label: 'Destaques Hero' },
	{ key: 'menu', label: 'Menu e Trilhos' },
	{ key: 'users', label: 'Usuários' },
	{ key: 'admin_users', label: 'Usuários CMS' },
	{ key: 'translations', label: 'Traduções' },
	{ key: 'settings', label: 'Configurações' },
]

export default function AdminUsersList() {
	const queryClient = useQueryClient()
	const [showModal, setShowModal] = useState(false)
	const [editingUser, setEditingUser] = useState<any>(null)
	const [formData, setFormData] = useState({ name: '', email: '', password: '', permissions: [] as string[] })

	const { data } = useQuery({
		queryKey: ['admin-users'],
		queryFn: async () => {
			const token = localStorage.getItem('admin_token')
			const res = await fetch(`${API_URL}/admin/users`, { headers: { 'Authorization': `Bearer ${token}` } })
			return res.json()
		},
	})

	const saveMutation = useMutation({
		mutationFn: async (userData: any) => {
			const token = localStorage.getItem('admin_token')
			const url = editingUser ? `${API_URL}/admin/users/${editingUser.id}` : `${API_URL}/admin/users`
			const res = await fetch(url, {
				method: editingUser ? 'PUT' : 'POST',
				headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
				body: JSON.stringify(userData),
			})
			if (!res.ok) throw new Error('Erro')
			return res.json()
		},
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: ['admin-users'] })
			setShowModal(false)
			setEditingUser(null)
			setFormData({ name: '', email: '', password: '', permissions: [] })
		},
	})

	const deleteMutation = useMutation({
		mutationFn: async (id: number) => {
			const token = localStorage.getItem('admin_token')
			await fetch(`${API_URL}/admin/users/${id}`, { method: 'DELETE', headers: { 'Authorization': `Bearer ${token}` } })
		},
		onSuccess: () => queryClient.invalidateQueries({ queryKey: ['admin-users'] }),
	})

	const handleEdit = (user: any) => {
		setEditingUser(user)
		setFormData({ name: user.name, email: user.email, password: '', permissions: user.permissions || [] })
		setShowModal(true)
	}

	const handleSubmit = (e: React.FormEvent) => {
		e.preventDefault()
		saveMutation.mutate(formData)
	}

	const togglePermission = (key: string) => {
		setFormData(prev => ({
			...prev,
			permissions: prev.permissions.includes(key) 
				? prev.permissions.filter(p => p !== key)
				: [...prev.permissions, key]
		}))
	}

	return (
		<div className="p-6">
			<div className="flex justify-between items-center mb-6">
				<h1 className="text-3xl font-bold">Usuários CMS</h1>
				<button onClick={() => { setShowModal(true); setEditingUser(null); setFormData({ name: '', email: '', password: '', permissions: [] }) }} className="flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-lg">
					<Plus size={20} /> Novo Usuário
				</button>
			</div>

			<div className="bg-card rounded-lg border">
				<table className="w-full">
					<thead className="bg-muted">
						<tr>
							<th className="px-4 py-3 text-left">Nome</th>
							<th className="px-4 py-3 text-left">Email</th>
							<th className="px-4 py-3 text-left">Permissões</th>
							<th className="px-4 py-3 text-right">Ações</th>
						</tr>
					</thead>
					<tbody>
						{data?.data?.map((user: any) => (
							<tr key={user.id} className="border-t">
								<td className="px-4 py-3">{user.name}</td>
								<td className="px-4 py-3">{user.email}</td>
								<td className="px-4 py-3 text-sm text-muted-foreground">{user.permissions?.length || 0} permissões</td>
								<td className="px-4 py-3 text-right">
									<button onClick={() => handleEdit(user)} className="p-2 hover:bg-muted rounded mr-2"><Edit2 size={16} /></button>
									<button onClick={() => confirm('Deletar?') && deleteMutation.mutate(user.id)} className="p-2 hover:bg-red-500/20 text-red-500 rounded"><Trash2 size={16} /></button>
								</td>
							</tr>
						))}
					</tbody>
				</table>
			</div>

			{showModal && (
				<div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
					<div className="bg-card rounded-lg p-6 w-full max-w-md max-h-[90vh] overflow-y-auto">
						<div className="flex justify-between items-center mb-4">
							<h2 className="text-xl font-bold">{editingUser ? 'Editar' : 'Novo'} Usuário</h2>
							<button onClick={() => setShowModal(false)} className="p-2 hover:bg-muted rounded"><X size={20} /></button>
						</div>
						<form onSubmit={handleSubmit} className="space-y-4">
							<div>
								<label className="block text-sm font-medium mb-1">Nome</label>
								<input type="text" value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} className="w-full px-3 py-2 bg-background border rounded-lg" required />
							</div>
							<div>
								<label className="block text-sm font-medium mb-1">Email</label>
								<input type="email" value={formData.email} onChange={e => setFormData({...formData, email: e.target.value})} className="w-full px-3 py-2 bg-background border rounded-lg" required />
							</div>
							<div>
								<label className="block text-sm font-medium mb-1">Senha {editingUser && '(deixe vazio para não alterar)'}</label>
								<input type="password" value={formData.password} onChange={e => setFormData({...formData, password: e.target.value})} className="w-full px-3 py-2 bg-background border rounded-lg" required={!editingUser} />
							</div>
							<div>
								<label className="block text-sm font-medium mb-2">Permissões</label>
								<div className="space-y-2">
									{PERMISSIONS.map(perm => (
										<label key={perm.key} className="flex items-center gap-2 cursor-pointer">
											<input type="checkbox" checked={formData.permissions.includes(perm.key)} onChange={() => togglePermission(perm.key)} className="w-4 h-4" />
											<span className="text-sm">{perm.label}</span>
										</label>
									))}
								</div>
							</div>
							<div className="flex gap-2 pt-4">
								<button type="submit" disabled={saveMutation.isPending} className="flex-1 px-4 py-2 bg-primary text-primary-foreground rounded-lg disabled:opacity-50">
									{saveMutation.isPending ? 'Criando usuário...' : 'Salvar'}
								</button>
								<button type="button" onClick={() => setShowModal(false)} disabled={saveMutation.isPending} className="px-4 py-2 bg-muted rounded-lg disabled:opacity-50">Cancelar</button>
							</div>
						</form>
					</div>
				</div>
			)}
		</div>
	)
}
