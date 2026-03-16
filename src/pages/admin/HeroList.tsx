import { useState, useEffect } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Plus, Edit, Trash2, Save, X, Play, GripVertical } from 'lucide-react'
import FileUpload from '../../components/admin/FileUpload'
import { uploadFile } from '../../lib/upload'
import { API_URL } from '../../config/env'


export default function HeroList() {
	const queryClient = useQueryClient()
	const [editingId, setEditingId] = useState<number | null>(null)
	const [showNew, setShowNew] = useState(false)
	const [draggedItem, setDraggedItem] = useState<number | null>(null)
	const [items, setItems] = useState<any[]>([])

	// Buscar configurações do site para verificar se upload direto está habilitado
	const { data: siteSettings } = useQuery({
		queryKey: ['site-settings'],
		queryFn: async () => {
			const res = await fetch(`${API_URL}/settings`)
			const json = await res.json()
			return json.data
		},
	})
	const allowDirectUpload = siteSettings?.allow_direct_upload !== 'false'
	const uplynkEnabled = siteSettings?.uplynk_enabled === '1' || siteSettings?.uplynk_enabled === 'true'

	const [formData, setFormData] = useState({
		title: '',
		subtitle: '',
		description: '',
		media_type: 'image' as 'image' | 'video' | 'uplynk',
		media_url: '',
		thumbnail_url: '',
		link_type: 'none' as 'none' | 'content' | 'category' | 'url',
		link_id: null as number | null,
		link_url: '',
		button_text: '',
		display_order: 0,
		duration: 5000,
		is_active: true,
		require_auth: false,
	})

	const { data, isLoading } = useQuery({
		queryKey: ['admin-hero'],
		queryFn: async () => {
			const token = localStorage.getItem('admin_token')
			const res = await fetch(`${API_URL}/hero`, {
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
			
			const res = await fetch(`${API_URL}/hero/reorder`, {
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
			queryClient.invalidateQueries({ queryKey: ['admin-hero'] })
		},
	})

	const saveMutation = useMutation({
		mutationFn: async (data: typeof formData & { id?: number }) => {
			const token = localStorage.getItem('admin_token')
			const url = data.id
				? `${API_URL}/hero/${data.id}`
				: `${API_URL}/hero`
			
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
			queryClient.invalidateQueries({ queryKey: ['admin-hero'] })
			setEditingId(null)
			setShowNew(false)
			resetForm()
		},
	})

	const deleteMutation = useMutation({
		mutationFn: async (id: number) => {
			const token = localStorage.getItem('admin_token')
			const res = await fetch(`${API_URL}/hero/${id}`, {
				method: 'DELETE',
				headers: { 'Authorization': `Bearer ${token}` },
			})
			return res.json()
		},
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: ['admin-hero'] })
		},
	})

	const resetForm = () => {
		setFormData({
			title: '',
			subtitle: '',
			description: '',
			media_type: 'image',
			media_url: '',
			thumbnail_url: '',
			link_type: 'none',
			link_id: null,
			link_url: '',
			button_text: '',
			display_order: 0,
			duration: 5000,
			is_active: true,
			require_auth: false,
		})
	}

	const handleEdit = (item: any) => {
		setEditingId(item.id)
		setFormData({
			title: item.title,
			subtitle: item.subtitle || '',
			description: item.description || '',
			media_type: item.media_type || 'image',
			media_url: item.media_url,
			thumbnail_url: item.thumbnail_url || '',
			link_type: item.link_type || 'none',
			link_id: item.link_id,
			link_url: item.link_url || '',
			button_text: item.button_text || '',
			display_order: item.display_order || 0,
			duration: item.duration || 5000,
			is_active: item.is_active,
			require_auth: item.require_auth || false,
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
					<h1 className="text-3xl font-bold">Destaques Hero</h1>
					<p className="text-muted-foreground mt-1">Gerencie os destaques da seção principal (vídeos e imagens)</p>
				</div>
				<button
					onClick={() => {
						setShowNew(true)
						resetForm()
					}}
					className="flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90"
				>
					<Plus size={20} />
					Novo Destaque
				</button>
			</div>

			{(showNew || editingId) && (
				<div className="bg-card p-6 rounded-lg border border-border mb-6">
					<h2 className="text-xl font-semibold mb-4">
						{editingId ? 'Editar Destaque' : 'Novo Destaque'}
					</h2>
					<div className="space-y-4">
						<div className="grid grid-cols-2 gap-4">
							<div>
								<label className="block text-sm font-medium mb-2">Título *</label>
								<input
									type="text"
									value={formData.title}
									onChange={(e) => setFormData(prev => ({ ...prev, title: e.target.value }))}
									className="w-full px-3 py-2 bg-background border border-border rounded-lg"
									required
								/>
							</div>

							<div>
								<label className="block text-sm font-medium mb-2">Subtítulo</label>
								<input
									type="text"
									value={formData.subtitle}
									onChange={(e) => setFormData(prev => ({ ...prev, subtitle: e.target.value }))}
									className="w-full px-3 py-2 bg-background border border-border rounded-lg"
								/>
							</div>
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

						<div>
							<label className="block text-sm font-medium mb-2">Tipo de Mídia *</label>
							<select
								value={formData.media_type}
								onChange={(e) => setFormData(prev => ({ ...prev, media_type: e.target.value as 'image' | 'video' | 'uplynk' }))}
								className="w-full px-3 py-2 bg-background border border-border rounded-lg"
							>
								<option value="image">Imagem</option>
								{allowDirectUpload && <option value="video">Vídeo (Upload)</option>}
								<option value="video">Vídeo (YouTube/Vimeo)</option>
								{uplynkEnabled && <option value="uplynk">Vídeo Uplynk (HLS/m3u8)</option>}
							</select>
							{!allowDirectUpload && formData.media_type === 'video' && (
								<p className="text-xs text-muted-foreground mt-1">
									Cole a URL do YouTube ou Vimeo no campo abaixo
								</p>
							)}
							{formData.media_type === 'uplynk' && (
								<p className="text-xs text-muted-foreground mt-1">
									Cole a URL do stream HLS (.m3u8) - suporta múltiplos áudios e legendas
								</p>
							)}
						</div>

						{/* Upload de vídeo direto - só aparece se allowDirectUpload estiver habilitado */}
						{formData.media_type === 'video' && allowDirectUpload ? (
							<FileUpload
								label="Upload de Vídeo *"
								accept="video/*"
								value={formData.media_url}
								onChange={(url) => setFormData(prev => ({ ...prev, media_url: url }))}
								onUpload={uploadFile}
								recommendedSize="1920x1080px (Full HD)"
								aspectRatio="16:9 (Paisagem)"
								preview={false}
							/>
						) : formData.media_type === 'video' ? (
							<div>
								<label className="block text-sm font-medium mb-2">URL do Vídeo (YouTube/Vimeo) *</label>
								<input
									type="url"
									value={formData.media_url}
									onChange={(e) => setFormData(prev => ({ ...prev, media_url: e.target.value }))}
									className="w-full px-3 py-2 bg-background border border-border rounded-lg"
									placeholder="https://www.youtube.com/watch?v=... ou https://vimeo.com/..."
								/>
							</div>
						) : formData.media_type === 'uplynk' ? (
							<div>
								<label className="block text-sm font-medium mb-2">URL do Stream HLS (m3u8) *</label>
								<input
									type="url"
									value={formData.media_url}
									onChange={(e) => setFormData(prev => ({ ...prev, media_url: e.target.value }))}
									className="w-full px-3 py-2 bg-background border border-border rounded-lg"
									placeholder="https://content.uplynk.com/xxxxx.m3u8"
								/>
							</div>
						) : (
							<FileUpload
								label="Imagem *"
								accept="image/*"
								value={formData.media_url}
								onChange={(url) => setFormData(prev => ({ ...prev, media_url: url }))}
								onUpload={uploadFile}
								recommendedSize="1920x1080px"
								aspectRatio="16:9 (Paisagem)"
								preview={true}
							/>
						)}

						{(formData.media_type === 'video' || formData.media_type === 'uplynk') && (
							<FileUpload
								label="Thumbnail do Vídeo (opcional)"
								accept="image/*"
								value={formData.thumbnail_url}
								onChange={(url) => setFormData(prev => ({ ...prev, thumbnail_url: url }))}
								onUpload={uploadFile}
								recommendedSize="1920x1080px"
								aspectRatio="16:9"
							/>
						)}

						<div>
							<label className="block text-sm font-medium mb-2">Duração da Exibição (ms)</label>
							<input
								type="number"
								value={formData.duration}
								onChange={(e) => setFormData(prev => ({ ...prev, duration: Number(e.target.value) }))}
								className="w-full px-3 py-2 bg-background border border-border rounded-lg"
								min="1000"
								step="1000"
							/>
							<p className="text-xs text-muted-foreground mt-1">
								{formData.media_type === 'image' 
									? 'Tempo que a imagem ficará visível (padrão: 5000ms = 5 segundos)'
									: 'Tempo máximo de exibição do vídeo antes de avançar (padrão: 5000ms = 5 segundos)'
								}
							</p>
						</div>

						<div className="grid grid-cols-2 gap-4">
							<div>
								<label className="block text-sm font-medium mb-2">Texto do Botão (opcional)</label>
								<input
									type="text"
									value={formData.button_text}
									onChange={(e) => setFormData(prev => ({ ...prev, button_text: e.target.value }))}
									className="w-full px-3 py-2 bg-background border border-border rounded-lg"
									placeholder="Saiba Mais"
								/>
								<p className="text-xs text-muted-foreground mt-1">
									Deixe vazio para usar "Saiba Mais" como padrão
								</p>
							</div>
							<div>
								<label className="block text-sm font-medium mb-2">URL do Botão (opcional)</label>
								<input
									type="url"
									value={formData.link_url}
									onChange={(e) => setFormData(prev => ({ ...prev, link_url: e.target.value }))}
									className="w-full px-3 py-2 bg-background border border-border rounded-lg"
									placeholder="https://exemplo.com"
								/>
								<p className="text-xs text-muted-foreground mt-1">
									Para vídeos sem URL, abre no player automaticamente
								</p>
							</div>
						</div>

						<div className="flex flex-col gap-3">
							<label className="flex items-center gap-2 cursor-pointer">
								<input
									type="checkbox"
									checked={formData.is_active}
									onChange={(e) => setFormData(prev => ({ ...prev, is_active: e.target.checked }))}
									className="w-4 h-4"
								/>
								<span>Destaque Ativo</span>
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

			<div className="space-y-4 relative">
				{isReordering && (
					<div className="absolute inset-0 bg-background/80 backdrop-blur-sm z-10 flex items-center justify-center">
						<div className="flex items-center gap-3 bg-card px-6 py-4 rounded-lg border border-border shadow-lg">
							<div className="animate-spin rounded-full h-5 w-5 border-2 border-primary border-t-transparent"></div>
							<span className="font-medium">Salvando ordem...</span>
						</div>
					</div>
				)}
				{items.map((item: any) => (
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
						{item.media_type === 'video' || item.media_type === 'uplynk' ? (
							<div className="w-64 h-36 bg-black flex items-center justify-center relative">
								<Play size={48} className="text-white/70" />
								<span className={`absolute top-2 right-2 px-2 py-1 text-white text-xs rounded ${
									item.media_type === 'uplynk' ? 'bg-orange-600' : 'bg-red-600'
								}`}>
									{item.media_type === 'uplynk' ? 'UPLYNK' : 'VÍDEO'}
								</span>
							</div>
						) : (
							<img
								src={item.media_url}
								alt={item.title}
								className="w-64 h-36 object-cover"
							/>
						)}
						<div className="flex-1 p-4 flex items-center justify-between">
							<div>
								<h3 className="font-semibold text-lg">{item.title}</h3>
								{item.subtitle && (
									<p className="text-sm text-muted-foreground">{item.subtitle}</p>
								)}
								<div className="flex items-center gap-4 mt-2 text-sm">
									<span className={`px-2 py-1 rounded ${
										item.is_active 
											? 'bg-green-500/20 text-green-500' 
											: 'bg-gray-500/20 text-gray-500'
									}`}>
										{item.is_active ? 'Ativo' : 'Inativo'}
									</span>
									<span className="text-muted-foreground capitalize">
										{item.media_type === 'uplynk' ? 'Uplynk HLS' : item.media_type === 'video' ? 'Vídeo' : 'Imagem'}
									</span>
									<span className="text-muted-foreground">
										⏱️ {item.duration / 1000}s
									</span>
								</div>
							</div>
							<div className="flex gap-2">
								<button
									onClick={() => handleEdit(item)}
									className="p-2 bg-secondary text-secondary-foreground rounded hover:bg-secondary/90"
									title="Editar"
								>
									<Edit size={16} />
								</button>
								<button
									onClick={() => {
										if (confirm(`Deletar "${item.title}"?`)) {
											deleteMutation.mutate(item.id)
										}
									}}
									className="p-2 bg-destructive text-destructive-foreground rounded hover:bg-destructive/90"
									title="Deletar"
								>
									<Trash2 size={16} />
								</button>
							</div>
						</div>
					</div>
				))}
			</div>

			{items.length === 0 && !showNew && (
				<div className="text-center py-20 text-muted-foreground">
					Nenhum destaque encontrado. Clique em "Novo Destaque" para adicionar.
				</div>
			)}
		</div>
	)
}
