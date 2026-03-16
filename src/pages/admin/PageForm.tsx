import { useState, useEffect, useRef } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Save, ArrowLeft, Copy, Plus, Trash2, Upload, GripVertical, ChevronUp, ChevronDown } from 'lucide-react'
import ReactQuill, { Quill } from 'react-quill'
import 'react-quill/dist/quill.snow.css'
import ImageResize from 'quill-image-resize-module-react'
import { API_URL, R2_URL } from '../../config/env'


// Registrar módulo de redimensionamento de imagens
Quill.register('modules/imageResize', ImageResize)

interface GalleryPerson {
	image_url: string
	name: string
	role: string
	group: string
	icon: 'linkedin' | 'website' | 'email' | 'phone' | ''
	link: string
}

export default function PageForm() {
	const { id } = useParams()
	const navigate = useNavigate()
	const queryClient = useQueryClient()
	const isEdit = !!id
	const [uploading, setUploading] = useState(false)
	const [draggedIndex, setDraggedIndex] = useState<number | null>(null)
	const [editingPersonIndex, setEditingPersonIndex] = useState<number | null>(null)
	const listContainerRef = useRef<HTMLDivElement>(null)
	const autoScrollIntervalRef = useRef<NodeJS.Timeout | null>(null)

	const [formData, setFormData] = useState({
		title: '',
		slug: '',
		content: '',
		meta_description: '',
		is_published: false,
		require_auth: false,
		page_type: 'standard' as 'standard' | 'gallery' | 'iframe',
		gallery_data: [] as GalleryPerson[],
		gallery_groups: [] as string[],
		iframe_url: '',
		iframe_html: '',
		iframe_mode: 'url' as 'url' | 'html',
		iframe_scroll: false,
	})

	const [newGroup, setNewGroup] = useState('')

	// Buscar página se estiver editando
	const { data: pageData } = useQuery({
		queryKey: ['page', id],
		queryFn: async () => {
			const token = localStorage.getItem('admin_token')
			const res = await fetch(`${API_URL}/pages?all=true`, {
				headers: {
					'Authorization': `Bearer ${token}`,
				},
			})
			const data = await res.json()
			const page = data.data?.find((p: any) => p.id === parseInt(id!))
			console.log('Loaded page data:', page)
			return page
		},
		enabled: isEdit,
		staleTime: 0, // Sempre buscar dados frescos
		gcTime: 0, // Não manter em cache
	})

	useEffect(() => {
		if (pageData) {
			// Parse gallery_data com segurança
			let galleryData: GalleryPerson[] = []
			if (pageData.gallery_data) {
				try {
					const parsed = JSON.parse(pageData.gallery_data)
					galleryData = Array.isArray(parsed) ? parsed : []
					console.log('Parsed gallery_data:', galleryData)
				} catch (e) {
					console.error('Error parsing gallery_data:', e)
					galleryData = []
				}
			}

			// Parse gallery_groups
			let galleryGroups: string[] = []
			if (pageData.gallery_groups) {
				try {
					const parsed = JSON.parse(pageData.gallery_groups)
					galleryGroups = Array.isArray(parsed) ? parsed : []
				} catch (e) {
					galleryGroups = []
				}
			}

			const newFormData = {
				title: pageData.title || '',
				slug: pageData.slug || '',
				content: pageData.content || '',
				meta_description: pageData.meta_description || '',
				is_published: pageData.is_published || false,
				require_auth: pageData.require_auth || false,
				page_type: pageData.page_type || 'standard',
				gallery_data: galleryData,
				gallery_groups: galleryGroups,
				iframe_url: pageData.iframe_url || '',
				iframe_html: pageData.iframe_html || '',
				iframe_mode: (pageData.iframe_html ? 'html' : 'url') as 'url' | 'html',
				iframe_scroll: pageData.iframe_scroll || false,
			}
			
			console.log('Setting form data:', newFormData)
			setFormData(newFormData)
		}
	}, [pageData])

	const saveMutation = useMutation({
		mutationFn: async (data: typeof formData) => {
			const token = localStorage.getItem('admin_token')
			const url = isEdit
				? `${API_URL}/pages/${id}`
				: `${API_URL}/pages`
			
			// Preparar dados para envio
			const payload = {
				...data,
				gallery_data: data.page_type === 'gallery' ? JSON.stringify(data.gallery_data) : null,
				gallery_groups: data.page_type === 'gallery' ? JSON.stringify(data.gallery_groups) : null,
				iframe_url: data.page_type === 'iframe' && data.iframe_mode === 'url' ? data.iframe_url : null,
				iframe_html: data.page_type === 'iframe' && data.iframe_mode === 'html' ? data.iframe_html : null,
				iframe_scroll: data.page_type === 'iframe' ? data.iframe_scroll : false,
			}
			
			const res = await fetch(url, {
				method: isEdit ? 'PUT' : 'POST',
				headers: {
					'Content-Type': 'application/json',
					'Authorization': `Bearer ${token}`,
				},
				body: JSON.stringify(payload),
			})
			
			if (!res.ok) throw new Error('Erro ao salvar')
			return res.json()
		},
		onSuccess: async () => {
			await queryClient.invalidateQueries({ queryKey: ['admin-pages'] })
			await queryClient.refetchQueries({ queryKey: ['admin-pages'] })
			navigate('/admin/pages')
		},
	})

	const handleSubmit = (e: React.FormEvent) => {
		e.preventDefault()
		saveMutation.mutate(formData)
	}

	// Upload de imagem para galeria
	const handleImageUpload = async (file: File) => {
		setUploading(true)
		try {
			const token = localStorage.getItem('admin_token')
			const formDataUpload = new FormData()
			formDataUpload.append('file', file)

			const res = await fetch(`${API_URL}/media/upload`, {
				method: 'POST',
				headers: { 'Authorization': `Bearer ${token}` },
				body: formDataUpload,
			})

			const data = await res.json()
			if (data.data?.url) {
				return data.data.url
			}
		} catch (error) {
			alert('Erro ao fazer upload da imagem')
		} finally {
			setUploading(false)
		}
		return ''
	}

	// Upload múltiplo de imagens
	const handleMultipleImageUpload = async (files: FileList) => {
		// Converter FileList para Array
		const filesArray = Array.from(files)
		const fileCount = filesArray.length
		console.log(`Iniciando upload de ${fileCount} imagens...`)
		
		setUploading(true)
		const uploadedPeople: GalleryPerson[] = []
		const token = localStorage.getItem('admin_token')

		try {
			// Processar cada arquivo
			for (let i = 0; i < fileCount; i++) {
				const file = filesArray[i]
				console.log(`Uploading ${i + 1}/${fileCount}: ${file.name}`)
				
				try {
					// Upload individual
					const formDataUpload = new FormData()
					formDataUpload.append('file', file)

					const res = await fetch(`${API_URL}/media/upload`, {
						method: 'POST',
						headers: { 'Authorization': `Bearer ${token}` },
						body: formDataUpload,
					})

					const data = await res.json()
					console.log(`Upload ${i + 1} response:`, data)
					
					if (data.data?.url) {
						uploadedPeople.push({
							image_url: data.data.url,
							name: '',
							role: '',
							group: formData.gallery_groups[0] || '',
							icon: '',
							link: '',
						})
						console.log(`✓ Upload ${i + 1} sucesso: ${data.data.url}`)
					} else {
						console.error(`✗ Upload ${i + 1} falhou: sem URL na resposta`)
					}
				} catch (fileError) {
					console.error(`✗ Erro no upload ${i + 1}:`, fileError)
				}
			}

			console.log(`Total de imagens processadas: ${uploadedPeople.length}`)

			// Adicionar todas as pessoas de uma vez
			if (uploadedPeople.length > 0) {
				setFormData(prev => ({
					...prev,
					gallery_data: [...prev.gallery_data, ...uploadedPeople]
				}))
				alert(`${uploadedPeople.length} de ${fileCount} imagens importadas com sucesso!`)
			} else {
				alert('Nenhuma imagem foi importada. Verifique o console para detalhes.')
			}
		} catch (error) {
			console.error('Erro geral ao importar imagens:', error)
			alert('Erro ao importar imagens. Verifique o console.')
		} finally {
			setUploading(false)
		}
	}

	// Adicionar pessoa à galeria
	const addGalleryPerson = () => {
		setFormData(prev => ({
			...prev,
			gallery_data: [...prev.gallery_data, {
				image_url: '',
				name: '',
				role: '',
				group: prev.gallery_groups[0] || '',
				icon: '',
				link: '',
			}]
		}))
	}

	// Remover pessoa da galeria
	const removeGalleryPerson = (index: number) => {
		setFormData(prev => ({
			...prev,
			gallery_data: prev.gallery_data.filter((_, i) => i !== index)
		}))
	}

	// Atualizar pessoa da galeria
	const updateGalleryPerson = (index: number, field: keyof GalleryPerson, value: string) => {
		setFormData(prev => ({
			...prev,
			gallery_data: prev.gallery_data.map((person, i) => 
				i === index ? { ...person, [field]: value } : person
			)
		}))
	}

	// Mover pessoa para cima
	const movePersonUp = (index: number) => {
		if (index === 0) return
		setFormData(prev => {
			const newData = [...prev.gallery_data]
			const temp = newData[index - 1]
			newData[index - 1] = newData[index]
			newData[index] = temp
			return { ...prev, gallery_data: newData }
		})
	}

	// Mover pessoa para baixo
	const movePersonDown = (index: number) => {
		setFormData(prev => {
			if (index >= prev.gallery_data.length - 1) return prev
			const newData = [...prev.gallery_data]
			const temp = newData[index + 1]
			newData[index + 1] = newData[index]
			newData[index] = temp
			return { ...prev, gallery_data: newData }
		})
	}

	// Drag and drop handlers com auto-scroll
	const handleDragStart = (index: number) => {
		setDraggedIndex(index)
	}

	const handleDragOver = (e: React.DragEvent, index: number) => {
		e.preventDefault()
		
		// Auto-scroll quando perto das bordas
		const container = listContainerRef.current
		if (container) {
			const rect = container.getBoundingClientRect()
			const mouseY = e.clientY
			const scrollSpeed = 8
			const edgeThreshold = 50
			
			// Limpar intervalo anterior
			if (autoScrollIntervalRef.current) {
				clearInterval(autoScrollIntervalRef.current)
				autoScrollIntervalRef.current = null
			}
			
			// Scroll para cima se perto do topo
			if (mouseY - rect.top < edgeThreshold) {
				autoScrollIntervalRef.current = setInterval(() => {
					if (container) container.scrollTop -= scrollSpeed
				}, 16)
			}
			// Scroll para baixo se perto do fundo
			else if (rect.bottom - mouseY < edgeThreshold) {
				autoScrollIntervalRef.current = setInterval(() => {
					if (container) container.scrollTop += scrollSpeed
				}, 16)
			}
		}
		
		if (draggedIndex === null || draggedIndex === index) return
		
		setFormData(prev => {
			const newData = [...prev.gallery_data]
			const draggedItem = newData[draggedIndex]
			newData.splice(draggedIndex, 1)
			newData.splice(index, 0, draggedItem)
			setDraggedIndex(index)
			return { ...prev, gallery_data: newData }
		})
	}

	const handleDragEnd = () => {
		setDraggedIndex(null)
		// Limpar intervalo de auto-scroll
		if (autoScrollIntervalRef.current) {
			clearInterval(autoScrollIntervalRef.current)
			autoScrollIntervalRef.current = null
		}
	}

	// Configuração do editor Quill
	const modules = {
		toolbar: [
			[{ 'header': [1, 2, 3, 4, 5, 6, false] }],
			[{ 'font': [] }],
			[{ 'size': ['small', false, 'large', 'huge'] }],
			['bold', 'italic', 'underline', 'strike'],
			[{ 'color': [] }, { 'background': [] }],
			[{ 'list': 'ordered'}, { 'list': 'bullet' }],
			[{ 'align': [] }],
			['link', 'image', 'video'],
			['clean']
		],
		imageResize: {
			parchment: Quill.import('parchment'),
			modules: ['Resize', 'DisplaySize'],
			handleStyles: {
				backgroundColor: 'black',
				border: 'none',
				color: 'white'
			},
			displayStyles: {
				backgroundColor: 'black',
				border: 'none',
				color: 'white',
				padding: '4px 8px',
				borderRadius: '4px'
			}
		}
	}

	const formats = [
		'header',
		'font', 'size',
		'bold', 'italic', 'underline', 'strike',
		'color', 'background',
		'list', 'bullet',
		'align',
		'link', 'image', 'video',
		'width', 'height', 'style'
	]


	return (
		<div>
			<div className="flex items-center gap-4 mb-6">
				<button
					type="button"
					onClick={() => navigate('/admin/pages')}
					className="p-2 hover:bg-muted rounded"
				>
					<ArrowLeft size={20} />
				</button>
				<h1 className="text-3xl font-bold">
					{isEdit ? 'Editar Página' : 'Nova Página'}
				</h1>
			</div>

			<form onSubmit={handleSubmit} className="space-y-6 bg-card p-6 rounded-lg border border-border">
				{/* Tipo de Página */}
				{!isEdit && (
					<div>
						<label className="block text-sm font-medium mb-2">Tipo de Página *</label>
						<div className="grid grid-cols-3 gap-4">
							<button
								type="button"
								onClick={() => setFormData(prev => ({ ...prev, page_type: 'standard' }))}
								className={`p-4 border-2 rounded-lg text-left transition-colors ${
									formData.page_type === 'standard' 
										? 'border-primary bg-primary/10' 
										: 'border-border hover:border-primary/50'
								}`}
							>
								<div className="font-semibold mb-1">Página Padrão</div>
								<div className="text-sm text-muted-foreground">Editor de texto WYSIWYG</div>
							</button>
							<button
								type="button"
								onClick={() => setFormData(prev => ({ ...prev, page_type: 'gallery' }))}
								className={`p-4 border-2 rounded-lg text-left transition-colors ${
									formData.page_type === 'gallery' 
										? 'border-primary bg-primary/10' 
										: 'border-border hover:border-primary/50'
								}`}
							>
								<div className="font-semibold mb-1">Galeria de Fotos</div>
								<div className="text-sm text-muted-foreground">Página especial com fotos e links</div>
							</button>
							<button
								type="button"
								onClick={() => setFormData(prev => ({ ...prev, page_type: 'iframe' }))}
								className={`p-4 border-2 rounded-lg text-left transition-colors ${
									formData.page_type === 'iframe' 
										? 'border-primary bg-primary/10' 
										: 'border-border hover:border-primary/50'
								}`}
							>
								<div className="font-semibold mb-1">iFrame</div>
								<div className="text-sm text-muted-foreground">Incorporar conteúdo externo</div>
							</button>
						</div>
					</div>
				)}

				{/* Título */}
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

				{/* Slug */}
				<div>
					<label className="block text-sm font-medium mb-2">Slug (URL) *</label>
					<input
						type="text"
						value={formData.slug}
						onChange={(e) => setFormData(prev => ({ ...prev, slug: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '-') }))}
						className="w-full px-3 py-2 bg-background border border-border rounded-lg font-mono"
						placeholder="exemplo-pagina"
						required
					/>
					<div className="mt-2 flex items-center gap-2">
						<p className="text-sm text-muted-foreground">
							URL: ${R2_URL}/#/p/{formData.slug || 'slug'}
						</p>
						<button
							type="button"
							onClick={() => {
								navigator.clipboard.writeText(`${R2_URL}/#/p/${formData.slug}`)
								alert('URL copiada!')
							}}
							className="flex items-center gap-1 px-2 py-1 text-xs bg-muted hover:bg-muted/80 rounded"
						>
							<Copy size={12} />
							Copiar URL
						</button>
					</div>
				</div>

				{/* Meta Description */}
				<div>
					<label className="block text-sm font-medium mb-2">Meta Descrição (SEO)</label>
					<textarea
						value={formData.meta_description}
						onChange={(e) => setFormData(prev => ({ ...prev, meta_description: e.target.value }))}
						className="w-full px-3 py-2 bg-background border border-border rounded-lg"
						rows={2}
						placeholder="Descrição para mecanismos de busca"
					/>
				</div>

				{/* Conteúdo baseado no tipo */}
				{formData.page_type === 'standard' ? (
					<div>
						<label className="block text-sm font-medium mb-2">Conteúdo</label>
						<div className="rounded-lg border border-border overflow-hidden quill-dark-theme">
							<ReactQuill
								theme="snow"
								value={formData.content}
								onChange={(content) => setFormData(prev => ({ ...prev, content }))}
								modules={modules}
								formats={formats}
								className="min-h-[400px]"
							/>
						</div>
						<style>{`
							.quill-dark-theme .ql-toolbar {
								background: hsl(var(--card));
								border: none;
								border-bottom: 1px solid hsl(var(--border));
							}
							.quill-dark-theme .ql-container {
								background: hsl(var(--background));
								border: none;
								color: hsl(var(--foreground));
								font-size: 16px;
							}
							.quill-dark-theme .ql-editor {
								min-height: 400px;
								color: hsl(var(--foreground));
							}
							.quill-dark-theme .ql-editor.ql-blank::before {
								color: hsl(var(--muted-foreground));
							}
							.quill-dark-theme .ql-stroke {
								stroke: hsl(var(--foreground));
							}
							.quill-dark-theme .ql-fill {
								fill: hsl(var(--foreground));
							}
							.quill-dark-theme .ql-picker-label {
								color: hsl(var(--foreground));
							}
							
							/* Estilos para alinhamento de imagens */
							.quill-dark-theme .ql-editor img {
								display: inline-block;
								max-width: 100%;
								height: auto;
							}
							.quill-dark-theme .ql-editor img[style*="float: left"],
							.quill-dark-theme .ql-editor img.ql-align-left {
								float: left;
								margin-right: 1rem;
								margin-bottom: 0.5rem;
							}
							.quill-dark-theme .ql-editor img[style*="float: right"],
							.quill-dark-theme .ql-editor img.ql-align-right {
								float: right;
								margin-left: 1rem;
								margin-bottom: 0.5rem;
							}
							.quill-dark-theme .ql-editor img[style*="display: block"],
							.quill-dark-theme .ql-editor img.ql-align-center {
								display: block;
								margin-left: auto;
								margin-right: auto;
							}
							
							/* Estilos para o módulo de resize */
							.quill-dark-theme .ql-editor .img-resize-handle {
								background: #000;
								border: 2px solid #fff;
								border-radius: 2px;
								width: 8px;
								height: 8px;
							}
							.quill-dark-theme .ql-editor .img-resize-display {
								background: rgba(0, 0, 0, 0.8);
								color: #fff;
								padding: 4px 8px;
								border-radius: 4px;
								font-size: 12px;
								font-family: monospace;
							}
						`}</style>
					</div>
				) : formData.page_type === 'iframe' ? (
					<div className="space-y-4">
						{/* Seletor de modo */}
						<div>
							<label className="block text-sm font-medium mb-2">Tipo de Conteúdo</label>
							<div className="flex gap-4">
								<label className="flex items-center gap-2 cursor-pointer">
									<input
										type="radio"
										name="iframe_mode"
										value="url"
										checked={formData.iframe_mode === 'url'}
										onChange={() => setFormData(prev => ({ ...prev, iframe_mode: 'url' }))}
										className="w-4 h-4"
									/>
									<span>URL Externa</span>
								</label>
								<label className="flex items-center gap-2 cursor-pointer">
									<input
										type="radio"
										name="iframe_mode"
										value="html"
										checked={formData.iframe_mode === 'html'}
										onChange={() => setFormData(prev => ({ ...prev, iframe_mode: 'html' }))}
										className="w-4 h-4"
									/>
									<span>Código HTML</span>
								</label>
							</div>
						</div>

						{/* Campo baseado no modo */}
						{formData.iframe_mode === 'url' ? (
							<div>
								<label className="block text-sm font-medium mb-2">URL do iFrame *</label>
								<input
									type="url"
									value={formData.iframe_url}
									onChange={(e) => setFormData(prev => ({ ...prev, iframe_url: e.target.value }))}
									className="w-full px-3 py-2 bg-background border border-border rounded-lg"
									placeholder="https://exemplo.com/conteudo"
									required={formData.page_type === 'iframe' && formData.iframe_mode === 'url'}
								/>
								<p className="text-sm text-muted-foreground mt-2">
									Insira a URL completa do conteúdo que deseja incorporar. Certifique-se de que o site permite ser incorporado em iframes.
								</p>
							</div>
						) : (
							<div>
								<label className="block text-sm font-medium mb-2">Código HTML *</label>
								<textarea
									value={formData.iframe_html}
									onChange={(e) => setFormData(prev => ({ ...prev, iframe_html: e.target.value }))}
									className="w-full px-3 py-2 bg-background border border-border rounded-lg font-mono text-sm"
									rows={10}
									placeholder="<iframe src='...'></iframe> ou qualquer código HTML"
									required={formData.page_type === 'iframe' && formData.iframe_mode === 'html'}
								/>
								<p className="text-sm text-muted-foreground mt-2">
									Cole o código HTML completo (ex: embed de vídeo, formulário, widget, etc). O código será renderizado diretamente na página.
								</p>
							</div>
						)}

						{/* Opção de scroll */}
						<div className="flex items-center gap-2 pt-2">
							<input
								type="checkbox"
								id="iframe_scroll"
								checked={formData.iframe_scroll}
								onChange={(e) => setFormData(prev => ({ ...prev, iframe_scroll: e.target.checked }))}
								className="w-4 h-4"
							/>
							<label htmlFor="iframe_scroll" className="text-sm font-medium cursor-pointer">
								Permitir scroll
							</label>
							<span className="text-xs text-muted-foreground">
								(permite que o conteúdo seja maior que a tela)
							</span>
						</div>
					</div>
				) : (
					<div>
						{/* Gerenciamento de Grupos */}
						<div className="mb-6 p-4 bg-card border border-border rounded-lg">
							<label className="block text-sm font-medium mb-3">Grupos (máx. 5)</label>
							<div className="flex gap-2 mb-3">
								<input
									type="text"
									value={newGroup}
									onChange={(e) => setNewGroup(e.target.value)}
									onKeyPress={(e) => {
										if (e.key === 'Enter') {
											e.preventDefault()
											if (newGroup.trim() && formData.gallery_groups.length < 5) {
												setFormData(prev => ({
													...prev,
													gallery_groups: [...prev.gallery_groups, newGroup.trim()]
												}))
												setNewGroup('')
											}
										}
									}}
									className="flex-1 px-3 py-2 bg-background border border-border rounded-lg"
									placeholder="Ex: Diretoria, Coordenação, Assessoria..."
									disabled={formData.gallery_groups.length >= 5}
								/>
								<button
									type="button"
									onClick={() => {
										if (newGroup.trim() && formData.gallery_groups.length < 5) {
											setFormData(prev => ({
												...prev,
												gallery_groups: [...prev.gallery_groups, newGroup.trim()]
											}))
											setNewGroup('')
										}
									}}
									className="px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 disabled:opacity-50"
									disabled={!newGroup.trim() || formData.gallery_groups.length >= 5}
								>
									<Plus size={16} />
								</button>
							</div>
							<div className="flex flex-wrap gap-2">
								{formData.gallery_groups.map((group, index) => (
									<div key={index} className="flex items-center gap-2 px-3 py-1.5 bg-primary/10 text-primary rounded-lg">
										<span className="text-sm font-medium">{group}</span>
										<button
											type="button"
											onClick={() => {
												setFormData(prev => ({
													...prev,
													gallery_groups: prev.gallery_groups.filter((_, i) => i !== index)
												}))
											}}
											className="hover:text-destructive"
										>
											<Trash2 size={14} />
										</button>
									</div>
								))}
							</div>
							{formData.gallery_groups.length === 0 && (
								<p className="text-sm text-muted-foreground mt-2">
									Adicione grupos para organizar as pessoas (ex: Diretoria, Coordenação, Assessoria)
								</p>
							)}
						</div>

						<div className="mb-4">
							<div className="flex items-center justify-between mb-2">
								<label className="block text-sm font-medium">Galeria de Pessoas</label>
								<div className="flex gap-2">
									<label className={`flex items-center gap-2 px-3 py-2 bg-secondary text-secondary-foreground rounded-lg hover:bg-secondary/80 cursor-pointer ${uploading ? 'opacity-50 cursor-not-allowed' : ''}`}>
										<Upload size={16} />
										{uploading ? 'Importando...' : 'Importar Imagens'}
										<input
											type="file"
											multiple
											accept="image/*"
											onChange={(e) => {
												if (e.target.files && e.target.files.length > 0) {
													handleMultipleImageUpload(e.target.files)
													e.target.value = '' // Reset input
												}
											}}
											className="hidden"
											disabled={uploading}
										/>
									</label>
									<button
										type="button"
										onClick={addGalleryPerson}
										className="flex items-center gap-2 px-3 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90"
										disabled={uploading}
									>
										<Plus size={16} />
										Adicionar Pessoa
									</button>
								</div>
							</div>
							{uploading && (
								<p className="text-sm text-muted-foreground">Fazendo upload das imagens, aguarde...</p>
							)}
						</div>

						{formData.gallery_data.length === 0 ? (
							<div className="text-center py-12 border-2 border-dashed border-border rounded-lg">
								<p className="text-muted-foreground mb-4">Nenhuma pessoa adicionada ainda</p>
								<button
									type="button"
									onClick={addGalleryPerson}
									className="px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90"
								>
									Adicionar Primeira Pessoa
								</button>
							</div>
						) : (
							<div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
								{/* Lista compacta para reordenar */}
								<div className="border border-border rounded-lg p-4">
									<h3 className="font-medium mb-3 text-sm text-muted-foreground">
										Arraste para reordenar ({formData.gallery_data.length} pessoas)
									</h3>
									<div ref={listContainerRef} className="space-y-1 max-h-[500px] overflow-y-auto">
										{formData.gallery_data.map((person, index) => (
											<div 
												key={index} 
												className={`flex items-center gap-2 p-2 rounded-lg cursor-pointer transition-colors ${
													draggedIndex === index ? 'opacity-50 bg-primary/20' : 
													editingPersonIndex === index ? 'bg-primary/10 border border-primary' : 'hover:bg-muted'
												}`}
												draggable
												onDragStart={() => handleDragStart(index)}
												onDragOver={(e) => handleDragOver(e, index)}
												onDragEnd={handleDragEnd}
												onClick={() => setEditingPersonIndex(index)}
											>
												<div className="cursor-grab active:cursor-grabbing p-1">
													<GripVertical size={16} className="text-muted-foreground" />
												</div>
												<div className="flex items-center gap-1">
													<button
														type="button"
														onClick={(e) => { e.stopPropagation(); movePersonUp(index); }}
														disabled={index === 0}
														className="p-0.5 hover:bg-muted rounded disabled:opacity-30"
													>
														<ChevronUp size={12} />
													</button>
													<button
														type="button"
														onClick={(e) => { e.stopPropagation(); movePersonDown(index); }}
														disabled={index === formData.gallery_data.length - 1}
														className="p-0.5 hover:bg-muted rounded disabled:opacity-30"
													>
														<ChevronDown size={12} />
													</button>
												</div>
												<span className="text-xs text-muted-foreground w-6">{index + 1}.</span>
												{person.image_url ? (
													<img src={person.image_url} alt="" className="w-8 h-8 rounded-full object-cover flex-shrink-0" />
												) : (
													<div className="w-8 h-8 rounded-full bg-muted flex items-center justify-center flex-shrink-0">
														<span className="text-xs">?</span>
													</div>
												)}
												<span className="text-sm truncate flex-1">{person.name || '(sem nome)'}</span>
												<button
													type="button"
													onClick={(e) => { e.stopPropagation(); removeGalleryPerson(index); if (editingPersonIndex === index) setEditingPersonIndex(null); }}
													className="p-1 text-destructive hover:bg-destructive/10 rounded opacity-50 hover:opacity-100"
												>
													<Trash2 size={14} />
												</button>
											</div>
										))}
									</div>
								</div>

								{/* Painel de edição */}
								<div className="border border-border rounded-lg p-4">
									{editingPersonIndex !== null && formData.gallery_data[editingPersonIndex] ? (
										<div className="space-y-4">
											<div className="flex items-center justify-between">
												<h3 className="font-medium">Editando: Pessoa #{editingPersonIndex + 1}</h3>
												<button
													type="button"
													onClick={() => setEditingPersonIndex(null)}
													className="text-sm text-muted-foreground hover:text-foreground"
												>
													Fechar
												</button>
											</div>

											{/* Upload de Imagem */}
											<div>
												<label className="block text-sm font-medium mb-2">Foto</label>
												{formData.gallery_data[editingPersonIndex].image_url ? (
													<div className="relative w-32 h-32">
														<img src={formData.gallery_data[editingPersonIndex].image_url} alt="" className="w-full h-full object-cover rounded-lg" />
														<button
															type="button"
															onClick={() => updateGalleryPerson(editingPersonIndex, 'image_url', '')}
															className="absolute top-1 right-1 p-1 bg-destructive text-destructive-foreground rounded"
														>
															<Trash2 size={12} />
														</button>
													</div>
												) : (
													<div className="relative">
														<input
															type="file"
															accept="image/*"
															onChange={async (e) => {
																const file = e.target.files?.[0]
																if (file) {
																	const url = await handleImageUpload(file)
																	if (url) {
																		updateGalleryPerson(editingPersonIndex, 'image_url', url)
																	}
																}
															}}
															className="w-full px-3 py-2 bg-background border border-border rounded-lg"
														/>
														{uploading && <p className="text-sm text-muted-foreground mt-1">Fazendo upload...</p>}
													</div>
												)}
											</div>

											{/* Nome */}
											<div>
												<label className="block text-sm font-medium mb-2">Nome</label>
												<input
													type="text"
													value={formData.gallery_data[editingPersonIndex].name}
													onChange={(e) => updateGalleryPerson(editingPersonIndex, 'name', e.target.value)}
													className="w-full px-3 py-2 bg-background border border-border rounded-lg"
													placeholder="Nome completo"
												/>
											</div>

											{/* Cargo */}
											<div>
												<label className="block text-sm font-medium mb-2">Cargo</label>
												<input
													type="text"
													value={formData.gallery_data[editingPersonIndex].role}
													onChange={(e) => updateGalleryPerson(editingPersonIndex, 'role', e.target.value)}
													className="w-full px-3 py-2 bg-background border border-border rounded-lg"
													placeholder="Ex: Presidente, Diretor, etc"
												/>
											</div>

											{/* Grupo */}
											<div>
												<label className="block text-sm font-medium mb-2">Grupo</label>
												<select
													value={formData.gallery_data[editingPersonIndex].group}
													onChange={(e) => updateGalleryPerson(editingPersonIndex, 'group', e.target.value)}
													className="w-full px-3 py-2 bg-background border border-border rounded-lg"
												>
													<option value="">Sem grupo</option>
													{formData.gallery_groups.map((group, gIndex) => (
														<option key={gIndex} value={group}>{group}</option>
													))}
												</select>
											</div>

											{/* Ícone */}
											<div>
												<label className="block text-sm font-medium mb-2">Ícone de Contato</label>
												<select
													value={formData.gallery_data[editingPersonIndex].icon}
													onChange={(e) => updateGalleryPerson(editingPersonIndex, 'icon', e.target.value)}
													className="w-full px-3 py-2 bg-background border border-border rounded-lg"
												>
													<option value="">Nenhum</option>
													<option value="linkedin">LinkedIn</option>
													<option value="website">Website</option>
													<option value="email">Email</option>
													<option value="phone">Telefone</option>
												</select>
											</div>

											{/* Link */}
											{formData.gallery_data[editingPersonIndex].icon && (
												<div>
													<label className="block text-sm font-medium mb-2">Link/Contato</label>
													<input
														type="text"
														value={formData.gallery_data[editingPersonIndex].link}
														onChange={(e) => updateGalleryPerson(editingPersonIndex, 'link', e.target.value)}
														className="w-full px-3 py-2 bg-background border border-border rounded-lg"
														placeholder={
															formData.gallery_data[editingPersonIndex].icon === 'linkedin' ? 'https://linkedin.com/in/...' :
															formData.gallery_data[editingPersonIndex].icon === 'website' ? 'https://...' :
															formData.gallery_data[editingPersonIndex].icon === 'email' ? 'email@exemplo.com' :
															formData.gallery_data[editingPersonIndex].icon === 'phone' ? '+55 11 99999-9999' : ''
														}
													/>
												</div>
											)}
										</div>
									) : (
										<div className="flex items-center justify-center h-full min-h-[300px] text-muted-foreground">
											<p>Clique em uma pessoa na lista para editar</p>
										</div>
									)}
								</div>
							</div>
						)}
					</div>
				)}

				{/* Publicado e Autenticação */}
				<div className="flex flex-col gap-3">
					<div className="flex items-center gap-2">
						<input
							type="checkbox"
							id="is_published"
							checked={formData.is_published}
							onChange={(e) => setFormData(prev => ({ ...prev, is_published: e.target.checked }))}
							className="w-4 h-4"
						/>
						<label htmlFor="is_published" className="text-sm font-medium cursor-pointer">
							Publicar página
						</label>
					</div>
					<div className="flex items-center gap-2">
						<input
							type="checkbox"
							id="require_auth"
							checked={formData.require_auth}
							onChange={(e) => setFormData(prev => ({ ...prev, require_auth: e.target.checked }))}
							className="w-4 h-4"
						/>
						<label htmlFor="require_auth" className="text-sm font-medium cursor-pointer">
							Somente para usuários cadastrados
						</label>
					</div>
				</div>

				{/* Botões */}
				<div className="flex gap-4 pt-4">
					<button
						type="submit"
						disabled={saveMutation.isPending}
						className="flex items-center gap-2 px-6 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 disabled:opacity-50"
					>
						<Save size={16} />
						{saveMutation.isPending ? 'Salvando...' : 'Salvar'}
					</button>
					<button
						type="button"
						onClick={() => navigate('/admin/pages')}
						className="px-6 py-2 border border-border rounded-lg hover:bg-muted"
					>
						Cancelar
					</button>
				</div>
			</form>
		</div>
	)
}
