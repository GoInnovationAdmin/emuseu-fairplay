import { useState, useEffect } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Link, useSearchParams } from 'react-router-dom'
import { Plus, Edit, Trash2, Eye, CheckSquare, Square, Trash, FolderOpen, GripVertical, Loader2, Star } from 'lucide-react'
import { API_URL } from '../../config/env'


export default function ContentList() {
	const queryClient = useQueryClient()
	const [searchParams, setSearchParams] = useSearchParams()
	
	// Inicializar estados a partir de sessionStorage ou URL params
	const [page, setPage] = useState(() => {
		const urlPage = searchParams.get('page')
		const savedPage = sessionStorage.getItem('contentList_page')
		return urlPage ? parseInt(urlPage) : (savedPage ? parseInt(savedPage) : 1)
	})
	
	const [itemsPerPage, setItemsPerPage] = useState(() => {
		const urlLimit = searchParams.get('limit')
		const savedLimit = sessionStorage.getItem('contentList_itemsPerPage')
		return urlLimit ? parseInt(urlLimit) : (savedLimit ? parseInt(savedLimit) : 20)
	})
	
	const [filterType, setFilterType] = useState<string>(() => {
		const urlType = searchParams.get('type')
		const savedType = sessionStorage.getItem('contentList_filterType')
		return urlType || savedType || ''
	})
	
	const [selectedIds, setSelectedIds] = useState<number[]>([])
	const [showBulkActions, setShowBulkActions] = useState(false)
	const [bulkCategory, setBulkCategory] = useState<number | null>(null)
	const [draggedOverId, setDraggedOverId] = useState<number | null>(null)
	const [bulkProgress, setBulkProgress] = useState({ current: 0, total: 0, action: '' })
	const [isProcessingBulk, setIsProcessingBulk] = useState(false)
	const [deletingId, setDeletingId] = useState<number | null>(null)
	const [updatingFeaturedId, setUpdatingFeaturedId] = useState<number | null>(null)
	const [isReordering, setIsReordering] = useState(false)
	
	// Sincronizar estados com sessionStorage e URL
	useEffect(() => {
		sessionStorage.setItem('contentList_page', page.toString())
		sessionStorage.setItem('contentList_itemsPerPage', itemsPerPage.toString())
		sessionStorage.setItem('contentList_filterType', filterType)
		
		// Atualizar URL params
		const params = new URLSearchParams()
		if (filterType) params.set('type', filterType)
		params.set('limit', itemsPerPage.toString())
		params.set('page', page.toString())
		setSearchParams(params, { replace: true })
	}, [page, itemsPerPage, filterType, setSearchParams])

	const { data, isLoading } = useQuery({
		queryKey: ['admin-content', page, itemsPerPage, filterType],
		queryFn: async () => {
			const token = localStorage.getItem('admin_token')
			const searchParams = new URLSearchParams()
			if (filterType) searchParams.set('type', filterType)
			if (itemsPerPage) searchParams.set('limit', itemsPerPage.toString())
			if (page) searchParams.set('page', page.toString())
			
			const query = searchParams.toString()
			const response = await fetch(`${API_URL}/content${query ? `?${query}` : ''}`, {
				headers: {
					'Authorization': `Bearer ${token}`
				}
			})
			const result = await response.json()
			
			console.log('📊 ContentList - Dados recebidos:', result)
			console.log('📊 ContentList - Total de itens:', result?.data?.length || 0)
			console.log('📊 ContentList - Filtro ativo:', filterType || 'nenhum')
			console.log('📊 ContentList - Página:', page, 'Itens por página:', itemsPerPage)
			return result
		},
		staleTime: 5000, // Cache por 5 segundos
		gcTime: 10000, // Garbage collection após 10 segundos
	})

	// Usar dados diretos da API (já ordenados por display_order DESC)
	const contentData = Array.isArray(data?.data) ? data.data : []
	
	console.log('📋 ContentList - Renderizando com', contentData.length, 'itens')
	console.log('📋 ContentList - isLoading:', isLoading)
	console.log('📋 ContentList - data:', data)
	if (contentData.length > 0) {
		console.log('📋 ContentList - Primeiros 3 itens:', contentData.slice(0, 3))
		console.log('📋 ContentList - IDs de todos os itens:', contentData.map((c: any) => `${c.id}: ${c.title} (${c.content_type_label})`))
	}

	const { data: categories } = useQuery({
		queryKey: ['categories'],
		queryFn: async () => {
			const res = await fetch(`${API_URL}/categories`)
			return res.json()
		},
	})

	// Buscar tipos de conteúdo do menu (incluindo ocultos)
	const { data: menuItems } = useQuery({
		queryKey: ['menu-items-all'],
		queryFn: async () => {
			const res = await fetch(`${API_URL}/menu?all=true`)
			const json = await res.json()
			return json.data || []
		},
		staleTime: 60000, // Cache por 1 minuto
		gcTime: 300000, // Manter em memória por 5 minutos
	})

	const contentTypes = Array.isArray(menuItems) ? menuItems.filter((item: any) => item.type === 'content_type') : []

	const deleteMutation = useMutation({
		mutationFn: (id: number) => {
			const token = localStorage.getItem('admin_token')
			return fetch(`${API_URL}/content/${id}`, {
				method: 'DELETE',
				headers: { 'Authorization': `Bearer ${token}` },
			}).then(res => res.json())
		},
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: ['admin-content'] })
			setDeletingId(null)
		},
		onError: () => {
			setDeletingId(null)
			alert('Erro ao deletar conteúdo')
		},
	})

	const updateTypeMutation = useMutation({
		mutationFn: async ({ id, typeLabel, typeId }: { id: number, typeLabel: string, typeId: number }) => {
			const token = localStorage.getItem('admin_token')
			return fetch(`${API_URL}/content/${id}`, {
				method: 'PUT',
				headers: {
					'Content-Type': 'application/json',
					'Authorization': `Bearer ${token}`
				},
				body: JSON.stringify({
					content_type_label: typeLabel,
					content_type_id: typeId
				})
			}).then(res => res.json())
		},
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: ['admin-content'] })
		},
	})

	const updateFeaturedMutation = useMutation({
		mutationFn: async ({ id, isFeatured }: { id: number, isFeatured: boolean }) => {
			const token = localStorage.getItem('admin_token')
			return fetch(`${API_URL}/content/${id}`, {
				method: 'PUT',
				headers: {
					'Content-Type': 'application/json',
					'Authorization': `Bearer ${token}`
				},
				body: JSON.stringify({
					is_featured: isFeatured
				})
			}).then(res => res.json())
		},
		onMutate: async ({ id, isFeatured }) => {
			// Cancel outgoing refetches
			await queryClient.cancelQueries({ queryKey: ['admin-content'] })
			
			// Snapshot previous value
			const previousData = queryClient.getQueryData(['admin-content', page, itemsPerPage, filterType])
			
			// Optimistically update
			queryClient.setQueryData(['admin-content', page, itemsPerPage, filterType], (old: any) => {
				if (!old?.data) return old
				return {
					...old,
					data: old.data.map((item: any) => 
						item.id === id ? { ...item, is_featured: isFeatured ? 1 : 0 } : item
					)
				}
			})
			
			return { previousData }
		},
		onError: (_err, _variables, context) => {
			// Rollback on error
			if (context?.previousData) {
				queryClient.setQueryData(['admin-content', page, itemsPerPage, filterType], context.previousData)
			}
			setUpdatingFeaturedId(null)
			alert('Erro ao atualizar destaque')
		},
		onSettled: () => {
			setUpdatingFeaturedId(null)
			queryClient.invalidateQueries({ queryKey: ['admin-content'] })
		},
	})

	const handleFeaturedToggle = (contentId: number, currentFeatured: boolean) => {
		setUpdatingFeaturedId(contentId)
		updateFeaturedMutation.mutate({ id: contentId, isFeatured: !currentFeatured })
	}

	const handleDelete = async (id: number, title: string) => {
		if (confirm(`Tem certeza que deseja deletar "${title}"?`)) {
			setDeletingId(id)
			deleteMutation.mutate(id)
		}
	}

	const handleTypeChange = (contentId: number, newTypeLabel: string) => {
		const selectedType = contentTypes.find((t: any) => t.label === newTypeLabel)
		if (selectedType) {
			updateTypeMutation.mutate({
				id: contentId,
				typeLabel: newTypeLabel,
				typeId: selectedType.id
			})
		}
	}

	const toggleSelect = (id: number) => {
		setSelectedIds(prev => 
			prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]
		)
	}

	const toggleSelectAll = () => {
		if (selectedIds.length === contentData.length) {
			setSelectedIds([])
		} else {
			setSelectedIds(contentData.map((c: any) => c.id) || [])
		}
	}

	const handleBulkDelete = async () => {
		if (!confirm(`Tem certeza que deseja deletar ${selectedIds.length} itens selecionados?`)) {
			return
		}

		setIsProcessingBulk(true)
		setBulkProgress({ current: 0, total: selectedIds.length, action: 'Deletando' })

		const token = localStorage.getItem('admin_token')
		for (let i = 0; i < selectedIds.length; i++) {
			const id = selectedIds[i]
			setBulkProgress({ current: i + 1, total: selectedIds.length, action: 'Deletando' })
			
			await fetch(`${API_URL}/content/${id}`, {
				method: 'DELETE',
				headers: { 'Authorization': `Bearer ${token}` },
			})
		}

		setIsProcessingBulk(false)
		setBulkProgress({ current: 0, total: 0, action: '' })
		setSelectedIds([])
		setShowBulkActions(false)
		queryClient.invalidateQueries({ queryKey: ['admin-content'] })
	}

	const handleBulkPublish = async (publish: boolean) => {
		const action = publish ? 'publicar' : 'despublicar'
		if (!confirm(`Tem certeza que deseja ${action} ${selectedIds.length} itens selecionados?`)) {
			return
		}

		setIsProcessingBulk(true)
		setBulkProgress({ current: 0, total: selectedIds.length, action: publish ? 'Publicando' : 'Despublicando' })

		const token = localStorage.getItem('admin_token')
		for (let i = 0; i < selectedIds.length; i++) {
			const id = selectedIds[i]
			setBulkProgress({ current: i + 1, total: selectedIds.length, action: publish ? 'Publicando' : 'Despublicando' })
			
			// Buscar conteúdo atual
			const contentRes = await fetch(`${API_URL}/content/${id}`, {
				headers: { 'Authorization': `Bearer ${token}` },
			})
			const contentData = await contentRes.json()
			const content = contentData.data

			// Atualizar apenas o campo is_published
			await fetch(`${API_URL}/content/${id}`, {
				method: 'PUT',
				headers: {
					'Content-Type': 'application/json',
					'Authorization': `Bearer ${token}`,
				},
				body: JSON.stringify({
					...content,
					is_published: publish,
				}),
			})
		}

		setIsProcessingBulk(false)
		setBulkProgress({ current: 0, total: 0, action: '' })
		setSelectedIds([])
		setShowBulkActions(false)
		queryClient.invalidateQueries({ queryKey: ['admin-content'] })
		alert(`${selectedIds.length} itens ${publish ? 'publicados' : 'despublicados'} com sucesso!`)
	}

	const handleBulkCategoryChange = async () => {
		if (!bulkCategory) {
			alert('Selecione uma categoria')
			return
		}

		setIsProcessingBulk(true)
		setBulkProgress({ current: 0, total: selectedIds.length, action: 'Atualizando categorias' })

		const token = localStorage.getItem('admin_token')
		for (let i = 0; i < selectedIds.length; i++) {
			const id = selectedIds[i]
			setBulkProgress({ current: i + 1, total: selectedIds.length, action: 'Atualizando categorias' })
			
			// Buscar conteúdo atual
			const contentRes = await fetch(`${API_URL}/content/${id}`, {
				headers: { 'Authorization': `Bearer ${token}` },
			})
			const contentData = await contentRes.json()
			const content = contentData.data

			// Atualizar com nova categoria
			await fetch(`${API_URL}/content/${id}`, {
				method: 'PUT',
				headers: {
					'Content-Type': 'application/json',
					'Authorization': `Bearer ${token}`
				},
				body: JSON.stringify({
					...content,
					category_ids: [bulkCategory]
				})
			})
		}

		setIsProcessingBulk(false)
		setBulkProgress({ current: 0, total: 0, action: '' })
		setSelectedIds([])
		setShowBulkActions(false)
		setBulkCategory(null)
		queryClient.invalidateQueries({ queryKey: ['admin-content'] })
		alert('Categorias atualizadas com sucesso!')
	}

	const handleDrop = async (draggedId: number, targetId: number) => {
		if (draggedId === targetId) return
		
		setDraggedOverId(null)
		setIsReordering(true)

		try {
			// Criar nova ordem baseada no array atual
			const newOrder = [...contentData]
			const draggedIndex = newOrder.findIndex((item: any) => item.id === draggedId)
			const targetIndex = newOrder.findIndex((item: any) => item.id === targetId)

			// Remover item arrastado e inserir na nova posição
			const [draggedItem] = newOrder.splice(draggedIndex, 1)
			newOrder.splice(targetIndex, 0, draggedItem)

			// Criar array de atualização com novos valores de ordem
			const updates = newOrder.map((item, index) => ({
				id: item.id,
				order: newOrder.length - index // Ordem decrescente
			}))

			// Enviar para API
			const token = localStorage.getItem('admin_token')
			await fetch(`${API_URL}/content/reorder`, {
				method: 'POST',
				headers: {
					'Content-Type': 'application/json',
					'Authorization': `Bearer ${token}`
				},
				body: JSON.stringify({ items: updates })
			})

			// Atualizar lista
			queryClient.invalidateQueries({ queryKey: ['admin-content'] })
		} finally {
			setIsReordering(false)
		}
	}

	// Auto-scroll durante drag
	const handleDragOver = (e: React.DragEvent, itemId: number) => {
		e.preventDefault()
		setDraggedOverId(itemId)
		
		// Auto-scroll quando perto das bordas
		const scrollThreshold = 100
		const scrollSpeed = 10
		const { clientY } = e
		const windowHeight = window.innerHeight
		
		if (clientY < scrollThreshold) {
			window.scrollBy(0, -scrollSpeed)
		} else if (clientY > windowHeight - scrollThreshold) {
			window.scrollBy(0, scrollSpeed)
		}
	}

	if (isLoading && !data) {
		return <div className="text-center py-20">Carregando...</div>
	}

	return (
		<div>
			<div className="flex justify-between items-center mb-6">
				<div className="flex items-center gap-4">
					<h1 className="text-3xl font-bold">Gerenciar Conteúdo</h1>
					<select
						value={filterType}
						onChange={(e) => {
							setFilterType(e.target.value)
							setPage(1)
						}}
						className="px-3 py-2 bg-background border border-border rounded-lg text-sm"
					>
						<option value="">Todos os tipos</option>
						{contentTypes.map((type: any) => (
							<option key={type.id} value={type.label.toLowerCase().replace(/\s+/g, '-')}>
								{type.label}
							</option>
						))}
					</select>
					<select
						value={itemsPerPage}
						onChange={(e) => {
							setItemsPerPage(Number(e.target.value))
							setPage(1)
						}}
						className="px-3 py-2 bg-background border border-border rounded-lg text-sm"
					>
						<option value={20}>20 por página</option>
						<option value={50}>50 por página</option>
						<option value={100}>100 por página</option>
						<option value={200}>200 por página</option>
					</select>
				</div>
				<div className="flex gap-2">
					{selectedIds.length > 0 && (
						<button
							onClick={() => setShowBulkActions(!showBulkActions)}
							className="flex items-center gap-2 px-4 py-2 bg-secondary text-secondary-foreground rounded-lg hover:bg-secondary/90"
						>
							<CheckSquare size={20} />
							{selectedIds.length} selecionado(s)
						</button>
					)}
					<Link
						to="/admin/content/new"
						className="flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90"
					>
						<Plus size={20} />
						Novo Conteúdo
					</Link>
				</div>
			</div>

			{showBulkActions && selectedIds.length > 0 && (
				<div className="bg-card rounded-lg border border-border p-4 mb-4">
					<h3 className="font-semibold mb-4">Ações em Lote ({selectedIds.length} itens)</h3>
					<div className="flex flex-wrap gap-4">
						<div className="flex items-center gap-2">
							<select
								value={bulkCategory || ''}
								onChange={(e) => setBulkCategory(Number(e.target.value))}
								className="px-3 py-2 bg-background border border-border rounded-lg"
								disabled={isProcessingBulk}
							>
								<option value="">Selecione uma categoria</option>
								{categories?.data?.map((cat: any) => (
									<option key={cat.id} value={cat.id}>
										{cat.name}
									</option>
								))}
							</select>
							<button
								onClick={handleBulkCategoryChange}
								disabled={isProcessingBulk}
								className="flex items-center gap-2 px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 disabled:opacity-50 disabled:cursor-not-allowed"
							>
								<FolderOpen size={16} />
								Alterar Categoria
							</button>
						</div>
						<button
							onClick={() => handleBulkPublish(true)}
							disabled={isProcessingBulk}
							className="flex items-center gap-2 px-4 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600 disabled:opacity-50 disabled:cursor-not-allowed"
						>
							<CheckSquare size={16} />
							Publicar Selecionados
						</button>
						<button
							onClick={() => handleBulkPublish(false)}
							disabled={isProcessingBulk}
							className="flex items-center gap-2 px-4 py-2 bg-yellow-500 text-white rounded-lg hover:bg-yellow-600 disabled:opacity-50 disabled:cursor-not-allowed"
						>
							<Square size={16} />
							Despublicar Selecionados
						</button>
						<button
							onClick={handleBulkDelete}
							disabled={isProcessingBulk}
							className="flex items-center gap-2 px-4 py-2 bg-destructive text-destructive-foreground rounded-lg hover:bg-destructive/90 disabled:opacity-50 disabled:cursor-not-allowed"
						>
							<Trash size={16} />
							Deletar Selecionados
						</button>
					</div>
				</div>
			)}

			{/* Progress Indicator */}
			{isProcessingBulk && (
				<div className="bg-card rounded-lg border border-border p-4 mb-4">
					<div className="flex items-center gap-4">
						<div className="flex-1">
							<div className="flex items-center justify-between mb-2">
								<span className="text-sm font-medium">
									{bulkProgress.action}... ({bulkProgress.current} de {bulkProgress.total})
								</span>
								<span className="text-sm text-muted-foreground">
									{Math.round((bulkProgress.current / bulkProgress.total) * 100)}%
								</span>
							</div>
							<div className="w-full bg-muted rounded-full h-2 overflow-hidden">
								<div 
									className="bg-primary h-full transition-all duration-300 ease-out"
									style={{ width: `${(bulkProgress.current / bulkProgress.total) * 100}%` }}
								/>
							</div>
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
				<table className="w-full">
					<thead className="bg-muted">
						<tr>
							<th className="text-left p-4 w-12">
								<button onClick={toggleSelectAll} className="hover:bg-muted-foreground/10 p-1 rounded">
									{selectedIds.length === contentData.length && contentData.length > 0 ? (
										<CheckSquare size={20} />
									) : (
										<Square size={20} />
									)}
								</button>
							</th>
							<th className="text-left p-4 w-12"></th>
							<th className="text-left p-4">Título</th>
							<th className="text-left p-4">Tipo</th>
							<th className="text-center p-4 w-24">Destaque</th>
							<th className="text-left p-4">Status</th>
							<th className="text-right p-4">Ações</th>
						</tr>
					</thead>
					<tbody>
						{contentData && contentData.length > 0 ? (
							contentData.map((content: any) => (
								<tr 
									key={content.id} 
									className={`border-t border-border hover:bg-muted/50 cursor-move transition-all ${
										draggedOverId === content.id ? 'bg-primary/20 border-primary' : ''
									} ${isReordering ? 'opacity-50 pointer-events-none' : ''}`}
									draggable={!isReordering}
									onDragStart={(e) => {
										e.dataTransfer.setData('contentId', content.id.toString())
										e.dataTransfer.effectAllowed = 'move'
									}}
									onDragOver={(e) => handleDragOver(e, content.id)}
									onDragLeave={() => setDraggedOverId(null)}
									onDrop={(e) => {
										e.preventDefault()
										const draggedId = parseInt(e.dataTransfer.getData('contentId'))
										handleDrop(draggedId, content.id)
									}}
								>
									<td className="p-4">
										<button 
											onClick={() => toggleSelect(content.id)}
											className="hover:bg-muted-foreground/10 p-1 rounded"
										>
											{selectedIds.includes(content.id) ? (
												<CheckSquare size={20} className="text-primary" />
											) : (
												<Square size={20} />
											)}
										</button>
									</td>
									<td className="p-4">
										<GripVertical size={20} className="text-muted-foreground" />
									</td>
									<td className="p-4">
										<div className="flex items-center gap-3">
											{content.thumbnail_url && (
												<img
													src={content.thumbnail_url}
													alt={content.title}
													className="w-32 h-18 object-cover rounded"
												/>
											)}
											<div>
												<div className="font-semibold">{content.title}</div>
												<div className="text-sm text-muted-foreground">{content.slug}</div>
											</div>
										</div>
									</td>
									<td className="p-4">
										<select
											value={(content as any).content_type_label || content.content_type?.name || ''}
											onChange={(e) => handleTypeChange(content.id, e.target.value)}
											className="px-2 py-1 bg-background border border-border rounded text-sm hover:border-primary focus:border-primary focus:outline-none"
											onClick={(e) => e.stopPropagation()}
										>
											{contentTypes.length > 0 ? (
												contentTypes.map((type: any) => (
													<option key={type.id} value={type.label}>
														{type.label}
													</option>
												))
											) : (
												<option value="">Sem tipos</option>
											)}
										</select>
									</td>
									<td className="p-4 text-center">
										<button
											onClick={() => handleFeaturedToggle(content.id, content.is_featured)}
											disabled={updatingFeaturedId === content.id}
											className={`p-2 rounded transition-colors ${
												content.is_featured 
													? 'text-yellow-500 hover:bg-yellow-500/20' 
													: 'text-muted-foreground hover:bg-muted'
											} disabled:opacity-50`}
											title={content.is_featured ? 'Remover destaque' : 'Marcar como destaque'}
										>
											{updatingFeaturedId === content.id ? (
												<Loader2 size={20} className="animate-spin" />
											) : (
												<Star size={20} fill={content.is_featured ? 'currentColor' : 'none'} />
											)}
										</button>
									</td>
									<td className="p-4">
										<span className={`px-2 py-1 rounded text-xs ${
											content.is_published 
												? 'bg-green-500/20 text-green-500' 
												: 'bg-yellow-500/20 text-yellow-500'
										}`}>
											{content.is_published ? 'Publicado' : 'Rascunho'}
										</span>
									</td>
									<td className="p-4">
										<div className="flex items-center justify-end gap-2">
											{content.slug && !content.slug.startsWith('http') ? (
												<Link
													to={`/content/${content.slug}`}
													className="p-2 hover:bg-muted rounded"
													title="Visualizar"
												>
													<Eye size={16} />
												</Link>
											) : (
												<button
													className="p-2 hover:bg-muted rounded opacity-50 cursor-not-allowed"
													title="Slug inválido"
													disabled
												>
													<Eye size={16} />
												</button>
											)}
											<Link
												to={`/admin/content/${content.id}`}
												className="p-2 hover:bg-muted rounded"
												title="Editar"
											>
												<Edit size={16} />
											</Link>
											<button
												onClick={() => handleDelete(content.id, content.title)}
												className="p-2 hover:bg-destructive/20 text-destructive rounded disabled:opacity-50"
												title="Deletar"
												disabled={deletingId === content.id}
											>
												{deletingId === content.id ? (
													<Loader2 size={16} className="animate-spin" />
												) : (
													<Trash2 size={16} />
												)}
											</button>
										</div>
									</td>
								</tr>
							))
						) : (
							<tr>
								<td colSpan={7} className="p-8 text-center text-muted-foreground">
									Nenhum conteúdo encontrado. Clique em "Novo Conteúdo" para adicionar.
								</td>
							</tr>
						)}
					</tbody>
				</table>
			</div>

			{data?.pagination && data.pagination.totalPages > 1 && (
				<div className="flex justify-center gap-2 mt-6">
					{Array.from({ length: data.pagination.totalPages }, (_, i) => i + 1).map((p) => (
						<button
							key={p}
							onClick={() => setPage(p)}
							className={`px-4 py-2 rounded ${
								p === page
									? 'bg-primary text-primary-foreground'
									: 'bg-card border border-border hover:bg-muted'
							}`}
						>
							{p}
						</button>
					))}
				</div>
			)}
		</div>
	)
}
