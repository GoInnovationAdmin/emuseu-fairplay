import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Plus, Edit, Trash2, Eye, EyeOff, FileText, Copy, Loader2 } from 'lucide-react'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { API_URL, R2_URL } from '../../config/env'


export default function PageList() {
	const queryClient = useQueryClient()
	const navigate = useNavigate()

	const { data, isLoading } = useQuery({
		queryKey: ['admin-pages'],
		queryFn: async () => {
			const token = localStorage.getItem('admin_token')
			const res = await fetch(`${API_URL}/pages?all=true`, {
				headers: {
					'Authorization': `Bearer ${token}`,
				},
			})
			return res.json()
		},
		staleTime: 0, // Sempre buscar dados frescos
		gcTime: 0, // Não manter em cache
	})

	const [deletingId, setDeletingId] = useState<number | null>(null)

	const deleteMutation = useMutation({
		mutationFn: async (id: number) => {
			const token = localStorage.getItem('admin_token')
			const res = await fetch(`${API_URL}/pages/${id}`, {
				method: 'DELETE',
				headers: {
					'Authorization': `Bearer ${token}`,
				},
			})
			if (!res.ok) throw new Error('Erro ao deletar')
			return res.json()
		},
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: ['admin-pages'] })
			setDeletingId(null)
		},
		onError: () => {
			setDeletingId(null)
			alert('Erro ao deletar página')
		},
	})

	const handleDelete = (id: number, title: string) => {
		if (confirm(`Tem certeza que deseja deletar a página "${title}"?`)) {
			setDeletingId(id)
			deleteMutation.mutate(id)
		}
	}

	if (isLoading) {
		return <div>Carregando...</div>
	}

	const pages = data?.data || []

	return (
		<div>
			<div className="flex justify-between items-center mb-6">
				<h1 className="text-3xl font-bold">Páginas</h1>
				<button
					onClick={() => navigate('/admin/pages/new')}
					className="flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90"
				>
					<Plus size={20} />
					Nova Página
				</button>
			</div>

			{pages.length === 0 ? (
				<div className="text-center py-12 bg-card rounded-lg border border-border">
					<FileText size={48} className="mx-auto mb-4 text-muted-foreground" />
					<h3 className="text-lg font-semibold mb-2">Nenhuma página encontrada</h3>
					<p className="text-muted-foreground mb-4">Crie sua primeira página personalizada</p>
					<button
						onClick={() => navigate('/admin/pages/new')}
						className="inline-flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90"
					>
						<Plus size={20} />
						Nova Página
					</button>
				</div>
			) : (
				<div className="bg-card rounded-lg border border-border overflow-hidden">
					<table className="w-full">
						<thead className="bg-muted">
							<tr>
								<th className="text-left p-4 font-semibold">Título</th>
								<th className="text-left p-4 font-semibold">Slug</th>
								<th className="text-left p-4 font-semibold">Status</th>
								<th className="text-left p-4 font-semibold">Criado em</th>
								<th className="text-right p-4 font-semibold">Ações</th>
							</tr>
						</thead>
						<tbody>
							{pages.map((page: any) => (
								<tr key={page.id} className="border-t border-border hover:bg-muted/50">
									<td className="p-4">
										<div className="font-medium">{page.title}</div>
									</td>
									<td className="p-4">
										<div className="flex items-center gap-2">
											<code className="text-sm bg-muted px-2 py-1 rounded">/p/{page.slug}</code>
											<button
												onClick={() => {
													navigator.clipboard.writeText(`${R2_URL}/#/p/${page.slug}`)
													alert('URL copiada!')
												}}
												className="p-1 hover:bg-muted rounded"
												title="Copiar URL"
											>
												<Copy size={14} />
											</button>
										</div>
									</td>
									<td className="p-4">
										{page.is_published ? (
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
										{new Date(page.created_at).toLocaleDateString('pt-BR')}
									</td>
									<td className="p-4">
										<div className="flex items-center justify-end gap-2">
											<button
												onClick={() => navigate(`/admin/pages/${page.id}`)}
												className="p-2 hover:bg-muted rounded"
												title="Editar"
											>
												<Edit size={18} />
											</button>
											<button
												onClick={() => handleDelete(page.id, page.title)}
												className="p-2 hover:bg-destructive/10 text-destructive rounded disabled:opacity-50"
												title="Deletar"
												disabled={deletingId === page.id}
											>
												{deletingId === page.id ? (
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
