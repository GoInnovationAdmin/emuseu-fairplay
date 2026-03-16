import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { ArrowLeft, Download, CheckCircle, XCircle, Loader2, Image } from 'lucide-react'
import { getYouTubeVideoInfo } from '../../lib/youtube'
import { API_URL } from '../../config/env'


interface ImportResult {
	url: string
	title: string
	status: 'pending' | 'success' | 'error'
	error?: string
}

type ImportMode = 'youtube' | 'images'

export default function BulkImport() {
	const navigate = useNavigate()
	const queryClient = useQueryClient()
	const [mode, setMode] = useState<ImportMode>('youtube')
	const [urls, setUrls] = useState('')
	const [contentTypeLabel, setContentTypeLabel] = useState('')
	const [results, setResults] = useState<ImportResult[]>([])
	const [isImporting, setIsImporting] = useState(false)

	// Buscar tipos de conteúdo do menu (igual ao ContentForm)
	const { data: menuItemsResponse } = useQuery({
		queryKey: ['menu-items-all'],
		queryFn: async () => {
			const res = await fetch(`${API_URL}/menu?all=true`)
			return res.json()
		},
	})

	// Extrair o array de dados da resposta (mesmo tratamento do ContentForm)
	const menuItems = Array.isArray(menuItemsResponse) 
		? menuItemsResponse 
		: Array.isArray(menuItemsResponse?.data) 
			? menuItemsResponse.data 
			: []
	
	// Filtrar apenas itens do tipo 'content_type' do menu
	const contentTypes = Array.isArray(menuItems) 
		? menuItems.filter((item: any) => item?.type === 'content_type')
		: []

	// Inicializar contentTypeLabel com o primeiro tipo disponível
	if (contentTypeLabel === '' && contentTypes.length > 0) {
		setContentTypeLabel(contentTypes[0].label)
	}

	// Função para baixar imagem e fazer upload
	const downloadAndUploadImage = async (imageUrl: string): Promise<string | null> => {
		try {
			const token = localStorage.getItem('admin_token')
			
			// Baixar a imagem
			const response = await fetch(imageUrl)
			const blob = await response.blob()
			
			// Criar FormData para upload
			const formData = new FormData()
			const filename = imageUrl.split('/').pop()?.split('?')[0] || 'image.jpg'
			formData.append('file', blob, filename)
			
			// Fazer upload para R2
			const uploadRes = await fetch(`${API_URL}/media/upload`, {
				method: 'POST',
				headers: { 'Authorization': `Bearer ${token}` },
				body: formData,
			})
			
			const uploadData = await uploadRes.json()
			return uploadData.data?.url || null
		} catch (error) {
			console.error('Erro ao baixar/upload imagem:', error)
			return null
		}
	}

	const handleImageImport = async () => {
		const urlList = urls.split('\n').filter(url => url.trim())
		
		console.log('🔍 Iniciando importação de imagens...')
		console.log(`📊 Total de URLs: ${urlList.length}`)
		console.log(`📝 Tipo de conteúdo: ${contentTypeLabel}`)
		
		if (urlList.length === 0) {
			alert('Cole as URLs das imagens (uma por linha)')
			return
		}

		if (!contentTypeLabel) {
			alert('Selecione um tipo de conteúdo')
			return
		}

		setIsImporting(true)
		const importResults: ImportResult[] = []
		const token = localStorage.getItem('admin_token')

		for (let i = 0; i < urlList.length; i++) {
			const trimmedUrl = urlList[i].trim()
			console.log(`\n📥 [${i + 1}/${urlList.length}] Processando: ${trimmedUrl.substring(0, 80)}...`)
			
			try {
				// Baixar e fazer upload da imagem
				console.log('  ⬇️ Baixando imagem...')
				const localUrl = await downloadAndUploadImage(trimmedUrl)
				console.log(`  ✅ Upload concluído: ${localUrl}`)
				
				if (localUrl) {
					// Extrair nome do arquivo original da URL
					const originalFilename = trimmedUrl.split('/').pop()?.split('?')[0] || 'imagem'
					const cleanName = originalFilename
						.replace(/\.(jpg|jpeg|png|gif|webp|avif|svg)$/i, '')
						.replace(/[^a-zA-Z0-9]+/g, ' ')
						.trim()
					
					// Criar título mais descritivo
					const title = cleanName || `${contentTypeLabel} ${i + 1}`
					const slug = title.toLowerCase()
						.normalize('NFD')
						.replace(/[\u0300-\u036f]/g, '')
						.replace(/[^a-z0-9]+/g, '-')
						.replace(/(^-|-$)/g, '')
					
					console.log(`  📝 Criando conteúdo: ${title}`)
					
					// Criar conteúdo com a imagem
					const contentData = {
						title: title,
						slug: `${slug}-${Date.now()}`,
						description: `Importado de ${trimmedUrl.substring(0, 50)}...`,
						long_description: '',
						content_type_id: 1,
						content_type_label: contentTypeLabel,
						thumbnail_url: localUrl,
						banner_url: localUrl,
						video_url: '',
						trailer_url: '',
						duration: 0,
						release_year: new Date().getFullYear(),
						rating: '',
						is_featured: false,
						is_published: false, // Não publicar automaticamente
						category_ids: []
					}
					
					console.log('  📤 Enviando para API:', contentData)
					
					const res = await fetch(`${API_URL}/content`, {
						method: 'POST',
						headers: {
							'Content-Type': 'application/json',
							'Authorization': `Bearer ${token}`
						},
						body: JSON.stringify(contentData)
					})

					console.log(`  📡 Status da resposta: ${res.status}`)
					
					if (res.ok) {
						const responseData = await res.json()
						console.log('  ✅ Conteúdo criado com sucesso:', responseData)
						importResults.push({
							url: trimmedUrl,
							title: `${title} (${contentTypeLabel})`,
							status: 'success'
						})
					} else {
						const error = await res.text()
						console.error('  ❌ Erro ao criar conteúdo:', error)
						importResults.push({
							url: trimmedUrl,
							title: title,
							status: 'error',
							error: `Imagem salva mas erro ao criar conteúdo: ${error}`
						})
					}
				} else {
					console.error('  ❌ Falha no upload da imagem')
					importResults.push({
						url: trimmedUrl,
						title: 'Erro ao processar imagem',
						status: 'error',
						error: 'Não foi possível baixar ou fazer upload da imagem'
					})
				}
			} catch (error) {
				console.error('  ❌ Erro geral:', error)
				importResults.push({
					url: trimmedUrl,
					title: 'Erro',
					status: 'error',
					error: String(error)
				})
			}

			// Atualizar resultados em tempo real
			setResults([...importResults])
		}

		setIsImporting(false)
		
		console.log('🔄 Invalidando cache do React Query...')
		// Invalidar TODAS as queries de conteúdo
		await queryClient.invalidateQueries({ queryKey: ['admin-content'] })
		await queryClient.invalidateQueries({ queryKey: ['content'] })
		await queryClient.refetchQueries({ queryKey: ['admin-content'] })
		console.log('✅ Cache do React Query invalidado!')
		
		const successCount = importResults.filter(r => r.status === 'success').length
		console.log(`\n✅ Importação concluída! ${successCount}/${urlList.length} conteúdos criados`)
		
		// Verificar se os conteúdos realmente foram salvos
		console.log('🔍 Verificando conteúdos no banco...')
		try {
			const token = localStorage.getItem('admin_token')
			const checkRes = await fetch(`${API_URL}/content?type=${encodeURIComponent(contentTypeLabel)}&limit=100`, {
				headers: { 'Authorization': `Bearer ${token}` }
			})
			const checkData = await checkRes.json()
			console.log(`📊 Total de conteúdos do tipo "${contentTypeLabel}" no banco:`, checkData.data?.length || 0)
			console.log('📋 Conteúdos:', checkData.data)
		} catch (e) {
			console.error('❌ Erro ao verificar conteúdos:', e)
		}
		
		alert(`Importação concluída! ${successCount} conteúdos criados com imagens locais.\n\nVá para a lista de conteúdos para visualizá-los (pode precisar dar refresh na página).`)
	}

	const handleBulkImport = async () => {
		const urlList = urls.split('\n').filter(url => url.trim())
		
		if (urlList.length === 0) {
			alert('Cole as URLs dos vídeos do YouTube (uma por linha)')
			return
		}

		setIsImporting(true)
		const importResults: ImportResult[] = []

		for (const url of urlList) {
			const trimmedUrl = url.trim()
			
			try {
				// Buscar informações do vídeo
				const videoInfo = await getYouTubeVideoInfo(trimmedUrl)
				
				if (!videoInfo) {
					importResults.push({
						url: trimmedUrl,
						title: 'Erro ao buscar informações',
						status: 'error',
						error: 'Não foi possível buscar informações do vídeo'
					})
					continue
				}

				// Gerar slug
				const slug = videoInfo.title
					.toLowerCase()
					.normalize('NFD')
					.replace(/[\u0300-\u036f]/g, '')
					.replace(/[^a-z0-9]+/g, '_')
					.replace(/(^_|_$)/g, '')

				// Criar conteúdo
				const token = localStorage.getItem('admin_token')
				const res = await fetch(`${API_URL}/content`, {
					method: 'POST',
					headers: {
						'Content-Type': 'application/json',
						'Authorization': `Bearer ${token}`
					},
					body: JSON.stringify({
						title: videoInfo.title,
						slug: slug,
						description: `Vídeo por ${videoInfo.author}`,
						long_description: '',
						content_type_id: 1,
						content_type_label: contentTypeLabel,
						thumbnail_url: videoInfo.thumbnail,
						banner_url: videoInfo.thumbnail,
						video_url: trimmedUrl,
						trailer_url: '',
						duration: 0,
						release_year: new Date().getFullYear(),
						rating: '',
						is_featured: false,
						is_published: true,
						category_ids: []
					})
				})

				if (res.ok) {
					importResults.push({
						url: trimmedUrl,
						title: videoInfo.title,
						status: 'success'
					})
				} else {
					const error = await res.text()
					importResults.push({
						url: trimmedUrl,
						title: videoInfo.title,
						status: 'error',
						error: error
					})
				}
			} catch (error) {
				importResults.push({
					url: trimmedUrl,
					title: 'Erro',
					status: 'error',
					error: String(error)
				})
			}

			// Atualizar resultados em tempo real
			setResults([...importResults])
		}

		setIsImporting(false)
		queryClient.invalidateQueries({ queryKey: ['admin-content'] })
	}

	const successCount = results.filter(r => r.status === 'success').length
	const errorCount = results.filter(r => r.status === 'error').length

	return (
		<div className="min-h-screen bg-background p-8">
			<div className="max-w-4xl mx-auto">
				<div className="flex items-center gap-4 mb-6">
					<button
						onClick={() => navigate('/admin/content')}
						className="p-2 hover:bg-muted rounded"
					>
						<ArrowLeft size={20} />
					</button>
					<h1 className="text-3xl font-bold">Importação em Lote</h1>
				</div>

				<div className="space-y-6 bg-card p-6 rounded-lg border border-border">
					{/* Seleção de Modo */}
					<div>
						<label className="block text-sm font-medium mb-2">Modo de Importação</label>
						<div className="grid grid-cols-2 gap-4">
							<button
								type="button"
								onClick={() => {
									setMode('youtube')
									setUrls('')
									setResults([])
								}}
								className={`p-4 border-2 rounded-lg text-left transition-colors ${
									mode === 'youtube' 
										? 'border-primary bg-primary/10' 
										: 'border-border hover:border-primary/50'
								}`}
								disabled={isImporting}
							>
								<div className="flex items-center gap-2 mb-2">
									<Download size={20} />
									<div className="font-semibold">YouTube</div>
								</div>
								<div className="text-sm text-muted-foreground">Importar vídeos do YouTube</div>
							</button>
							<button
								type="button"
								onClick={() => {
									setMode('images')
									setUrls('')
									setResults([])
								}}
								className={`p-4 border-2 rounded-lg text-left transition-colors ${
									mode === 'images' 
										? 'border-primary bg-primary/10' 
										: 'border-border hover:border-primary/50'
								}`}
								disabled={isImporting}
							>
								<div className="flex items-center gap-2 mb-2">
									<Image size={20} />
									<div className="font-semibold">Imagens</div>
								</div>
								<div className="text-sm text-muted-foreground">Baixar e salvar imagens localmente</div>
							</button>
						</div>
					</div>

					<div>
						<label className="block text-sm font-medium mb-2">
							Tipo de Conteúdo *
						</label>
						<select
							value={contentTypeLabel}
							onChange={(e) => setContentTypeLabel(e.target.value)}
							className="w-full px-3 py-2 bg-background border border-border rounded-lg"
							disabled={isImporting}
						>
							{contentTypes.length > 0 ? (
								contentTypes.map((type: any) => (
									<option key={type.id} value={type.label}>
										{type.label}
									</option>
								))
							) : (
								<>
									<option value="Podcasts">Podcasts</option>
									<option value="Filme">Filme</option>
									<option value="Série">Série</option>
								</>
							)}
						</select>
						<p className="text-xs text-muted-foreground mt-1">
							{mode === 'youtube' 
								? 'Tipo de conteúdo para os vídeos importados' 
								: 'Tipo de conteúdo para as imagens importadas'}
						</p>
					</div>

					<div>
						<label className="block text-sm font-medium mb-2">
							{mode === 'youtube' ? 'URLs dos Vídeos do YouTube (uma por linha) *' : 'URLs das Imagens (uma por linha) *'}
						</label>
						<textarea
							value={urls}
							onChange={(e) => setUrls(e.target.value)}
							className="w-full px-3 py-2 bg-background border border-border rounded-lg font-mono text-sm"
							rows={10}
							placeholder={mode === 'youtube' 
								? "https://www.youtube.com/watch?v=...\nhttps://www.youtube.com/watch?v=..." 
								: "https://static.wixstatic.com/media/...\nhttps://i.ytimg.com/vi/..."}
							disabled={isImporting}
						/>
						<p className="text-xs text-muted-foreground mt-1">
							{mode === 'youtube' 
								? '💡 Cole uma URL por linha. Cada vídeo será importado automaticamente com título, thumbnail e descrição.'
								: '💡 Cole uma URL por linha. Cada imagem será baixada e salva localmente no R2.'}
						</p>
					</div>

					<button
						onClick={mode === 'youtube' ? handleBulkImport : handleImageImport}
						disabled={isImporting || !urls.trim()}
						className="flex items-center gap-2 px-6 py-3 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed font-semibold"
					>
						{isImporting ? (
							<>
								<Loader2 size={20} className="animate-spin" />
								{mode === 'youtube' ? 'Importando vídeos...' : 'Baixando imagens...'}
							</>
						) : (
							<>
								{mode === 'youtube' ? <Download size={20} /> : <Image size={20} />}
								{mode === 'youtube' ? 'Importar Vídeos' : 'Baixar e Salvar Imagens'}
							</>
						)}
					</button>

					{results.length > 0 && (
						<div className="mt-6 space-y-4">
							<div className="flex items-center gap-4 text-sm">
								<div className="flex items-center gap-2 text-green-500">
									<CheckCircle size={16} />
									<span>{successCount} sucesso</span>
								</div>
								<div className="flex items-center gap-2 text-red-500">
									<XCircle size={16} />
									<span>{errorCount} erro(s)</span>
								</div>
							</div>

							<div className="space-y-2 max-h-96 overflow-y-auto">
								{results.map((result, index) => (
									<div
										key={index}
										className={`p-3 rounded-lg border ${
											result.status === 'success'
												? 'bg-green-500/10 border-green-500/30'
												: result.status === 'error'
												? 'bg-red-500/10 border-red-500/30'
												: 'bg-muted border-border'
										}`}
									>
										<div className="flex items-start gap-2">
											{result.status === 'success' && (
												<CheckCircle size={16} className="text-green-500 mt-1 flex-shrink-0" />
											)}
											{result.status === 'error' && (
												<XCircle size={16} className="text-red-500 mt-1 flex-shrink-0" />
											)}
											{result.status === 'pending' && (
												<Loader2 size={16} className="text-muted-foreground mt-1 flex-shrink-0 animate-spin" />
											)}
											<div className="flex-1 min-w-0">
												<p className="font-medium text-sm truncate">{result.title}</p>
												<p className="text-xs text-muted-foreground truncate">{result.url}</p>
												{result.error && (
													<p className="text-xs text-red-500 mt-1">{result.error}</p>
												)}
											</div>
										</div>
									</div>
								))}
							</div>
						</div>
					)}
				</div>
			</div>
		</div>
	)
}
