import { useState, useEffect, useRef } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Save, ArrowLeft, Copy, Upload, X, Image, Loader2 } from 'lucide-react'
import { API_URL, R2_URL } from '../../config/env'
import * as pdfjsLib from 'pdfjs-dist'
import pdfjsWorker from 'pdfjs-dist/build/pdf.worker.min.mjs?url'

// Configurar worker do PDF.js usando import local
pdfjsLib.GlobalWorkerOptions.workerSrc = pdfjsWorker


interface FileRecord {
	id: number
	title: string
	slug: string
	description?: string
	file_url: string
	file_name: string
	file_type?: string
	file_size?: number
	thumbnail_url?: string
	is_published: boolean
	created_at: string
	updated_at: string
}

// Função para extrair thumbnail da primeira página do PDF
// Gera imagem otimizada com máximo de 400px de largura para carregamento rápido
async function extractPDFThumbnail(file: File): Promise<Blob | null> {
	try {
		const arrayBuffer = await file.arrayBuffer()
		const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise
		const page = await pdf.getPage(1)
		
		// Calcular escala para thumbnail de no máximo 400px de largura
		const MAX_WIDTH = 400
		const originalViewport = page.getViewport({ scale: 1 })
		const scale = MAX_WIDTH / originalViewport.width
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
		
		// Converter para blob JPEG com qualidade 80% (bom equilíbrio tamanho/qualidade)
		return new Promise((resolve) => {
			canvas.toBlob((blob) => {
				resolve(blob)
			}, 'image/jpeg', 0.80)
		})
	} catch (error) {
		console.error('Erro ao extrair thumbnail do PDF:', error)
		return null
	}
}

function formatFileSize(bytes?: number): string {
	if (!bytes) return '-'
	if (bytes < 1024) return `${bytes} B`
	if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
	return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

function getFileIcon(fileType?: string): string {
	if (!fileType) return '📄'
	if (fileType.startsWith('image/')) return '🖼️'
	if (fileType.startsWith('video/')) return '🎬'
	if (fileType.startsWith('audio/')) return '🎵'
	if (fileType.includes('pdf')) return '📕'
	if (fileType.includes('word') || fileType.includes('document')) return '📘'
	if (fileType.includes('excel') || fileType.includes('spreadsheet')) return '📗'
	if (fileType.includes('powerpoint') || fileType.includes('presentation')) return '📙'
	if (fileType.includes('zip') || fileType.includes('rar') || fileType.includes('tar')) return '📦'
	return '📄'
}

export default function FileForm() {
	const { id } = useParams()
	const navigate = useNavigate()
	const queryClient = useQueryClient()
	const isEdit = !!id
	const fileInputRef = useRef<HTMLInputElement>(null)

	const [formData, setFormData] = useState({
		title: '',
		slug: '',
		description: '',
		is_published: false,
	})

	const [selectedFile, setSelectedFile] = useState<File | null>(null)
	const [currentFile, setCurrentFile] = useState<{
		url: string
		name: string
		type?: string
		size?: number
		thumbnail_url?: string
	} | null>(null)
	const [pdfThumbnail, setPdfThumbnail] = useState<Blob | null>(null)
	const [pdfThumbnailPreview, setPdfThumbnailPreview] = useState<string | null>(null)
	const [isExtractingThumbnail, setIsExtractingThumbnail] = useState(false)

	// Buscar arquivo se estiver editando
	const { data: fileData } = useQuery({
		queryKey: ['file', id],
		queryFn: async () => {
			const token = localStorage.getItem('admin_token')
			const res = await fetch(`${API_URL}/files?all=true`, {
				headers: {
					'Authorization': `Bearer ${token}`,
				},
			})
			const data = await res.json()
			const file = data.data?.find((f: FileRecord) => f.id === parseInt(id!))
			return file
		},
		enabled: isEdit,
		staleTime: 0,
		gcTime: 0,
	})

	useEffect(() => {
		if (fileData) {
			setFormData({
				title: fileData.title || '',
				slug: fileData.slug || '',
				description: fileData.description || '',
				is_published: Boolean(fileData.is_published),
			})
			setCurrentFile({
				url: fileData.file_url,
				name: fileData.file_name,
				type: fileData.file_type,
				size: fileData.file_size,
				thumbnail_url: fileData.thumbnail_url,
			})
		}
	}, [fileData])

	const saveMutation = useMutation({
		mutationFn: async (data: typeof formData) => {
			const token = localStorage.getItem('admin_token')
			const url = isEdit
				? `${API_URL}/files/${id}`
				: `${API_URL}/files`

			const formDataToSend = new FormData()
			formDataToSend.append('title', data.title)
			formDataToSend.append('slug', data.slug)
			formDataToSend.append('description', data.description || '')
			formDataToSend.append('is_published', data.is_published.toString())

			if (selectedFile) {
				formDataToSend.append('file', selectedFile)
			}

			// Enviar thumbnail do PDF se existir
			if (pdfThumbnail) {
				formDataToSend.append('thumbnail', pdfThumbnail, 'thumbnail.jpg')
			}

			const res = await fetch(url, {
				method: isEdit ? 'PUT' : 'POST',
				headers: {
					'Authorization': `Bearer ${token}`,
				},
				body: formDataToSend,
			})

			if (!res.ok) {
				const errorData = await res.json()
				throw new Error(errorData.error || 'Erro ao salvar')
			}
			return res.json()
		},
		onSuccess: async () => {
			await queryClient.invalidateQueries({ queryKey: ['admin-files'] })
			await queryClient.refetchQueries({ queryKey: ['admin-files'] })
			navigate('/admin/files')
		},
	})

	const handleSubmit = (e: React.FormEvent) => {
		e.preventDefault()

		if (!isEdit && !selectedFile) {
			alert('Por favor, selecione um arquivo para upload')
			return
		}

		saveMutation.mutate(formData)
	}

	const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
		const file = e.target.files?.[0]
		if (file) {
			setSelectedFile(file)
			// Auto-preencher título se estiver vazio
			if (!formData.title) {
				const nameWithoutExt = file.name.replace(/\.[^/.]+$/, '')
				setFormData(prev => ({
					...prev,
					title: nameWithoutExt,
					slug: nameWithoutExt
						.toLowerCase()
						.normalize('NFD')
						.replace(/[\u0300-\u036f]/g, '')
						.replace(/[^a-z0-9]+/g, '-')
						.replace(/(^-|-$)/g, ''),
				}))
			}

			// Extrair thumbnail se for PDF
			if (file.type === 'application/pdf') {
				setIsExtractingThumbnail(true)
				try {
					const thumbnail = await extractPDFThumbnail(file)
					if (thumbnail) {
						setPdfThumbnail(thumbnail)
						setPdfThumbnailPreview(URL.createObjectURL(thumbnail))
					}
				} catch (error) {
					console.error('Erro ao extrair thumbnail:', error)
				} finally {
					setIsExtractingThumbnail(false)
				}
			} else {
				// Limpar thumbnail se não for PDF
				setPdfThumbnail(null)
				if (pdfThumbnailPreview) {
					URL.revokeObjectURL(pdfThumbnailPreview)
					setPdfThumbnailPreview(null)
				}
			}
		}
	}

	const handleDrop = async (e: React.DragEvent) => {
		e.preventDefault()
		const file = e.dataTransfer.files?.[0]
		if (file) {
			setSelectedFile(file)
			if (!formData.title) {
				const nameWithoutExt = file.name.replace(/\.[^/.]+$/, '')
				setFormData(prev => ({
					...prev,
					title: nameWithoutExt,
					slug: nameWithoutExt
						.toLowerCase()
						.normalize('NFD')
						.replace(/[\u0300-\u036f]/g, '')
						.replace(/[^a-z0-9]+/g, '-')
						.replace(/(^-|-$)/g, ''),
				}))
			}

			// Extrair thumbnail se for PDF
			if (file.type === 'application/pdf') {
				setIsExtractingThumbnail(true)
				try {
					const thumbnail = await extractPDFThumbnail(file)
					if (thumbnail) {
						setPdfThumbnail(thumbnail)
						setPdfThumbnailPreview(URL.createObjectURL(thumbnail))
					}
				} catch (error) {
					console.error('Erro ao extrair thumbnail:', error)
				} finally {
					setIsExtractingThumbnail(false)
				}
			} else {
				setPdfThumbnail(null)
				if (pdfThumbnailPreview) {
					URL.revokeObjectURL(pdfThumbnailPreview)
					setPdfThumbnailPreview(null)
				}
			}
		}
	}

	const handleDragOver = (e: React.DragEvent) => {
		e.preventDefault()
	}

	const clearSelectedFile = () => {
		setSelectedFile(null)
		setPdfThumbnail(null)
		if (pdfThumbnailPreview) {
			URL.revokeObjectURL(pdfThumbnailPreview)
			setPdfThumbnailPreview(null)
		}
		if (fileInputRef.current) {
			fileInputRef.current.value = ''
		}
	}

	return (
		<div>
			<div className="flex items-center gap-4 mb-6">
				<button
					type="button"
					onClick={() => navigate('/admin/files')}
					className="p-2 hover:bg-muted rounded"
				>
					<ArrowLeft size={20} />
				</button>
				<h1 className="text-3xl font-bold">
					{isEdit ? 'Editar Arquivo' : 'Novo Arquivo'}
				</h1>
			</div>

			<form onSubmit={handleSubmit} className="space-y-6 bg-card p-6 rounded-lg border border-border">
				{/* Upload de Arquivo */}
				<div>
					<label className="block text-sm font-medium mb-2">
						Arquivo {!isEdit && '*'}
					</label>

					{/* Arquivo atual (modo edição) */}
					{isEdit && currentFile && !selectedFile && (
						<div className="mb-4 p-4 bg-muted rounded-lg">
							<div className="flex items-center gap-3">
								<span className="text-3xl">{getFileIcon(currentFile.type)}</span>
								<div className="flex-1">
									<div className="font-medium">{currentFile.name}</div>
									<div className="text-sm text-muted-foreground">
										{currentFile.type} • {formatFileSize(currentFile.size)}
									</div>
								</div>
								<a
									href={currentFile.url}
									target="_blank"
									rel="noopener noreferrer"
									className="px-3 py-1 text-sm bg-primary text-primary-foreground rounded hover:bg-primary/90"
								>
									Visualizar
								</a>
							</div>
							<p className="text-sm text-muted-foreground mt-2">
								Selecione um novo arquivo abaixo para substituir o atual
							</p>
						</div>
					)}

					{/* Novo arquivo selecionado */}
					{selectedFile && (
						<div className="mb-4 p-4 bg-green-500/10 border border-green-500/30 rounded-lg">
							<div className="flex items-center gap-3">
								<span className="text-3xl">{getFileIcon(selectedFile.type)}</span>
								<div className="flex-1">
									<div className="font-medium text-green-500">{selectedFile.name}</div>
									<div className="text-sm text-muted-foreground">
										{selectedFile.type} • {formatFileSize(selectedFile.size)}
									</div>
								</div>
								<button
									type="button"
									onClick={clearSelectedFile}
									className="p-2 hover:bg-destructive/10 text-destructive rounded"
								>
									<X size={18} />
								</button>
							</div>

							{/* Thumbnail do PDF */}
							{selectedFile.type === 'application/pdf' && (
								<div className="mt-4 pt-4 border-t border-green-500/30">
									<div className="flex items-center gap-2 mb-2">
										<Image size={16} className="text-green-500" />
										<span className="text-sm font-medium text-green-500">Thumbnail (1ª página)</span>
									</div>
									{isExtractingThumbnail ? (
										<div className="flex items-center gap-2 text-muted-foreground">
											<Loader2 size={16} className="animate-spin" />
											<span className="text-sm">Extraindo thumbnail...</span>
										</div>
									) : pdfThumbnailPreview ? (
										<div className="flex items-start gap-4">
											<img
												src={pdfThumbnailPreview}
												alt="Thumbnail do PDF"
												className="w-32 h-auto rounded border border-border shadow-sm"
											/>
											<p className="text-xs text-muted-foreground">
												✓ Thumbnail extraída automaticamente da primeira página do PDF
											</p>
										</div>
									) : (
										<p className="text-sm text-muted-foreground">
											Não foi possível extrair a thumbnail
										</p>
									)}
								</div>
							)}
						</div>
					)}

					{/* Área de drop/upload */}
					<div
						onDrop={handleDrop}
						onDragOver={handleDragOver}
						onClick={() => fileInputRef.current?.click()}
						className="border-2 border-dashed border-border rounded-lg p-8 text-center cursor-pointer hover:border-primary/50 transition-colors"
					>
						<Upload size={40} className="mx-auto mb-4 text-muted-foreground" />
						<p className="text-muted-foreground mb-2">
							Arraste e solte um arquivo aqui ou clique para selecionar
						</p>
						<p className="text-sm text-muted-foreground">
							Suporta qualquer tipo de arquivo
						</p>
						<input
							ref={fileInputRef}
							type="file"
							onChange={handleFileSelect}
							className="hidden"
						/>
					</div>
				</div>

				{/* Título */}
				<div>
					<label className="block text-sm font-medium mb-2">Título *</label>
					<input
						type="text"
						value={formData.title}
						onChange={(e) => setFormData(prev => ({ ...prev, title: e.target.value }))}
						className="w-full px-3 py-2 bg-background border border-border rounded-lg"
						placeholder="Nome descritivo do arquivo"
						required
					/>
				</div>

				{/* Slug */}
				<div>
					<label className="block text-sm font-medium mb-2">Slug (URL) *</label>
					<input
						type="text"
						value={formData.slug}
						onChange={(e) => setFormData(prev => ({
							...prev,
							slug: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '-')
						}))}
						className="w-full px-3 py-2 bg-background border border-border rounded-lg font-mono"
						placeholder="exemplo-arquivo"
						required
					/>
					<div className="mt-2 flex items-center gap-2">
						<p className="text-sm text-muted-foreground">
							URL: {R2_URL}/#/f/{formData.slug || 'slug'}
						</p>
						<button
							type="button"
							onClick={() => {
								navigator.clipboard.writeText(`${R2_URL}/#/f/${formData.slug}`)
								alert('URL copiada!')
							}}
							className="flex items-center gap-1 px-2 py-1 text-xs bg-muted hover:bg-muted/80 rounded"
						>
							<Copy size={12} />
							Copiar URL
						</button>
					</div>
				</div>

				{/* Descrição */}
				<div>
					<label className="block text-sm font-medium mb-2">Descrição</label>
					<textarea
						value={formData.description}
						onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
						className="w-full px-3 py-2 bg-background border border-border rounded-lg"
						rows={3}
						placeholder="Descrição opcional do arquivo"
					/>
				</div>

				{/* Publicado */}
				<div className="flex items-center gap-2">
					<input
						type="checkbox"
						id="is_published"
						checked={formData.is_published}
						onChange={(e) => setFormData(prev => ({ ...prev, is_published: e.target.checked }))}
						className="w-4 h-4"
					/>
					<label htmlFor="is_published" className="text-sm font-medium cursor-pointer">
						Publicar arquivo
					</label>
				</div>

				{/* Botões */}
				<div className="flex gap-4 pt-4">
					<button
						type="submit"
						disabled={saveMutation.isPending || (!isEdit && !selectedFile)}
						className="flex items-center gap-2 px-6 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 disabled:opacity-50"
					>
						<Save size={16} />
						{saveMutation.isPending ? 'Salvando...' : 'Salvar'}
					</button>
					<button
						type="button"
						onClick={() => navigate('/admin/files')}
						className="px-6 py-2 border border-border rounded-lg hover:bg-muted"
					>
						Cancelar
					</button>
				</div>

				{saveMutation.isError && (
					<div className="p-4 bg-destructive/10 text-destructive rounded-lg">
						{saveMutation.error instanceof Error ? saveMutation.error.message : 'Erro ao salvar arquivo'}
					</div>
				)}
			</form>
		</div>
	)
}
