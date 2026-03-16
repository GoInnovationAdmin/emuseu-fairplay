import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Plus, Edit, Trash2, Save, X } from 'lucide-react'
import FileUpload from '../../components/admin/FileUpload'
import { uploadFile } from '../../lib/upload'
import { API_URL } from '../../config/env'


export default function BannerList() {
	const queryClient = useQueryClient()
	const [editingId, setEditingId] = useState<number | null>(null)
	const [showNew, setShowNew] = useState(false)
	const [formData, setFormData] = useState({
		title: '',
		subtitle: '',
		image_url: '',
		image_mobile_url: '',
		link_type: 'none' as 'none' | 'content' | 'category' | 'url',
		link_id: null as number | null,
		link_url: '',
		display_order: 0,
		is_active: true,
		banner_title: '',
		banner_description: '',
		position_after_rail: null as number | null,
	})

	const { data, isLoading } = useQuery({
		queryKey: ['admin-banners'],
		queryFn: async () => {
			const res = await fetch(`${API_URL}/banners`)
			return res.json()
		},
	})

	// Buscar trilhos disponíveis para posicionamento
	const { data: menuData } = useQuery({
		queryKey: ['admin-menu'],
		queryFn: async () => {
			const token = localStorage.getItem('admin_token')
			const res = await fetch(`${API_URL}/menu?all=true`, {
				headers: { 'Authorization': `Bearer ${token}` },
			})
			return res.json()
		},
	})

	const saveMutation = useMutation({
		mutationFn: async (data: typeof formData & { id?: number }) => {
			const token = localStorage.getItem('admin_token')
			const url = data.id
				? `${API_URL}/banners/${data.id}`
				: `${API_URL}/banners`
			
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
			queryClient.invalidateQueries({ queryKey: ['admin-banners'] })
			setEditingId(null)
			setShowNew(false)
			resetForm()
		},
	})

	const deleteMutation = useMutation({
		mutationFn: async (id: number) => {
			const token = localStorage.getItem('admin_token')
			const res = await fetch(`${API_URL}/banners/${id}`, {
				method: 'DELETE',
				headers: { 'Authorization': `Bearer ${token}` },
			})
			return res.json()
		},
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: ['admin-banners'] })
		},
	})

	const resetForm = () => {
		setFormData({
			title: '',
			subtitle: '',
			image_url: '',
			image_mobile_url: '',
			link_type: 'none',
			link_id: null,
			link_url: '',
			display_order: 0,
			is_active: true,
			banner_title: '',
			banner_description: '',
			position_after_rail: null,
		})
	}

	const handleEdit = (banner: any) => {
		setEditingId(banner.id)
		setFormData({
			title: banner.title,
			subtitle: banner.subtitle || '',
			image_url: banner.image_url,
			image_mobile_url: banner.image_mobile_url || banner.image_url,
			link_type: banner.link_type || 'none',
			link_id: banner.link_id,
			link_url: banner.link_url || '',
			display_order: banner.display_order || 0,
			is_active: banner.is_active,
			banner_title: banner.banner_title || '',
			banner_description: banner.banner_description || '',
			position_after_rail: banner.position_after_rail || null,
		})
	}

	const handleSave = () => {
		if (editingId) {
			saveMutation.mutate({ ...formData, id: editingId })
		} else {
			saveMutation.mutate(formData)
		}
	}

	if (isLoading) {
		return <div className="text-center py-20">Carregando...</div>
	}

	return (
		<div>
			<div className="flex justify-between items-center mb-6">
				<h1 className="text-3xl font-bold">Gerenciar Banners</h1>
				<button
					onClick={() => {
						setShowNew(true)
						resetForm()
					}}
					className="flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90"
				>
					<Plus size={20} />
					Novo Banner
				</button>
			</div>

			{(showNew || editingId) && (
				<div className="bg-card p-6 rounded-lg border border-border mb-6">
					<h2 className="text-xl font-semibold mb-4">
						{editingId ? 'Editar Banner' : 'Novo Banner'}
					</h2>
					<div className="space-y-4">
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

						<FileUpload
							label="Imagem Desktop *"
							accept="image/*"
							value={formData.image_url}
							onChange={(url) => setFormData(prev => ({ ...prev, image_url: url }))}
							onUpload={uploadFile}
							recommendedSize="1920x300px"
							aspectRatio="32:5 (Paisagem ultra-larga)"
						/>

						<FileUpload
							label="Imagem Mobile *"
							accept="image/*"
							value={formData.image_mobile_url}
							onChange={(url) => setFormData(prev => ({ ...prev, image_mobile_url: url }))}
							onUpload={uploadFile}
							recommendedSize="800x600px"
							aspectRatio="4:3 (Paisagem)"
						/>

						<div className="pt-4 border-t border-border">
							<h3 className="text-lg font-semibold mb-4">Texto sobre o Banner</h3>
							<p className="text-sm text-muted-foreground mb-4">
								Estes textos aparecerão sobre o banner, alinhados à esquerda, e serão traduzidos automaticamente.
							</p>
							
							<div className="space-y-4">
								<div>
									<label className="block text-sm font-medium mb-2">Título do Banner</label>
									<input
										type="text"
										value={formData.banner_title}
										onChange={(e) => setFormData(prev => ({ ...prev, banner_title: e.target.value }))}
										className="w-full px-3 py-2 bg-background border border-border rounded-lg"
										placeholder="Ex: Bem-vindo à Abotts"
									/>
									<p className="text-xs text-muted-foreground mt-1">
										Título principal exibido sobre o banner
									</p>
								</div>

								<div>
									<label className="block text-sm font-medium mb-2">Descrição do Banner</label>
									<textarea
										value={formData.banner_description}
										onChange={(e) => setFormData(prev => ({ ...prev, banner_description: e.target.value }))}
										className="w-full px-3 py-2 bg-background border border-border rounded-lg"
										rows={3}
										placeholder="Ex: Associação Latino Americana de OTT e Streaming"
									/>
									<p className="text-xs text-muted-foreground mt-1">
										Descrição ou subtítulo exibido abaixo do título
									</p>
								</div>
							</div>
						</div>

						<div>
							<label className="block text-sm font-medium mb-2">Tipo de Link</label>
							<select
								value={formData.link_type}
								onChange={(e) => setFormData(prev => ({ ...prev, link_type: e.target.value as any }))}
								className="w-full px-3 py-2 bg-background border border-border rounded-lg"
							>
								<option value="none">Nenhum</option>
								<option value="content">Link para Conteúdo</option>
								<option value="category">Link para Categoria</option>
								<option value="url">URL Externa</option>
							</select>
						</div>

						{formData.link_type === 'url' && (
							<div>
								<label className="block text-sm font-medium mb-2">URL</label>
								<input
									type="url"
									value={formData.link_url}
									onChange={(e) => setFormData(prev => ({ ...prev, link_url: e.target.value }))}
									className="w-full px-3 py-2 bg-background border border-border rounded-lg"
									placeholder="https://..."
								/>
							</div>
						)}

						<label className="flex items-center gap-2 cursor-pointer">
							<input
								type="checkbox"
								checked={formData.is_active}
								onChange={(e) => setFormData(prev => ({ ...prev, is_active: e.target.checked }))}
								className="w-4 h-4"
							/>
							<span>Banner Ativo</span>
						</label>

						<div className="pt-4 border-t border-border">
							<label className="block text-sm font-medium mb-2">Posição do Banner</label>
							<select
								value={formData.position_after_rail || ''}
								onChange={(e) => setFormData(prev => ({ ...prev, position_after_rail: e.target.value ? Number(e.target.value) : null }))}
								className="w-full px-3 py-2 bg-background border border-border rounded-lg"
							>
								<option value="">Topo (após destaques)</option>
								{menuData?.data?.filter((item: any) => item.is_active).map((item: any) => (
									<option key={item.id} value={item.id}>
										Após: {item.label}
									</option>
								))}
							</select>
							<p className="text-xs text-muted-foreground mt-1">
								Escolha após qual trilho este banner deve aparecer
							</p>
						</div>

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

			<div className="space-y-4">
				{data?.data?.map((banner: any) => (
					<div key={banner.id} className="bg-card rounded-lg border border-border overflow-hidden flex">
						<img
							src={banner.image_url}
							alt={banner.title}
							className="w-64 h-36 object-cover"
						/>
						<div className="flex-1 p-4 flex items-center justify-between">
							<div>
								<h3 className="font-semibold text-lg">{banner.title}</h3>
								{banner.subtitle && (
									<p className="text-sm text-muted-foreground">{banner.subtitle}</p>
								)}
								<div className="flex items-center gap-4 mt-2 text-sm">
									<span className={`px-2 py-1 rounded ${
										banner.is_active 
											? 'bg-green-500/20 text-green-500' 
											: 'bg-gray-500/20 text-gray-500'
									}`}>
										{banner.is_active ? 'Ativo' : 'Inativo'}
									</span>
									{banner.link_type !== 'none' && (
										<span className="text-muted-foreground">
											Link: {banner.link_type}
										</span>
									)}
								</div>
							</div>
							<div className="flex gap-2">
								<button
									onClick={() => handleEdit(banner)}
									className="p-2 bg-secondary text-secondary-foreground rounded hover:bg-secondary/90"
									title="Editar"
								>
									<Edit size={16} />
								</button>
								<button
									onClick={() => {
										if (confirm(`Deletar "${banner.title}"?`)) {
											deleteMutation.mutate(banner.id)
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

			{(!data?.data || data.data.length === 0) && !showNew && (
				<div className="text-center py-20 text-muted-foreground">
					Nenhum banner encontrado. Clique em "Novo Banner" para adicionar.
				</div>
			)}
		</div>
	)
}
