import { useParams, useNavigate } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { ArrowLeft, Download, ExternalLink } from 'lucide-react'
import Header from '../components/Header'
import Footer from '../components/Footer'
import { API_URL } from '../config/env'
import { trackFileDownload, trackFileOpen } from '../components/GoogleAnalytics'


interface FileRecord {
	id: number
	title: string
	slug: string
	description?: string
	file_url: string
	file_name: string
	file_type?: string
	file_size?: number
	is_published: boolean
	created_at: string
	updated_at: string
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

function isPreviewable(fileType?: string): boolean {
	if (!fileType) return false
	return fileType.startsWith('image/') || 
		   fileType.includes('pdf') || 
		   fileType.startsWith('video/') || 
		   fileType.startsWith('audio/')
}

export default function FilePage() {
	const { slug } = useParams<{ slug: string }>()
	const navigate = useNavigate()

	const { data, isLoading } = useQuery({
		queryKey: ['file', slug],
		queryFn: async () => {
			const res = await fetch(`${API_URL}/files/${slug}`)
			if (!res.ok) throw new Error('File not found')
			const json = await res.json()
			return json
		},
		enabled: !!slug,
	})

	const file = data?.data as FileRecord | undefined

	if (isLoading) {
		return (
			<div className="min-h-screen">
				<Header />
				<div className="container mx-auto px-4 py-20 text-center">
					<p className="text-muted-foreground">Carregando...</p>
				</div>
			</div>
		)
	}

	if (!file) {
		return (
			<div className="min-h-screen">
				<Header />
				<div className="container mx-auto px-4 py-20 text-center">
					<h1 className="text-4xl font-bold mb-4">Arquivo não encontrado</h1>
					<p className="text-muted-foreground">O arquivo que você procura não existe.</p>
				</div>
			</div>
		)
	}

	const canPreview = isPreviewable(file.file_type)

	return (
		<div className="min-h-screen">
			<Header />

			<main className="pt-20">
				<div className="container mx-auto px-2 sm:px-4 py-4 sm:py-8">
					{/* Botão Voltar */}
					<div className="flex justify-end mb-4">
						<button
							onClick={() => navigate('/')}
							className="flex items-center gap-2 px-4 py-2 bg-foreground/10 hover:bg-foreground/20 rounded-lg transition-colors whitespace-nowrap"
						>
							<ArrowLeft size={20} />
							<span className="hidden sm:inline">Voltar</span>
						</button>
					</div>

					{/* Card do Arquivo */}
					<div className="max-w-4xl mx-auto">
						<div className="bg-card border border-border rounded-lg overflow-hidden">
							{/* Preview do arquivo (se aplicável) */}
							{canPreview && (
								<div className="bg-muted/30 p-2 sm:p-4">
									{file.file_type?.startsWith('image/') && (
										<img
											src={file.file_url}
											alt={file.title}
											className="max-w-full max-h-[500px] mx-auto rounded-lg object-contain"
										/>
									)}
									{file.file_type?.includes('pdf') && (
										<div className="w-full overflow-x-auto -mx-2 sm:mx-0">
											<iframe
												src={file.file_url}
												className="min-w-full w-full h-[60vh] sm:h-[70vh] md:h-[600px] rounded-lg border-0"
												title={file.title}
											/>
										</div>
									)}
									{file.file_type?.startsWith('video/') && (
										<video
											src={file.file_url}
											controls
											className="max-w-full max-h-[500px] mx-auto rounded-lg"
										>
											Seu navegador não suporta o elemento de vídeo.
										</video>
									)}
									{file.file_type?.startsWith('audio/') && (
										<audio
											src={file.file_url}
											controls
											className="w-full"
										>
											Seu navegador não suporta o elemento de áudio.
										</audio>
									)}
								</div>
							)}

							{/* Informações do arquivo */}
							<div className="p-4 sm:p-6">
								<div className="flex items-start gap-3 sm:gap-4">
									<span className="text-3xl sm:text-5xl">{getFileIcon(file.file_type)}</span>
									<div className="flex-1 min-w-0">
										<h1 className="text-xl sm:text-2xl font-bold mb-2 break-words">{file.title}</h1>
										{file.description && (
											<p className="text-muted-foreground mb-4">{file.description}</p>
										)}
										<div className="flex flex-col sm:flex-row sm:flex-wrap gap-1 sm:gap-4 text-xs sm:text-sm text-muted-foreground mb-4">
											<span className="truncate">Nome: {file.file_name}</span>
											<span>Tamanho: {formatFileSize(file.file_size)}</span>
											{file.file_type && <span className="truncate">Tipo: {file.file_type}</span>}
										</div>
									</div>
								</div>

								{/* Botões de ação */}
								<div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:gap-3 mt-4 sm:mt-6 pt-4 sm:pt-6 border-t border-border">
									<a
										href={file.file_url}
										download={file.file_name}
										className="flex items-center justify-center gap-2 px-3 sm:px-6 py-2.5 sm:py-3 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 font-medium text-sm sm:text-base"
										onClick={() => trackFileDownload(file.file_name, file.file_type || 'unknown', file.file_size)}
									>
										<Download size={18} />
										<span className="hidden sm:inline">Baixar Arquivo</span>
										<span className="sm:hidden">Baixar</span>
									</a>
									<a
										href={file.file_url}
										target="_blank"
										rel="noopener noreferrer"
										className="flex items-center justify-center gap-2 px-3 sm:px-6 py-2.5 sm:py-3 bg-secondary text-secondary-foreground rounded-lg hover:bg-secondary/90 font-medium text-sm sm:text-base"
										onClick={() => trackFileOpen(file.file_name, file.file_type || 'unknown')}
									>
										<ExternalLink size={18} />
										<span className="hidden sm:inline">Abrir em Nova Aba</span>
										<span className="sm:hidden">Nova Aba</span>
									</a>
								</div>
							</div>
						</div>
					</div>
				</div>
			</main>

			<Footer />
		</div>
	)
}
