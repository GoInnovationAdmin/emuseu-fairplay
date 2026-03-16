import { useState, useEffect } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Plus, Edit, Trash2, Save, X, GripVertical } from 'lucide-react'
import { API_URL } from '../../config/env'

export default function MenuList() {
	const queryClient = useQueryClient()
	const [editingId, setEditingId] = useState<number | null>(null)
	const [showNew, setShowNew] = useState(false)
	const [draggedItem, setDraggedItem] = useState<number | null>(null)
	const [items, setItems] = useState<any[]>([])
	const [formData, setFormData] = useState({
		label: '',
		type: 'page' as 'category' | 'content_type' | 'custom_url' | 'page' | 'featured',
		target_id: null as number | null,
		custom_url: '',
		display_order: 0,
		is_active: true,
		hide_from_menu: false,
		thumb_format: '16:9' as '16:9' | '9:16' | 'mini-16:9' | 'story',
		randomize_order: false,
		auto_scroll: false,
		require_auth: false,
		bold: false,
		text_color: '',
	})

	const { data, isLoading } = useQuery({
		queryKey: ['admin-menu'],
		queryFn: async () => {
			const token = localStorage.getItem('admin_token')
			const res = await fetch(`${API_URL}/menu?all=true`, {
				headers: { 'Authorization': `Bearer ${token}` },
			})
			return res.json()
		},
	})

	// Sincronizar items com os dados da query
	useEffect(() => {
		if (data?.data) {
			setItems(data.data)
		}
	}, [data])

	const reorderMutation = useMutation({
		mutationFn: async (reorderedItems: any[]) => {
			const token = localStorage.getItem('admin_token')
			const items = reorderedItems.map((item, index) => ({
				id: item.id,
				display_order: index,
			}))
			
			const res = await fetch(`${API_URL}/menu/reorder`, {
				method: 'POST',
				headers: {
					'Content-Type': 'application/json',
					'Authorization': `Bearer ${token}`,
				},
				body: JSON.stringify({ items }),
			})
			
			if (!res.ok) throw new Error('Erro ao reordenar')
			return res.json()
		},
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: ['admin-menu'] })
			queryClient.invalidateQueries({ queryKey: ['menu-items'] })
		},
	})

	const { data: categories } = useQuery({
		queryKey: ['categories'],
		queryFn: async () => {
			const res = await fetch(`${API_URL}/categories`)
			return res.json()
		},
	})

	const saveMutation = useMutation({
		mutationFn: async (data: typeof formData & { id?: number }) => {
			const token = localStorage.getItem('admin_token')
			const url = data.id
				? `${API_URL}/menu/${data.id}`
				: `${API_URL}/menu`
			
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
			queryClient.invalidateQueries({ queryKey: ['admin-menu'] })
			queryClient.invalidateQueries({ queryKey: ['menu-items'] })
			setEditingId(null)
			setShowNew(false)
			resetForm()
		},
	})

	const deleteMutation = useMutation({
		mutationFn: async (id: number) => {
			const token = localStorage.getItem('admin_token')
			const res = await fetch(`${API_URL}/menu/${id}`, {
				method: 'DELETE',
				headers: { 'Authorization': `Bearer ${token}` },
			})
			return res.json()
		},
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: ['admin-menu'] })
			queryClient.invalidateQueries({ queryKey: ['menu-items'] })
		},
	})

	const resetForm = () => {
		setFormData({
			label: '',
			type: 'page',
			target_id: null,
			custom_url: '',
			display_order: 0,
			is_active: true,
			hide_from_menu: false,
			thumb_format: '16:9',
			randomize_order: false,
			auto_scroll: false,
			require_auth: false,
			bold: false,
			text_color: '',
		})
	}

	const handleEdit = (item: any) => {
		setEditingId(item.id)
		setFormData({
			label: item.label,
			type: item.type,
			target_id: item.target_id,
			custom_url: item.custom_url || '',
			display_order: item.display_order || 0,
			is_active: item.is_active,
			hide_from_menu: item.hide_from_menu || false,
			thumb_format: item.thumb_format || '16:9',
			randomize_order: item.randomize_order || false,
			auto_scroll: item.auto_scroll || false,
			require_auth: item.require_auth || false,
			bold: item.bold || false,
			text_color: item.text_color || '',
		})
	}

	const handleSave = () => {
		if (editingId) {
			saveMutation.mutate({ ...formData, id: editingId })
		} else {
			saveMutation.mutate(formData)
		}
	}

	const handleDragStart = (e: React.DragEvent, id: number) => {
		setDraggedItem(id)
		e.dataTransfer.effectAllowed = 'move'
	}

	const handleDragOver = (e: React.DragEvent, targetId: number) => {
		e.preventDefault()
		if (draggedItem === null || draggedItem === targetId) return

		const draggedIndex = items.findIndex(item => item.id === draggedItem)
		const targetIndex = items.findIndex(item => item.id === targetId)

		if (draggedIndex === -1 || targetIndex === -1) return

		const newItems = [...items]
		const [removed] = newItems.splice(draggedIndex, 1)
		newItems.splice(targetIndex, 0, removed)

		setItems(newItems)
	}

	const handleDragEnd = () => {
		if (draggedItem !== null) {
			reorderMutation.mutate(items)
		}
		setDraggedItem(null)
	}

	// Feedback visual durante reordenação
	const isReordering = reorderMutation.isPending

	if (isLoading) {
		return <div className="text-center py-20">Carregando...</div>
	}

	return (
		<div>
			<div className="flex justify-between items-center mb-6">
				<div>
					<h1 className="text-3xl font-bold">Gerenciar Menu e Trilhos</h1>
					<p className="text-muted-foreground mt-1">Configure os itens do menu de navegação e trilhos de conteúdo</p>
				</div>
				<button
					onClick={() => {
						setShowNew(true)
						resetForm()
					}}
					className="flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90"
				>
					<Plus size={20} />
					Novo Item
				</button>
			</div>

			{(showNew || editingId) && (
				<div className="bg-card p-6 rounded-lg border border-border mb-6">
					<h2 className="text-xl font-semibold mb-4">
						{editingId ? 'Editar Item do Menu' : 'Novo Item do Menu'}
					</h2>
					<div className="space-y-4">
						<div className="grid grid-cols-2 gap-4">
							<div>
								<label className="block text-sm font-medium mb-2">Texto do Menu *</label>
								<input
									type="text"
									value={formData.label}
									onChange={(e) => setFormData(prev => ({ ...prev, label: e.target.value }))}
									className="w-full px-3 py-2 bg-background border border-border rounded-lg"
									placeholder="Ex: Filmes, Séries, Ação..."
									required
								/>
							</div>

							<div>
								<label className="block text-sm font-medium mb-2">Tipo *</label>
								<select
									value={formData.type}
									onChange={(e) => setFormData(prev => ({ ...prev, type: e.target.value as any }))}
									className="w-full px-3 py-2 bg-background border border-border rounded-lg"
									disabled={formData.type === 'featured' && editingId !== null}
								>
									<option value="page">Página (Início)</option>
									<option value="content_type">Tipo de Conteúdo (Filmes, Séries, etc)</option>
									<option value="category">Categoria Específica</option>
									<option value="custom_url">URL Personalizada</option>
									<option value="featured">Destaques (Automático)</option>
								</select>
							</div>
						</div>

						{formData.type !== 'featured' && (
							<div>
								<label className="block text-sm font-medium mb-2">Formato do Thumbnail *</label>
								<select
									value={formData.thumb_format}
									onChange={(e) => setFormData(prev => ({ ...prev, thumb_format: e.target.value as '16:9' | '9:16' | 'mini-16:9' | 'story' }))}
									className="w-full px-3 py-2 bg-background border border-border rounded-lg"
								>
									<option value="16:9">16:9 (Paisagem)</option>
									<option value="mini-16:9">16:9 Mini (Paisagem Compacto)</option>
									<option value="9:16">9:16 (Retrato)</option>
									<option value="story">Redondo Story (Circular)</option>
								</select>
								<p className="text-xs text-muted-foreground mt-1">
									Define a proporção dos thumbnails neste trilho
								</p>
							</div>
						)}

						{formData.type === 'featured' && (
							<div className="bg-muted/50 p-4 rounded-lg">
								<p className="text-sm text-muted-foreground">
									<strong>Trilho Automático:</strong> Este trilho exibe automaticamente todos os conteúdos marcados como "Destaque". 
									O formato dos cards é sempre grande (large) e a posição pode ser controlada arrastando o item na lista.
								</p>
							</div>
						)}

						{formData.type === 'category' && (
							<div>
								<label className="block text-sm font-medium mb-2">Categoria *</label>
								<select
									value={formData.target_id || ''}
									onChange={(e) => setFormData(prev => ({ ...prev, target_id: Number(e.target.value) }))}
									className="w-full px-3 py-2 bg-background border border-border rounded-lg"
								>
									<option value="">Selecione uma categoria</option>
									{categories?.data?.map((cat: any) => (
										<option key={cat.id} value={cat.id}>{cat.name}</option>
									))}
								</select>
							</div>
						)}

						{formData.type === 'custom_url' && (
							<div>
								<label className="block text-sm font-medium mb-2">URL *</label>
								<input
									type="url"
									value={formData.custom_url}
									onChange={(e) => setFormData(prev => ({ ...prev, custom_url: e.target.value }))}
									className="w-full px-3 py-2 bg-background border border-border rounded-lg"
									placeholder="https://..."
								/>
							</div>
						)}

						<div className="flex flex-col gap-3">
							<label className="flex items-center gap-2 cursor-pointer">
									<input
										type="checkbox"
										checked={formData.is_active}
										onChange={(e) => setFormData(prev => ({ ...prev, is_active: e.target.checked }))}
										className="w-4 h-4"
									/>
									<span>Item Ativo</span>
								</label>
								<label className="flex items-center gap-2 cursor-pointer">
									<input
										type="checkbox"
										checked={formData.hide_from_menu}
										onChange={(e) => setFormData(prev => ({ ...prev, hide_from_menu: e.target.checked }))}
										className="w-4 h-4"
									/>
									<span>Ocultar do menu</span>
								</label>
								<label className="flex items-center gap-2 cursor-pointer">
									<input
										type="checkbox"
										checked={formData.randomize_order}
										onChange={(e) => setFormData(prev => ({ ...prev, randomize_order: e.target.checked }))}
										className="w-4 h-4"
									/>
									<span>Randomizar ordem ao carregar</span>
								</label>
								<label className="flex items-center gap-2 cursor-pointer">
									<input
										type="checkbox"
										checked={formData.auto_scroll}
										onChange={(e) => setFormData(prev => ({ ...prev, auto_scroll: e.target.checked }))}
										className="w-4 h-4"
									/>
									<span>Rolagem automática</span>
								</label>
								<label className="flex items-center gap-2 cursor-pointer">
									<input
										type="checkbox"
										checked={formData.require_auth}
										onChange={(e) => setFormData(prev => ({ ...prev, require_auth: e.target.checked }))}
										className="w-4 h-4"
									/>
									<span>Somente para usuários cadastrados</span>
								</label>
							</div>

						{/* Opções de estilo do texto (apenas se visível no menu) */}
						{!formData.hide_from_menu && (
							<div className="border-t border-border pt-4 mt-4">
								<h3 className="text-sm font-medium mb-3">Estilo do texto no menu</h3>
								<div className="flex flex-wrap items-center gap-6">
									<label className="flex items-center gap-2 cursor-pointer">
										<input
											type="checkbox"
											checked={formData.bold}
											onChange={(e) => setFormData(prev => ({ ...prev, bold: e.target.checked }))}
											className="w-4 h-4"
										/>
										<span className="font-bold">Negrito</span>
									</label>
									<div className="flex items-center gap-2">
										<label className="text-sm">Cor do texto:</label>
										<input
											type="color"
											value={formData.text_color || '#ffffff'}
											onChange={(e) => setFormData(prev => ({ ...prev, text_color: e.target.value }))}
											className="w-8 h-8 rounded cursor-pointer border border-border"
										/>
										{formData.text_color && (
											<button
												type="button"
												onClick={() => setFormData(prev => ({ ...prev, text_color: '' }))}
												className="text-xs text-muted-foreground hover:text-foreground"
											>
												Limpar
											</button>
										)}
									</div>
								</div>
								<p className="text-xs text-muted-foreground mt-2">
									Estas opções só se aplicam quando o item está visível no menu
								</p>
							</div>
						)}

					<div className="flex gap-4 pt-4">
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

			<div className="bg-card rounded-lg border border-border overflow-hidden relative">
				{isReordering && (
					<div className="absolute inset-0 bg-background/80 backdrop-blur-sm z-10 flex items-center justify-center">
						<div className="flex items-center gap-3 bg-card px-6 py-4 rounded-lg border border-border shadow-lg">
							<div className="animate-spin rounded-full h-5 w-5 border-2 border-primary border-t-transparent"></div>
							<span className="font-medium">Salvando ordem...</span>
						</div>
					</div>
				)}
				<div className="space-y-2 p-4">
					{items && items.length > 0 ? (
						items.map((item: any) => (
							<div
								key={item.id}
								className={`bg-card rounded-lg border border-border overflow-hidden flex cursor-move hover:border-primary/50 transition-all ${
									isReordering ? 'opacity-50 pointer-events-none' : ''
								}`}
								draggable={!isReordering}
								onDragStart={(e) => handleDragStart(e, item.id)}
								onDragOver={(e) => handleDragOver(e, item.id)}
								onDragEnd={handleDragEnd}
							>
								<div className="flex items-center justify-center px-3 bg-muted/30 cursor-grab active:cursor-grabbing">
									<GripVertical size={20} className="text-muted-foreground" />
								</div>
								<div className="flex-1 p-4 grid grid-cols-4 gap-4 items-center">
									<div>
										<div className="font-semibold">{item.label}</div>
										<div className="text-xs text-muted-foreground mt-1">
											{item.type === 'content_type' && 'Tipo de Conteúdo'}
											{item.type === 'category' && 'Categoria'}
											{item.type === 'custom_url' && 'URL Personalizada'}
											{item.type === 'page' && 'Página'}
										</div>
									</div>
									<div className="text-sm text-muted-foreground">
										{item.target_name || item.custom_url || '-'}
									</div>
									<div>
										<span className={`px-2 py-1 rounded text-xs ${
											item.is_active 
												? 'bg-green-500/20 text-green-500' 
												: 'bg-gray-500/20 text-gray-500'
										}`}>
											{item.is_active ? 'Ativo' : 'Inativo'}
										</span>
									</div>
									<div className="flex items-center justify-end gap-2">
										<button
											onClick={() => handleEdit(item)}
											className="p-2 hover:bg-muted rounded"
											title="Editar"
										>
											<Edit size={16} />
										</button>
										<button
											onClick={() => {
												if (confirm(`Deletar "${item.label}"?`)) {
													deleteMutation.mutate(item.id)
												}
											}}
											className="p-2 hover:bg-destructive/20 text-destructive rounded"
											title="Deletar"
										>
											<Trash2 size={16} />
										</button>
									</div>
								</div>
							</div>
						))
					) : (
						<div className="p-8 text-center text-muted-foreground">
							Nenhum item de menu encontrado. Clique em "Novo Item" para adicionar.
						</div>
					)}
				</div>
			</div>
		</div>
	)
}
