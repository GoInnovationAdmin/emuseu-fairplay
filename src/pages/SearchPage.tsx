import { useNavigate, useSearchParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { ArrowLeft, Search, X } from 'lucide-react'
import Header from '../components/Header'
import Footer from '../components/Footer'
import ContentCard from '../components/ContentCard'
import { API_URL } from '../config/env'

export default function SearchPage() {
	const navigate = useNavigate()
	const [searchParams] = useSearchParams()
	
	const country = searchParams.get('country')
	const tag = searchParams.get('tag')
	const q = searchParams.get('q')

	// Construir título da página baseado nos filtros
	const getPageTitle = () => {
		const parts: string[] = []
		if (q) parts.push(`"${q}"`)
		if (country) parts.push(`País: ${country}`)
		if (tag) parts.push(`Tag: ${tag}`)
		return parts.length > 0 ? parts.join(' • ') : 'Busca'
	}

	// Buscar conteúdo filtrado
	const { data: searchResult, isLoading, error } = useQuery({
		queryKey: ['search', country, tag, q],
		queryFn: async () => {
			const params = new URLSearchParams()
			if (country) params.set('country', country)
			if (tag) params.set('tag', tag)
			if (q) params.set('q', q)
			
			const res = await fetch(`${API_URL}/content/search?${params.toString()}`)
			const json = await res.json()
			
			if (!json.success) {
				throw new Error(json.error || 'Erro na busca')
			}
			
			return json
		},
		enabled: !!(country || tag || q),
		staleTime: 5 * 60 * 1000,
		gcTime: 10 * 60 * 1000,
	})

	const content = searchResult?.data || []

	return (
		<div className="min-h-screen">
			<Header />

			<main className="pt-24 pb-12">
				<div className="container mx-auto px-4">
					<div className="mb-8">
						<button
							onClick={() => window.history.back()}
							className="flex items-center gap-2 px-4 py-2 mb-4 bg-foreground/10 hover:bg-foreground/20 rounded-lg transition-colors"
						>
							<ArrowLeft size={20} />
							<span>Voltar</span>
						</button>
						
						<div className="flex items-center gap-3 mb-4">
							<Search size={32} className="text-primary" />
							<h1 className="text-4xl font-bold">
								{getPageTitle()}
							</h1>
						</div>

						{/* Filtros ativos */}
						{(country || tag || q) && (
							<div className="flex flex-wrap gap-2 mb-4">
								{country && (
									<span className="inline-flex items-center gap-2 px-3 py-1 bg-primary/20 text-primary rounded-full text-sm">
										País: {country}
										<button
											onClick={() => {
												const newParams = new URLSearchParams(searchParams)
												newParams.delete('country')
												navigate(`/search?${newParams.toString()}`)
											}}
											className="hover:text-destructive"
										>
											<X size={14} />
										</button>
									</span>
								)}
								{tag && (
									<span className="inline-flex items-center gap-2 px-3 py-1 bg-primary/20 text-primary rounded-full text-sm">
										Tag: {tag}
										<button
											onClick={() => {
												const newParams = new URLSearchParams(searchParams)
												newParams.delete('tag')
												navigate(`/search?${newParams.toString()}`)
											}}
											className="hover:text-destructive"
										>
											<X size={14} />
										</button>
									</span>
								)}
								{q && (
									<span className="inline-flex items-center gap-2 px-3 py-1 bg-primary/20 text-primary rounded-full text-sm">
										Busca: "{q}"
										<button
											onClick={() => {
												const newParams = new URLSearchParams(searchParams)
												newParams.delete('q')
												navigate(`/search?${newParams.toString()}`)
											}}
											className="hover:text-destructive"
										>
											<X size={14} />
										</button>
									</span>
								)}
							</div>
						)}

						{/* Contador de resultados */}
						{!isLoading && content.length > 0 && (
							<p className="text-muted-foreground">
								{content.length} {content.length === 1 ? 'resultado encontrado' : 'resultados encontrados'}
							</p>
						)}
					</div>

					{/* Sem filtros */}
					{!country && !tag && !q && (
						<div className="text-center py-20">
							<Search size={64} className="mx-auto mb-4 text-muted-foreground/50" />
							<p className="text-muted-foreground text-lg">
								Use os parâmetros de busca na URL para filtrar conteúdos.
							</p>
							<p className="text-muted-foreground text-sm mt-2">
								Exemplos: ?country=Brazil, ?tag=futebol, ?q=fair play
							</p>
						</div>
					)}

					{/* Loading */}
					{isLoading && (
						<div className="text-center py-20">
							<div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
							<p className="text-muted-foreground">Buscando...</p>
						</div>
					)}

					{/* Erro */}
					{error && (
						<div className="text-center py-20">
							<p className="text-destructive">Erro ao buscar: {(error as Error).message}</p>
						</div>
					)}

					{/* Resultados */}
					{!isLoading && !error && content.length > 0 && (
						<div className="grid gap-4 grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
							{content.map((item: any) => (
								<ContentCard key={item.id} content={item} thumbFormat="16:9" />
							))}
						</div>
					)}

					{/* Sem resultados */}
					{!isLoading && !error && (country || tag || q) && content.length === 0 && (
						<div className="text-center py-20">
							<Search size={64} className="mx-auto mb-4 text-muted-foreground/50" />
							<p className="text-muted-foreground text-lg">
								Nenhum conteúdo encontrado para os filtros selecionados.
							</p>
						</div>
					)}
				</div>
			</main>

			<Footer />
		</div>
	)
}
