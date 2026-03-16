import { useState, useEffect } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Save, ArrowLeft, Download, Video, FileText, FolderOpen, Loader2, X, Image } from 'lucide-react'
import FileUpload from '../../components/admin/FileUpload'
import { uploadFile } from '../../lib/upload'
import { getVideoInfo, isExternalVideoUrl, detectVideoProvider, isYouTubeUrl, isVimeoUrl } from '../../lib/youtube'
import { API_URL, R2_URL } from '../../config/env'

// Tipos de conteúdo principal
type MainContentType = 'video' | 'page' | 'file' | 'image'

// Função para extrair thumbnail da primeira página do PDF (carrega pdfjs dinamicamente)
async function extractPDFThumbnailFromURL(pdfURL: string): Promise<string | null> {
	try {
		// Import dinâmico do pdfjs
		const pdfjsLib = await import('pdfjs-dist')
		const pdfjsWorker = await import('pdfjs-dist/build/pdf.worker.min.mjs?url')
		pdfjsLib.GlobalWorkerOptions.workerSrc = pdfjsWorker.default

		// Buscar o PDF
		const response = await fetch(pdfURL)
		if (!response.ok) return null
		
		const arrayBuffer = await response.arrayBuffer()
		const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise
		const page = await pdf.getPage(1)
		
		// Escala para gerar thumbnail de boa qualidade
		const scale = 1.5
		const viewport = page.getViewport({ scale })
		
		// Criar canvas
		const canvas = document.createElement('canvas')
		const context = canvas.getContext('2d')
		if (!context) return null
		
		canvas.width = viewport.width
		canvas.height = viewport.height
		
		// Renderizar página no canvas
		await page.render({
			canvasContext: context,
			viewport: viewport,
			canvas: canvas,
		} as any).promise
		
		// Converter para data URL
		return canvas.toDataURL('image/jpeg', 0.85)
	} catch (error) {
		console.error('Erro ao extrair thumbnail do PDF:', error)
		return null
	}
}


export default function ContentForm() {
	const { id } = useParams()
	const navigate = useNavigate()
	const queryClient = useQueryClient()
	const isEdit = !!id
	const [isInitialized, setIsInitialized] = useState(false)
	const [mainContentType, setMainContentType] = useState<MainContentType>('video')
	const [isExtractingPDFThumbnail, setIsExtractingPDFThumbnail] = useState(false)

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
	
	// Função helper para navegar de volta preservando filtros
	const navigateBack = () => {
		const savedType = sessionStorage.getItem('contentList_filterType')
		const savedLimit = sessionStorage.getItem('contentList_itemsPerPage')
		const savedPage = sessionStorage.getItem('contentList_page')
		
		const params = new URLSearchParams()
		if (savedType) params.set('type', savedType)
		if (savedLimit) params.set('limit', savedLimit)
		if (savedPage) params.set('page', savedPage)
		
		const queryString = params.toString()
		navigate(`/admin/content${queryString ? `?${queryString}` : ''}`)
	}

	const [formData, setFormData] = useState({
		title: '',
		slug: '',
		description: '',
		long_description: '',
		content_type_id: 1,
		content_type_label: '',
		thumbnail_url: '',
		banner_url: '',
		video_url: '',
		trailer_url: '',
		duration: 0,
		release_year: new Date().getFullYear(),
		rating: '',
		is_featured: false,
		is_published: false,
		require_auth: false,
		category_ids: [] as number[],
		country: '',
		tags: [] as string[],
		main_content_type: 'video' as MainContentType,
	})

	const [tagInput, setTagInput] = useState('')

	const { data: categories } = useQuery({
		queryKey: ['categories'],
		queryFn: async () => {
			const res = await fetch(`${API_URL}/categories`)
			return res.json()
		},
	})

	const { data: menuItemsResponse } = useQuery({
		queryKey: ['menu-items-all'],
		queryFn: async () => {
			const res = await fetch(`${API_URL}/menu?all=true`)
			return res.json()
		},
	})

	// Buscar arquivos disponíveis
	const { data: filesResponse } = useQuery({
		queryKey: ['available-files'],
		queryFn: async () => {
			const token = localStorage.getItem('admin_token')
			const res = await fetch(`${API_URL}/files?all=true`, {
				headers: { 'Authorization': `Bearer ${token}` },
			})
			return res.json()
		},
		enabled: mainContentType === 'file',
	})

	// Buscar páginas disponíveis
	const { data: pagesResponse } = useQuery({
		queryKey: ['available-pages'],
		queryFn: async () => {
			const token = localStorage.getItem('admin_token')
			const res = await fetch(`${API_URL}/pages?all=true`, {
				headers: { 'Authorization': `Bearer ${token}` },
			})
			return res.json()
		},
		enabled: mainContentType === 'page',
	})

	const availableFiles = filesResponse?.data || []
	const availablePages = pagesResponse?.data || []

	// Extrair o array de dados da resposta
	// Tratar tanto o caso de cache antigo (array direto) quanto novo (objeto com data)
	const menuItems = Array.isArray(menuItemsResponse) 
		? menuItemsResponse // Cache antigo: array direto
		: Array.isArray(menuItemsResponse?.data) 
			? menuItemsResponse.data // Formato correto: {success: true, data: [...]}
			: []
	
	// Debug: verificar o tipo de menuItems
	if (!Array.isArray(menuItems)) {
		console.error('menuItems não é um array:', menuItems)
	}
	
	// Filtrar apenas itens do tipo 'content_type' do menu
	// Adicionar proteção extra para garantir que menuItems é um array
	const contentTypes = Array.isArray(menuItems) 
		? menuItems.filter((item: any) => item?.type === 'content_type')
		: []

	const { data: existingContent } = useQuery({
		queryKey: ['content', id],
		queryFn: async () => {
			const token = localStorage.getItem('admin_token')
			const res = await fetch(`${API_URL}/content/${id}`, {
				headers: { 'Authorization': `Bearer ${token}` },
			})
			return res.json()
		},
		enabled: isEdit,
	})

	// Não inicializar automaticamente o content_type_label para forçar seleção
	// O usuário deve escolher a seção manualmente

	useEffect(() => {
		if (existingContent?.data && !isInitialized) {
			const content = existingContent.data
			console.log('Carregando conteúdo:', content)
			console.log('Tipos disponíveis:', contentTypes)
			
			// Pegar o label do tipo de conteúdo
			let contentTypeLabel = (content as any).content_type_label || content.content_type_name || ''
			
			// Se não tiver label e houver tipos disponíveis, usar o primeiro
			if (!contentTypeLabel && contentTypes.length > 0) {
				contentTypeLabel = contentTypes[0].label
			}

			// Detectar o tipo principal - usar valor do banco se existir
			const savedMainType = content.main_content_type as MainContentType
			if (savedMainType && ['video', 'image', 'page', 'file'].includes(savedMainType)) {
				setMainContentType(savedMainType)
			} else {
				// Fallback para heurística antiga se não tiver no banco
				const slug = content.slug || ''
				
				if (slug.includes('/#/f/')) {
					setMainContentType('file')
				} else if (slug.includes('/#/p/')) {
					setMainContentType('page')
				} else {
					setMainContentType('video')
				}
			}
			
			setFormData({
				title: content.title || '',
				slug: content.slug || '',
				description: content.description || '',
				long_description: content.long_description || '',
				content_type_id: content.content_type_id || 1,
				content_type_label: contentTypeLabel,
				thumbnail_url: content.thumbnail_url || '',
				banner_url: content.banner_url || '',
				video_url: content.video_url || '',
				trailer_url: content.trailer_url || '',
				duration: content.duration || 0,
				release_year: content.release_year || new Date().getFullYear(),
				rating: content.rating || '',
				is_featured: content.is_featured || false,
				is_published: content.is_published || false,
				require_auth: content.require_auth || false,
				category_ids: content.categories?.map((c: any) => c.id) || [],
				country: content.country || '',
				tags: content.tags ? JSON.parse(content.tags) : [],
				main_content_type: content.main_content_type || 'video',
			})
			setIsInitialized(true)
		}
	}, [existingContent, contentTypes, isInitialized])

	const saveMutation = useMutation({
		mutationFn: async (data: typeof formData) => {
			const token = localStorage.getItem('admin_token')
			const url = isEdit
				? `${API_URL}/content/${id}`
				: `${API_URL}/content`
			
			const res = await fetch(url, {
				method: isEdit ? 'PUT' : 'POST',
				headers: {
					'Content-Type': 'application/json',
					'Authorization': `Bearer ${token}`,
				},
				body: JSON.stringify(data),
			})
			
			if (!res.ok) {
				const errorData = await res.json().catch(() => ({ error: 'Erro ao salvar' }))
				throw new Error(errorData.error || 'Erro ao salvar')
			}
			return res.json()
		},
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: ['admin-content'] })
			navigateBack()
		},
		onError: (error: Error) => {
			alert(`Erro ao salvar: ${error.message}`)
		},
	})

	const handleSubmit = (e: React.FormEvent) => {
		e.preventDefault()
		
		// Validação básica
		if (!formData.title) {
			alert('Por favor, preencha o título')
			return
		}
		
		if (!formData.content_type_label) {
			alert('Por favor, selecione a seção')
			return
		}
		
		// Debug: verificar dados antes de salvar
		console.log('Salvando com dados completos:', formData)
		
		// Preparar dados para envio - converter tags array para JSON string
		const dataToSave = {
			...formData,
			tags: formData.tags.length > 0 ? JSON.stringify(formData.tags) : null,
		}
		
		saveMutation.mutate(dataToSave as any)
	}

	// Handler para seleção de arquivo
	const handleFileSelect = async (fileID: string) => {
		if (!fileID) return
		const selectedFile = availableFiles.find((f: any) => f.id.toString() === fileID)
		if (selectedFile) {
			// Construir URL completa do arquivo
			const fileFullURL = `${R2_URL}/#/f/${selectedFile.slug}`
			
			// Atualizar dados básicos
			setFormData(prev => ({
				...prev,
				title: selectedFile.title,
				slug: fileFullURL,
				description: selectedFile.description || prev.description,
				// Se já tem thumbnail_url no arquivo, usar
				thumbnail_url: selectedFile.thumbnail_url || prev.thumbnail_url,
			}))

			// Se for PDF e não tiver thumbnail, extrair automaticamente
			const isPDF = selectedFile.file_type === 'application/pdf' || 
				selectedFile.file_url?.toLowerCase().endsWith('.pdf')
			
			if (isPDF && !selectedFile.thumbnail_url && selectedFile.file_url) {
				setIsExtractingPDFThumbnail(true)
				try {
					const thumbnailDataURL = await extractPDFThumbnailFromURL(selectedFile.file_url)
					if (thumbnailDataURL) {
						// Converter data URL para blob e fazer upload
						const response = await fetch(thumbnailDataURL)
						const blob = await response.blob()
						const file = new File([blob], 'pdf-thumbnail.jpg', { type: 'image/jpeg' })
						
						// Fazer upload da thumbnail
						const uploadedURL = await uploadFile(file)
						if (uploadedURL) {
							setFormData(prev => ({
								...prev,
								thumbnail_url: uploadedURL,
							}))
						}
					}
				} catch (error) {
					console.error('Erro ao extrair thumbnail do PDF:', error)
				} finally {
					setIsExtractingPDFThumbnail(false)
				}
			}
		}
	}

	// Handler para seleção de página
	const handlePageSelect = (pageID: string) => {
		if (!pageID) return
		const selectedPage = availablePages.find((p: any) => p.id.toString() === pageID)
		if (selectedPage) {
			// Construir URL completa da página
			const pageFullURL = `${R2_URL}/#/p/${selectedPage.slug}`
			
			setFormData(prev => ({
				...prev,
				title: selectedPage.title,
				slug: pageFullURL,
				description: selectedPage.description || prev.description,
			}))
		}
	}

	const generateSlug = (title: string) => {
		return title
			.toLowerCase()
			.normalize('NFD')
			.replace(/[\u0300-\u036f]/g, '')
			.replace(/[^a-z0-9]+/g, '_')
			.replace(/(^_|_$)/g, '')
	}

	const handleTitleChange = (title: string) => {
		setFormData(prev => {
			// Não sobrescrever o slug se já for uma URL completa
			const isExternalURL = prev.slug.startsWith('http://') || prev.slug.startsWith('https://')
			return {
				...prev,
				title,
				slug: isExternalURL ? prev.slug : generateSlug(title),
			}
		})
	}

	const handleFetchVideoData = async () => {
		if (!formData.video_url) {
			alert('Por favor, insira a URL do vídeo primeiro')
			return
		}

		if (!isExternalVideoUrl(formData.video_url)) {
			alert('A URL fornecida não é do YouTube ou Vimeo')
			return
		}

		const provider = detectVideoProvider(formData.video_url)
		const providerName = provider === 'youtube' ? 'YouTube' : 'Vimeo'

		const info = await getVideoInfo(formData.video_url)
		if (info) {
			setFormData(prev => ({
				...prev,
				title: info.title,
				slug: generateSlug(info.title),
				thumbnail_url: info.thumbnail,
				description: prev.description || `Vídeo por ${info.author}`,
				duration: info.duration || prev.duration,
			}))
			alert(`Dados do ${providerName} importados com sucesso!`)
		} else {
			alert(`Não foi possível buscar dados do ${providerName}`)
		}
	}

	// Aguardar carregamento dos tipos de conteúdo para novo conteúdo
	// Só mostra loading se ainda não tentou carregar (menuItemsResponse é undefined)
	if (!isEdit && !menuItemsResponse) {
		return (
			<div className="max-w-4xl">
				<div className="flex items-center gap-4 mb-6">
					<button
						type="button"
						onClick={navigateBack}
						className="p-2 hover:bg-muted rounded"
					>
						<ArrowLeft size={20} />
					</button>
					<h1 className="text-3xl font-bold">Novo Conteúdo</h1>
				</div>
				<div className="flex items-center justify-center p-12 bg-card rounded-lg border border-border">
					<div className="text-center">
						<div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
						<p className="text-muted-foreground">Carregando tipos de conteúdo...</p>
					</div>
				</div>
			</div>
		)
	}

	return (
		<form onSubmit={handleSubmit} className="max-w-4xl">
			<div className="flex items-center gap-4 mb-6">
				<button
					type="button"
					onClick={navigateBack}
					className="p-2 hover:bg-muted rounded"
				>
					<ArrowLeft size={20} />
				</button>
				<h1 className="text-3xl font-bold">{isEdit ? 'Editar Conteúdo' : 'Novo Conteúdo'}</h1>
			</div>

			{/* Seleção do Tipo de Conteúdo */}
			<div className="bg-card p-6 rounded-lg border border-border mb-6">
				<h2 className="text-lg font-semibold mb-4">Tipo de Conteúdo</h2>
				<div className="grid grid-cols-4 gap-4">
					<button
						type="button"
						onClick={() => {
							setMainContentType('video')
							setFormData(prev => ({ ...prev, main_content_type: 'video' }))
						}}
						className={`flex flex-col items-center gap-3 p-6 rounded-lg border-2 transition-all ${
							mainContentType === 'video'
								? 'border-primary bg-primary/10 text-primary'
								: 'border-border hover:border-primary/50 hover:bg-muted'
						}`}
					>
						<Video size={32} />
						<span className="font-medium">Vídeos</span>
					</button>
					<button
						type="button"
						onClick={() => {
							setMainContentType('image')
							setFormData(prev => ({ ...prev, main_content_type: 'image' }))
						}}
						className={`flex flex-col items-center gap-3 p-6 rounded-lg border-2 transition-all ${
							mainContentType === 'image'
								? 'border-pink-500 bg-pink-500/10 text-pink-500'
								: 'border-border hover:border-pink-500/50 hover:bg-muted'
						}`}
					>
						<Image size={32} />
						<span className="font-medium">Imagens</span>
					</button>
					<button
						type="button"
						onClick={() => {
							setMainContentType('page')
							setFormData(prev => ({ ...prev, main_content_type: 'page' }))
						}}
						className={`flex flex-col items-center gap-3 p-6 rounded-lg border-2 transition-all ${
							mainContentType === 'page'
								? 'border-primary bg-primary/10 text-primary'
								: 'border-border hover:border-primary/50 hover:bg-muted'
						}`}
					>
						<FileText size={32} />
						<span className="font-medium">Páginas</span>
					</button>
					<button
						type="button"
						onClick={() => {
							setMainContentType('file')
							setFormData(prev => ({ ...prev, main_content_type: 'file' }))
						}}
						className={`flex flex-col items-center gap-3 p-6 rounded-lg border-2 transition-all ${
							mainContentType === 'file'
								? 'border-primary bg-primary/10 text-primary'
								: 'border-border hover:border-primary/50 hover:bg-muted'
						}`}
					>
						<FolderOpen size={32} />
						<span className="font-medium">Arquivos</span>
					</button>
				</div>
			</div>

			{/* Opções de Vídeo - Importação YouTube/Vimeo ou Upload */}
			{mainContentType === 'video' && (
				<>
					{/* Importação Rápida do YouTube ou Vimeo */}
					<div className={`space-y-4 p-6 rounded-lg border-2 mb-6 ${
						isVimeoUrl(formData.video_url) 
							? 'bg-gradient-to-r from-cyan-500/10 to-cyan-600/10 border-cyan-500/30'
							: 'bg-gradient-to-r from-red-500/10 to-red-600/10 border-red-500/30'
					}`}>
						<div className="flex items-start gap-3">
							<div className={`flex-shrink-0 w-10 h-10 rounded-full flex items-center justify-center text-white font-bold ${
								isVimeoUrl(formData.video_url) ? 'bg-cyan-500' : 'bg-red-500'
							}`}>
								1
							</div>
							<div className="flex-1">
								<h2 className="text-xl font-semibold mb-2">🎬 Importação Rápida (YouTube ou Vimeo)</h2>
								<p className="text-sm text-muted-foreground mb-4">
									Cole a URL do vídeo do <span className="text-red-500 font-medium">YouTube</span> ou <span className="text-cyan-500 font-medium">Vimeo</span> e clique em "Importar" para preencher automaticamente título, thumbnail e descrição.
								</p>
								
								<div className="flex gap-2">
									<input
										type="url"
										value={formData.video_url}
										onChange={(e) => setFormData(prev => ({ ...prev, video_url: e.target.value }))}
										className="flex-1 px-3 py-2 bg-background border border-border rounded-lg"
										placeholder="https://www.youtube.com/watch?v=... ou https://vimeo.com/..."
									/>
									{isExternalVideoUrl(formData.video_url) && (
										<button
											type="button"
											onClick={handleFetchVideoData}
											className={`flex items-center gap-2 px-6 py-2 text-white rounded-lg font-semibold ${
												isVimeoUrl(formData.video_url) 
													? 'bg-cyan-500 hover:bg-cyan-600' 
													: 'bg-red-500 hover:bg-red-600'
											}`}
											title="Importar título e thumbnail"
										>
											<Download size={16} />
											Importar do {isVimeoUrl(formData.video_url) ? 'Vimeo' : 'YouTube'}
										</button>
									)}
								</div>
								
								{/* Indicador de plataforma detectada */}
								{formData.video_url && (
									<div className="mt-3 flex items-center gap-2 text-sm">
										{isYouTubeUrl(formData.video_url) && (
											<span className="flex items-center gap-1 px-2 py-1 bg-red-500/20 text-red-400 rounded">
												<Video size={14} /> YouTube detectado
											</span>
										)}
										{isVimeoUrl(formData.video_url) && (
											<span className="flex items-center gap-1 px-2 py-1 bg-cyan-500/20 text-cyan-400 rounded">
												<Video size={14} /> Vimeo detectado
											</span>
										)}
										{!isExternalVideoUrl(formData.video_url) && formData.video_url.startsWith('http') && (
											<span className="text-muted-foreground">
												URL não reconhecida como YouTube ou Vimeo
											</span>
										)}
									</div>
								)}
							</div>
						</div>
					</div>

					{/* Upload de Vídeo - só aparece se allowDirectUpload estiver habilitado */}
					{allowDirectUpload && (
						<div className="space-y-4 bg-gradient-to-r from-blue-500/10 to-blue-600/10 p-6 rounded-lg border-2 border-blue-500/30 mb-6">
							<div className="flex items-start gap-3">
								<div className="flex-shrink-0 w-10 h-10 bg-blue-500 rounded-full flex items-center justify-center text-white font-bold">
									2
								</div>
								<div className="flex-1">
									<h2 className="text-xl font-semibold mb-2">📤 Upload de Vídeo</h2>
									<p className="text-sm text-muted-foreground mb-4">
										Faça upload do seu vídeo diretamente para o servidor. Formatos aceitos: MP4, WebM, MOV.
									</p>
									
									<FileUpload
										label=""
										accept="video/*"
										value={formData.video_url}
										onChange={(url) => setFormData(prev => ({ ...prev, video_url: url }))}
										onUpload={uploadFile}
										recommendedSize="Máximo 500MB"
										aspectRatio="16:9 recomendado"
										preview={false}
									/>
								</div>
							</div>
						</div>
					)}

					<div className="text-center mb-6">
						<div className="inline-flex items-center gap-3 text-muted-foreground">
							<div className="h-px bg-border flex-1 w-32"></div>
							<span className="text-sm font-medium">OU preencha manualmente</span>
							<div className="h-px bg-border flex-1 w-32"></div>
						</div>
					</div>
				</>
			)}

			{/* Seleção de Arquivo Existente */}
			{mainContentType === 'file' && (
				<div className="bg-gradient-to-r from-green-500/10 to-green-600/10 p-6 rounded-lg border-2 border-green-500/30 mb-6">
					<div className="flex items-start gap-3">
						<div className="flex-shrink-0 w-10 h-10 bg-green-500 rounded-full flex items-center justify-center text-white">
							<FolderOpen size={20} />
						</div>
						<div className="flex-1">
							<h2 className="text-xl font-semibold mb-2">📁 Selecionar Arquivo Cadastrado</h2>
							<p className="text-sm text-muted-foreground mb-4">
								Selecione um arquivo já cadastrado para preencher automaticamente o título e URL.
							</p>
							
							<select
								onChange={(e) => handleFileSelect(e.target.value)}
								className="w-full px-3 py-2 bg-background border border-border rounded-lg"
								disabled={isExtractingPDFThumbnail}
							>
								<option value="">Selecione um arquivo...</option>
								{availableFiles.filter((f: any) => f.is_published).map((file: any) => (
									<option key={file.id} value={file.id}>
										{file.title} ({file.file_name})
									</option>
								))}
							</select>

							{/* Indicador de extração de thumbnail */}
							{isExtractingPDFThumbnail && (
								<div className="mt-3 flex items-center gap-2 text-green-500">
									<Loader2 size={16} className="animate-spin" />
									<span className="text-sm">Extraindo thumbnail do PDF...</span>
								</div>
							)}
						</div>
					</div>
				</div>
			)}

			{/* Seleção de Página Existente */}
			{mainContentType === 'page' && (
				<div className="bg-gradient-to-r from-purple-500/10 to-purple-600/10 p-6 rounded-lg border-2 border-purple-500/30 mb-6">
					<div className="flex items-start gap-3">
						<div className="flex-shrink-0 w-10 h-10 bg-purple-500 rounded-full flex items-center justify-center text-white">
							<FileText size={20} />
						</div>
						<div className="flex-1">
							<h2 className="text-xl font-semibold mb-2">📄 Selecionar Página Cadastrada</h2>
							<p className="text-sm text-muted-foreground mb-4">
								Selecione uma página já cadastrada para preencher automaticamente o título e URL.
							</p>
							
							<select
								onChange={(e) => handlePageSelect(e.target.value)}
								className="w-full px-3 py-2 bg-background border border-border rounded-lg"
							>
								<option value="">Selecione uma página...</option>
								{availablePages.filter((p: any) => p.is_published).map((page: any) => (
									<option key={page.id} value={page.id}>
										{page.title}
									</option>
								))}
							</select>
						</div>
					</div>
				</div>
			)}

			<div className="space-y-6 bg-card p-6 rounded-lg border border-border">
				{/* Informações Básicas */}
				<div className="space-y-4">
					<h2 className="text-xl font-semibold">Informações Básicas</h2>
					
					<div>
						<label className="block text-sm font-medium mb-2">Título *</label>
						<input
							type="text"
							value={formData.title}
							onChange={(e) => handleTitleChange(e.target.value)}
							className="w-full px-3 py-2 bg-background border border-border rounded-lg"
							required
						/>
					</div>

					<div>
						<label className="block text-sm font-medium mb-2">Slug (URL) *</label>
						<input
							type="text"
							value={formData.slug}
							onChange={(e) => setFormData(prev => ({ ...prev, slug: e.target.value }))}
							className="w-full px-3 py-2 bg-background border border-border rounded-lg font-mono text-sm"
							required
							placeholder="meu-video ou https://exemplo.com/video"
						/>
						<p className="text-xs text-muted-foreground mt-1">
							URL completa: ${R2_URL}/#/watch/{formData.slug}
						</p>
						<p className="text-xs text-yellow-500 mt-1">
							💡 Você pode usar um slug simples (ex: "meu-video") ou uma URL completa externa
						</p>
					</div>

					<div>
						<label className="block text-sm font-medium mb-2">Seção *</label>
						<select
							value={formData.content_type_label || ''}
							onChange={(e) => {
								const selectedLabel = e.target.value
								const selectedType = contentTypes.find((t: any) => t.label === selectedLabel)
								setFormData(prev => ({ 
									...prev, 
									content_type_label: selectedLabel,
									content_type_id: selectedType ? selectedType.id : prev.content_type_id
								}))
							}}
							className="w-full px-3 py-2 bg-background border border-border rounded-lg"
							disabled={contentTypes.length === 0}
							required
						>
							<option value="">Selecione...</option>
							{contentTypes.map((type: any) => (
								<option key={type.id} value={type.label}>
									{type.label}
								</option>
							))}
						</select>
						{contentTypes.length === 0 && (
							<p className="text-xs text-muted-foreground mt-1">
								Aguardando dados do servidor...
							</p>
						)}
					</div>

					<div>
						<label className="block text-sm font-medium mb-2">Descrição Curta *</label>
						<textarea
							value={formData.description}
							onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
							className="w-full px-3 py-2 bg-background border border-border rounded-lg"
							rows={3}
							required
						/>
					</div>

					<div>
						<label className="block text-sm font-medium mb-2">Descrição Completa</label>
						<textarea
							value={formData.long_description}
							onChange={(e) => setFormData(prev => ({ ...prev, long_description: e.target.value }))}
							className="w-full px-3 py-2 bg-background border border-border rounded-lg"
							rows={6}
						/>
					</div>
				</div>

				{/* Mídias */}
				<div className="space-y-4">
					<h2 className="text-xl font-semibold">Mídias</h2>
					
					<FileUpload
						label={mainContentType === 'image' ? 'Imagem' : 'Thumbnail (Capa)'}
						accept="image/*"
						value={formData.thumbnail_url}
						onChange={(url) => setFormData(prev => ({ ...prev, thumbnail_url: url }))}
						onUpload={uploadFile}
						recommendedSize={mainContentType === 'image' ? '1920x1080px' : '300x450px'}
						aspectRatio={mainContentType === 'image' ? '16:9 ou livre' : '2:3 (Retrato)'}
					/>

					{mainContentType !== 'image' && (
						<div>
							<FileUpload
								label="Banner (Imagem de Fundo) - Opcional"
								accept="image/*"
								value={formData.banner_url}
								onChange={(url) => setFormData(prev => ({ ...prev, banner_url: url }))}
								onUpload={uploadFile}
								recommendedSize="1920x1080px"
								aspectRatio="16:9 (Paisagem)"
							/>
							<p className="text-xs text-muted-foreground mt-1">
								💡 O banner é opcional. Se não informado, será usado um fundo padrão.
							</p>
						</div>
					)}

					{/* URL do Trailer - Apenas para vídeos */}
					{mainContentType === 'video' && (
						<div>
							<label className="block text-sm font-medium mb-2">URL do Trailer</label>
							<input
								type="url"
								value={formData.trailer_url}
								onChange={(e) => setFormData(prev => ({ ...prev, trailer_url: e.target.value }))}
								className="w-full px-3 py-2 bg-background border border-border rounded-lg"
								placeholder="https://... ou https://youtube.com/watch?v=..."
							/>
							<p className="text-xs text-muted-foreground mt-1">
								💡 Aceita URLs do YouTube (será convertido para embed automaticamente)
							</p>
						</div>
					)}
				</div>

				{/* Detalhes */}
				<div className="space-y-4">
					<h2 className="text-xl font-semibold">Detalhes</h2>
					
					{/* Duração, Ano e Classificação - Ocultos para tipo Imagem */}
					{mainContentType !== 'image' && (
						<div className="grid grid-cols-3 gap-4">
							<div>
								<label className="block text-sm font-medium mb-2">Duração (minutos)</label>
								<input
									type="number"
									value={formData.duration}
									onChange={(e) => setFormData(prev => ({ ...prev, duration: Number(e.target.value) }))}
									className="w-full px-3 py-2 bg-background border border-border rounded-lg"
								/>
							</div>

							<div>
								<label className="block text-sm font-medium mb-2">Ano de Lançamento</label>
								<input
									type="number"
									value={formData.release_year}
									onChange={(e) => setFormData(prev => ({ ...prev, release_year: Number(e.target.value) }))}
									className="w-full px-3 py-2 bg-background border border-border rounded-lg"
								/>
							</div>

							<div>
								<label className="block text-sm font-medium mb-2">Classificação</label>
								<input
									type="text"
									value={formData.rating}
									onChange={(e) => setFormData(prev => ({ ...prev, rating: e.target.value }))}
									className="w-full px-3 py-2 bg-background border border-border rounded-lg"
									placeholder="L, 10, 12, 14, 16, 18"
								/>
							</div>
						</div>
					)}

					{/* País */}
					<div>
						<label className="block text-sm font-medium mb-2">País</label>
						<input
							type="text"
							value={formData.country}
							onChange={(e) => setFormData(prev => ({ ...prev, country: e.target.value }))}
							className="w-full px-3 py-2 bg-background border border-border rounded-lg"
							placeholder="Ex: Brasil, Estados Unidos, Portugal..."
						/>
					</div>

					{/* Tags */}
					<div>
						<label className="block text-sm font-medium mb-2">Tags</label>
						<div className="flex gap-2 mb-2">
							<input
								type="text"
								value={tagInput}
								onChange={(e) => setTagInput(e.target.value)}
								onKeyDown={(e) => {
									if (e.key === 'Enter') {
										e.preventDefault()
										const newTag = tagInput.trim()
										if (newTag && !formData.tags.includes(newTag)) {
											setFormData(prev => ({ ...prev, tags: [...prev.tags, newTag] }))
											setTagInput('')
										}
									}
								}}
								className="flex-1 px-3 py-2 bg-background border border-border rounded-lg"
								placeholder="Digite uma tag e pressione Enter"
							/>
							<button
								type="button"
								onClick={() => {
									const newTag = tagInput.trim()
									if (newTag && !formData.tags.includes(newTag)) {
										setFormData(prev => ({ ...prev, tags: [...prev.tags, newTag] }))
										setTagInput('')
									}
								}}
								className="px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90"
							>
								Adicionar
							</button>
						</div>
						{formData.tags.length > 0 && (
							<div className="flex flex-wrap gap-2">
								{formData.tags.map((tag, index) => (
									<span
										key={index}
										className="inline-flex items-center gap-1 px-3 py-1 bg-primary/20 text-primary rounded-full text-sm"
									>
										{tag}
										<button
											type="button"
											onClick={() => setFormData(prev => ({
												...prev,
												tags: prev.tags.filter((_, i) => i !== index)
											}))}
											className="hover:text-destructive"
										>
											<X size={14} />
										</button>
									</span>
								))}
							</div>
						)}
						<p className="text-xs text-muted-foreground mt-2">
							💡 Tags serão usadas para busca e filtros futuros
						</p>
					</div>
				</div>

				{/* Categorias */}
				<div className="space-y-4">
					<h2 className="text-xl font-semibold">Categorias</h2>
					<div className="grid grid-cols-2 md:grid-cols-3 gap-3">
						{categories?.data?.map((category: any) => (
							<label key={category.id} className="flex items-center gap-2 cursor-pointer">
								<input
									type="checkbox"
									checked={formData.category_ids.includes(category.id)}
									onChange={(e) => {
										setFormData(prev => ({
											...prev,
											category_ids: e.target.checked
												? [...prev.category_ids, category.id]
												: prev.category_ids.filter(id => id !== category.id)
										}))
									}}
									className="w-4 h-4"
								/>
								<span>{category.name}</span>
							</label>
						))}
					</div>
				</div>

				{/* Opções */}
				<div className="space-y-4">
					<h2 className="text-xl font-semibold">Opções</h2>
					
					<label className="flex items-center gap-2 cursor-pointer">
						<input
							type="checkbox"
							checked={formData.is_featured}
							onChange={(e) => setFormData(prev => ({ ...prev, is_featured: e.target.checked }))}
							className="w-4 h-4"
						/>
						<span>Destacar na página inicial</span>
					</label>

					<label className="flex items-center gap-2 cursor-pointer">
						<input
							type="checkbox"
							checked={formData.is_published}
							onChange={(e) => setFormData(prev => ({ ...prev, is_published: e.target.checked }))}
							className="w-4 h-4"
						/>
						<span>Publicar (tornar visível)</span>
					</label>

					<label className="flex items-center gap-2 cursor-pointer">
						<input
							type="checkbox"
							checked={formData.require_auth}
							onChange={(e) => setFormData(prev => ({ ...prev, require_auth: e.target.checked }))}
							className="w-4 h-4"
						/>
						<div className="flex items-center gap-2">
							<span>Somente logados</span>
							<span 
								className="inline-flex items-center justify-center w-4 h-4 rounded-full bg-muted text-muted-foreground text-xs cursor-help" 
								title="O conteúdo aparecerá no trilho, mas com uma máscara escurecida e ícone de cadeado. Ao clicar, o usuário será direcionado para fazer login."
							>
								i
							</span>
						</div>
					</label>
				</div>

				{/* Botões */}
				<div className="flex gap-4 pt-4">
					<button
						type="submit"
						disabled={saveMutation.isPending}
						className="flex items-center gap-2 px-6 py-3 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 disabled:opacity-50"
					>
						<Save size={20} />
						{saveMutation.isPending ? 'Salvando...' : 'Salvar'}
					</button>
					<button
						type="button"
						onClick={navigateBack}
						className="px-6 py-3 bg-secondary text-secondary-foreground rounded-lg hover:bg-secondary/90"
					>
						Cancelar
					</button>
				</div>
			</div>
		</form>
	)
}
