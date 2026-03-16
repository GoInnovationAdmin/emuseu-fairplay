import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Plus, Edit, Trash2, Eye, EyeOff, FileIcon, Copy, Download, ExternalLink, Loader2 } from 'lucide-react'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { API_URL, R2_URL } from '../../config/env'
import { trackFileDownload, trackFileOpen, trackFileCopyURL } from '../../components/GoogleAnalytics'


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

export default function FileList() {
	const queryClient = useQueryClient()
	const navigate = useNavigate()

	const { data, isLoading } = useQuery({
		queryKey: ['admin-files'],
		queryFn: async () => {
			const token = localStorage.getItem('admin_token')
			const res = await fetch(`${API_URL}/files?all=true`, {
				headers: {
					'Authorization': `Bearer ${token}`,
				},
			})
			return res.json()
		},
		staleTime: 0,
		gcTime: 0,
	})

	const [deletingId, setDeletingId] = useState<number | null>(null)

	const deleteMutation = useMutation({
		mutationFn: async (id: number) => {
			const token = localStorage.getItem('admin_token')
			const res = await fetch(`${API_URL}/files/${id}`, {
				method: 'DELETE',
				headers: {
					'Authorization': `Bearer ${token}`,
				},
			})
			if (!res.ok) throw new Error('Erro ao deletar')
			return res.json()
		},
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: ['admin-files'] })
			setDeletingId(null)
		},
		onError: () => {
			setDeletingId(null)
			alert('Erro ao deletar arquivo')
		},
	})

	const handleDelete = (id: number, title: string) => {
		if (confirm(`Tem certeza que deseja deletar o arquivo "${title}"?`)) {
			setDeletingId(id)
			deleteMutation.mutate(id)
		}
	}

	const copyURL = (url: string, fileName: string) => {
		navigator.clipboard.writeText(url)
		trackFileCopyURL(fileName, 'direct')
		alert('URL copiada!')
	}

	const copySlugURL = (slug: string, fileName: string) => {
		const url = `${R2_URL}/#/f/${slug}`
		navigator.clipboard.writeText(url)
		trackFileCopyURL(fileName, 'slug')
		alert('URL copiada!')
	}

	const handleFileOpen = (fileName: string, fileType?: string) => {
		trackFileOpen(fileName, fileType || 'unknown')
	}

	const handleFileDownload = (fileName: string, fileType?: string, fileSize?: number) => {
		trackFileDownload(fileName, fileType || 'unknown', fileSize)
	}

	if (isLoading) {
		return <div>Carregando...</div>
	}

	const files = data?.data || []

	return (
		<div>
			<div className="flex justify-between items-center mb-6">
				<h1 className="text-3xl font-bold">Arquivos</h1>
				<button
					onClick={() => navigate('/admin/files/new')}
					className="flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90"
				>
					<Plus size={20} />
					Novo Arquivo
				</button>
			</div>

			{files.length === 0 ? (
				<div className="text-center py-12 bg-card rounded-lg border border-border">
					<FileIcon size={48} className="mx-auto mb-4 text-muted-foreground" />
					<h3 className="text-lg font-semibold mb-2">Nenhum arquivo encontrado</h3>
					<p className="text-muted-foreground mb-4">Faça upload do seu primeiro arquivo</p>
					<button
						onClick={() => navigate('/admin/files/new')}
						className="inline-flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90"
					>
						<Plus size={20} />
						Novo Arquivo
					</button>
				</div>
			) : (
				<div className="bg-card rounded-lg border border-border overflow-hidden">
					<table className="w-full">
						<thead className="bg-muted">
							<tr>
								<th className="text-left p-4 font-semibold">Arquivo</th>
								<th className="text-left p-4 font-semibold">Slug</th>
								<th className="text-left p-4 font-semibold">Tamanho</th>
								<th className="text-left p-4 font-semibold">Status</th>
								<th className="text-left p-4 font-semibold">Criado em</th>
								<th className="text-right p-4 font-semibold">Ações</th>
							</tr>
						</thead>
						<tbody>
							{files.map((file: FileRecord) => (
								<tr key={file.id} className="border-t border-border hover:bg-muted/50">
									<td className="p-4">
										<div className="flex items-center gap-3">
											<span className="text-2xl">{getFileIcon(file.file_type)}</span>
											<div>
												<div className="font-medium">{file.title}</div>
												<div className="text-sm text-muted-foreground">{file.file_name}</div>
											</div>
										</div>
									</td>
									<td className="p-4">
										<div className="flex items-center gap-2">
											<code className="text-sm bg-muted px-2 py-1 rounded">/f/{file.slug}</code>
											<button
												onClick={() => copySlugURL(file.slug, file.file_name)}
												className="p-1 hover:bg-muted rounded"
												title="Copiar URL da página"
											>
												<Copy size={14} />
											</button>
										</div>
									</td>
									<td className="p-4 text-sm text-muted-foreground">
										{formatFileSize(file.file_size)}
									</td>
									<td className="p-4">
										{file.is_published ? (
											<span className="inline-flex items-center gap-1 px-2 py-1 bg-green-500/10 text-green-500 rounded text-sm">
												<Eye size={14} />
												Publicado
											</span>
										) : (
											<span className="inline-flex items-center gap-1 px-2 py-1 bg-yellow-500/10 text-yellow-500 rounded text-sm">
												<EyeOff size={14} />
												Rascunho
											</span>
										)}
									</td>
									<td className="p-4 text-sm text-muted-foreground">
										{new Date(file.created_at).toLocaleDateString('pt-BR')}
									</td>
									<td className="p-4">
										<div className="flex items-center justify-end gap-2">
											<button
												onClick={() => copyURL(file.file_url, file.file_name)}
												className="p-2 hover:bg-muted rounded"
												title="Copiar URL direta do arquivo"
											>
												<Copy size={18} />
											</button>
											<a
												href={file.file_url}
												target="_blank"
												rel="noopener noreferrer"
												className="p-2 hover:bg-muted rounded"
												title="Abrir arquivo"
												onClick={() => handleFileOpen(file.file_name, file.file_type)}
											>
												<ExternalLink size={18} />
											</a>
											<a
												href={file.file_url}
												download={file.file_name}
												className="p-2 hover:bg-muted rounded"
												title="Baixar arquivo"
												onClick={() => handleFileDownload(file.file_name, file.file_type, file.file_size)}
											>
												<Download size={18} />
											</a>
											<button
												onClick={() => navigate(`/admin/files/${file.id}`)}
												className="p-2 hover:bg-muted rounded"
												title="Editar"
											>
												<Edit size={18} />
											</button>
											<button
												onClick={() => handleDelete(file.id, file.title)}
												className="p-2 hover:bg-destructive/10 text-destructive rounded disabled:opacity-50"
												title="Deletar"
												disabled={deletingId === file.id}
											>
												{deletingId === file.id ? (
													<Loader2 size={18} className="animate-spin" />
												) : (
													<Trash2 size={18} />
												)}
											</button>
										</div>
									</td>
								</tr>
							))}
						</tbody>
					</table>
				</div>
			)}
		</div>
	)
}
