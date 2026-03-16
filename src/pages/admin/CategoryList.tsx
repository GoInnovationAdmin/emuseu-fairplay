import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Plus, Edit, Trash2, Save, X } from 'lucide-react'
import FileUpload from '../../components/admin/FileUpload'
import { uploadFile } from '../../lib/upload'
import { API_URL } from '../../config/env'


export default function CategoryList() {
	const queryClient = useQueryClient()
	const [editingId, setEditingId] = useState<number | null>(null)
	const [showNew, setShowNew] = useState(false)
	const [formData, setFormData] = useState({
		name: '',
		slug: '',
		description: '',
		image_url: '',
		display_order: 0,
	})

	const { data, isLoading } = useQuery({
		queryKey: ['admin-categories'],
		queryFn: async () => {
			const res = await fetch(`${API_URL}/categories`)
			return res.json()
		},
	})

	const saveMutation = useMutation({
		mutationFn: async (data: typeof formData & { id?: number }) => {
			const token = localStorage.getItem('admin_token')
			const url = data.id
				? `${API_URL}/categories/${data.id}`
				: `${API_URL}/categories`
			
			const res = await fetch(url, {
				method: data.id ? 'PUT' : 'POST',
				headers: {
					'Content-Type': 'application/json',
					'Authorization': `Bearer ${token}`,
				},
				body: JSON.stringify(data),
			})
			
			if (!res.ok) throw new Error('Erro ao salvar')
			return res.json()
		},
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: ['admin-categories'] })
			setEditingId(null)
			setShowNew(false)
			resetForm()
		},
	})

	const deleteMutation = useMutation({
		mutationFn: async (id: number) => {
			const token = localStorage.getItem('admin_token')
			const res = await fetch(`${API_URL}/categories/${id}`, {
				method: 'DELETE',
				headers: { 'Authorization': `Bearer ${token}` },
			})
			return res.json()
		},
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: ['admin-categories'] })
		},
	})

	const resetForm = () => {
		setFormData({
			name: '',
			slug: '',
			description: '',
			image_url: '',
			display_order: 0,
		})
	}

	const handleEdit = (category: any) => {
		setEditingId(category.id)
		setFormData({
			name: category.name,
			slug: category.slug,
			description: category.description || '',
			image_url: category.image_url || '',
			display_order: category.display_order || 0,
		})
	}

	const handleSave = () => {
		if (editingId) {
			saveMutation.mutate({ ...formData, id: editingId })
		} else {
			saveMutation.mutate(formData)
		}
	}

	const generateSlug = (name: string) => {
		return name
			.toLowerCase()
			.normalize('NFD')
			.replace(/[\u0300-\u036f]/g, '')
			.replace(/[^a-z0-9]+/g, '-')
			.replace(/(^-|-$)/g, '')
	}

	if (isLoading) {
		return <div className="text-center py-20">Carregando...</div>
	}

	return (
		<div>
			<div className="flex justify-between items-center mb-6">
				<h1 className="text-3xl font-bold">Gerenciar Categorias</h1>
				<button
					onClick={() => {
						setShowNew(true)
						resetForm()
					}}
					className="flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90"
				>
					<Plus size={20} />
					Nova Categoria
				</button>
			</div>

			{(showNew || editingId) && (
				<div className="bg-card p-6 rounded-lg border border-border mb-6">
					<h2 className="text-xl font-semibold mb-4">
						{editingId ? 'Editar Categoria' : 'Nova Categoria'}
					</h2>
					<div className="space-y-4">
						<div>
							<label className="block text-sm font-medium mb-2">Nome *</label>
							<input
								type="text"
								value={formData.name}
								onChange={(e) => setFormData(prev => ({
									...prev,
									name: e.target.value,
									slug: prev.slug || generateSlug(e.target.value)
								}))}
								className="w-full px-3 py-2 bg-background border border-border rounded-lg"
								required
							/>
						</div>

						<div>
							<label className="block text-sm font-medium mb-2">Slug *</label>
							<input
								type="text"
								value={formData.slug}
								onChange={(e) => setFormData(prev => ({ ...prev, slug: e.target.value }))}
								className="w-full px-3 py-2 bg-background border border-border rounded-lg"
								required
							/>
						</div>

						<div>
							<label className="block text-sm font-medium mb-2">Descrição</label>
							<textarea
								value={formData.description}
								onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
								className="w-full px-3 py-2 bg-background border border-border rounded-lg"
								rows={3}
							/>
						</div>

						<FileUpload
							label="Imagem da Categoria"
							accept="image/*"
							value={formData.image_url}
							onChange={(url) => setFormData(prev => ({ ...prev, image_url: url }))}
							onUpload={uploadFile}
							recommendedSize="800x450px"
							aspectRatio="16:9 (Paisagem)"
						/>

						<div className="flex gap-4">
							<button
								onClick={handleSave}
								disabled={saveMutation.isPending}
								className="flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90"
							>
								<Save size={16} />
								{saveMutation.isPending ? 'Salvando...' : 'Salvar'}
							</button>
							<button
								onClick={() => {
									setEditingId(null)
									setShowNew(false)
									resetForm()
								}}
								className="flex items-center gap-2 px-4 py-2 bg-secondary text-secondary-foreground rounded-lg hover:bg-secondary/90"
							>
								<X size={16} />
								Cancelar
							</button>
						</div>
					</div>
				</div>
			)}

			<div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
				{data?.data?.map((category: any) => (
					<div key={category.id} className="bg-card rounded-lg border border-border overflow-hidden">
						{category.image_url && (
							<img
								src={category.image_url}
								alt={category.name}
								className="w-full h-40 object-cover"
							/>
						)}
						<div className="p-4">
							<h3 className="font-semibold text-lg mb-1">{category.name}</h3>
							<p className="text-sm text-muted-foreground mb-2">{category.slug}</p>
							{category.description && (
								<p className="text-sm mb-4">{category.description}</p>
							)}
							<div className="flex gap-2">
								<button
									onClick={() => handleEdit(category)}
									className="flex-1 flex items-center justify-center gap-2 px-3 py-2 bg-secondary text-secondary-foreground rounded hover:bg-secondary/90"
								>
									<Edit size={16} />
									Editar
								</button>
								<button
									onClick={() => {
										if (confirm(`Deletar "${category.name}"?`)) {
											deleteMutation.mutate(category.id)
										}
									}}
									className="px-3 py-2 bg-destructive text-destructive-foreground rounded hover:bg-destructive/90"
								>
									<Trash2 size={16} />
								</button>
							</div>
						</div>
					</div>
				))}
			</div>

			{(!data?.data || data.data.length === 0) && !showNew && (
				<div className="text-center py-20 text-muted-foreground">
					Nenhuma categoria encontrada. Clique em "Nova Categoria" para adicionar.
				</div>
			)}
		</div>
	)
}
