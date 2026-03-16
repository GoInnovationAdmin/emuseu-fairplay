import { useParams, useNavigate, Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { Play, Calendar, ArrowLeft, ArrowRight, Lock } from 'lucide-react'
import Header from '../components/Header'
import Footer from '../components/Footer'
import VideoPlayer from '../components/VideoPlayer'
import { ProtectedText } from '../lib/protectText'
import { api } from '../lib/api'
import { useState, useEffect } from 'react'
import { API_URL } from '../config/env'
import { useAuth } from '../contexts/AuthContext'


export default function ContentPage() {
	const { slug } = useParams<{ slug: string }>()
	const navigate = useNavigate()
	const { isAuthenticated } = useAuth()
	const [nextContent, setNextContent] = useState<any>(null)

	const { data, isLoading } = useQuery({
		queryKey: ['content', slug],
		queryFn: () => api.getContentBySlug(slug!),
		enabled: !!slug,
	})

	// Buscar configurações do site para pegar a cor primária
	const { data: settings } = useQuery({
		queryKey: ['site-settings'],
		queryFn: async () => {
			const res = await fetch(`${API_URL}/settings`)
			const json = await res.json()
			return json.data
		},
	})

	const primaryColor = settings?.primary_color || '#e50914'

	const content = data?.data

	// Buscar menu items para verificar se o tipo de conteúdo requer autenticação
	const { data: menuItems } = useQuery({
		queryKey: ['menu-items-all'],
		queryFn: async () => {
			const res = await fetch(`${API_URL}/menu?all=true`)
			const json = await res.json()
			return json
		},
	})

	// Buscar próximo conteúdo do mesmo tipo
	const contentTypeName = (content as any)?.content_type_label || (content as any)?.content_type_name
	
	// Verificar se o tipo de conteúdo requer autenticação
	const contentTypeSlug = contentTypeName?.toLowerCase()
		.normalize('NFD')
		.replace(/[\u0300-\u036f]/g, '')
		.replace(/[^a-z0-9]+/g, '-')
		.replace(/(^-|-$)/g, '')
	
	const menuItem = menuItems?.data?.find((item: any) => 
		item.type === 'content_type' && 
		(item.slug === contentTypeSlug || item.label === contentTypeName)
	)
	
	const requiresAuth = menuItem?.require_auth === 1 || menuItem?.require_auth === true
	const { data: contentListData } = useQuery({
		queryKey: ['content-list', contentTypeName],
		queryFn: () => api.getContent({ 
			type: contentTypeName || '',
			limit: 100 
		}),
		enabled: !!contentTypeName,
	})

	// Encontrar o próximo vídeo
	useEffect(() => {
		if (content && contentListData?.data) {
			const currentIndex = contentListData.data.findIndex((c: any) => c.id === content.id)
			if (currentIndex !== -1 && currentIndex < contentListData.data.length - 1) {
				setNextContent(contentListData.data[currentIndex + 1])
			} else {
				setNextContent(null)
			}
		}
	}, [content, contentListData])

	const handleNextVideo = () => {
		if (nextContent) {
			navigate(`/watch/${nextContent.slug}`)
			window.scrollTo(0, 0)
		}
	}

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

	if (!content) {
		return (
			<div className="min-h-screen">
				<Header />
				<div className="container mx-auto px-4 py-20 text-center">
					<h1 className="text-4xl font-bold mb-4">Conteúdo não encontrado</h1>
					<p className="text-muted-foreground">O conteúdo que você procura não existe.</p>
				</div>
			</div>
		)
	}

	// Verificar se requer autenticação e usuário não está logado
	if (requiresAuth && !isAuthenticated) {
		return (
			<div className="min-h-screen">
				<Header />
				<div className="container mx-auto px-4 py-20">
					<div className="max-w-2xl mx-auto text-center">
						<div className="mb-6 flex justify-center">
							<div className="w-20 h-20 rounded-full bg-primary/20 flex items-center justify-center">
								<Lock size={40} className="text-primary" />
							</div>
						</div>
						<h1 className="text-4xl font-bold mb-4">Conteúdo Restrito</h1>
						<p className="text-muted-foreground mb-8">
							Este conteúdo está disponível apenas para usuários cadastrados.
						</p>
						<div className="flex gap-4 justify-center">
							<Link
								to="/login"
								className="px-6 py-3 bg-primary hover:bg-primary/90 text-primary-foreground rounded-lg transition font-semibold"
							>
								Fazer Login
							</Link>
							<button
								onClick={() => navigate('/')}
								className="px-6 py-3 bg-foreground/10 hover:bg-foreground/20 rounded-lg transition"
							>
								Voltar para Home
							</button>
						</div>
					</div>
				</div>
				<Footer />
			</div>
		)
	}

	return (
		<div className="min-h-screen">
			<Header />

			<main className="pt-24">
				{/* Título e Info */}
				<div className="container mx-auto px-4 py-8">
					<div className="flex items-start justify-between gap-4 mb-4">
						<h1 className="text-lg md:text-xl font-bold flex-1">
							<ProtectedText text={content.title} />
						</h1>
						<div className="flex gap-2">
							<button
								onClick={() => navigate('/')}
								className="flex items-center gap-2 px-4 py-2 bg-foreground/10 hover:bg-foreground/20 rounded-lg transition-colors whitespace-nowrap"
							>
								<ArrowLeft size={20} />
								<span className="hidden sm:inline">Voltar</span>
							</button>
							{nextContent && (
								<button
									onClick={handleNextVideo}
									className="flex items-center gap-2 px-4 py-2 text-white rounded-lg transition-all whitespace-nowrap hover:opacity-90"
									style={{ backgroundColor: primaryColor }}
									title={`Próximo: ${nextContent.title}`}
								>
									<span className="hidden sm:inline">Próximo</span>
									<ArrowRight size={20} />
								</button>
							)}
						</div>
					</div>
					
					<div className="flex items-center gap-4 text-sm text-foreground/80 mb-8">
						{content.release_year && (
							<div className="flex items-center gap-1">
								<Calendar size={16} />
								<span>{content.release_year}</span>
							</div>
						)}
					</div>
				</div>

				{/* Video Player */}
				{(content.video_url || content.banner_url) && (
					<div className="container mx-auto px-4 mb-12">
						<div className="w-full md:w-[90%] mx-auto">
							<VideoPlayer 
								url={content.video_url || content.banner_url || ''} 
								title={content.title}
								poster={content.thumbnail_url || content.banner_url}
							/>
						</div>
					</div>
				)}

				{/* Trailer */}
				{content.trailer_url && (
					<div className="container mx-auto px-4 mb-12">
						<h2 className="text-2xl font-bold mb-4">Trailer</h2>
						<VideoPlayer 
							url={content.trailer_url} 
							title={`Trailer - ${content.title}`}
						/>
					</div>
				)}

				{/* Content Info */}
				<div className="container mx-auto px-4 mb-12">
					<h2 className="text-2xl font-bold mb-4">Sinopse</h2>
					<p className="text-foreground/80 leading-relaxed max-w-4xl">
						<ProtectedText text={content.long_description || content.description || 'Sem descrição disponível.'} />
					</p>

					{content.categories && content.categories.length > 0 && (
						<div className="mt-6">
							<h3 className="font-semibold mb-2">Categorias</h3>
							<div className="flex flex-wrap gap-2">
								{content.categories.map((cat) => (
									<span 
										key={cat.id}
										className="px-3 py-1 bg-secondary rounded-full text-sm"
									>
										{cat.name}
									</span>
								))}
							</div>
						</div>
					)}
				</div>

				{/* Seasons & Episodes (for series) */}
				{content.seasons && content.seasons.length > 0 && (
					<div className="container mx-auto px-4 mb-12">
						<h2 className="text-2xl font-bold mb-6">Temporadas</h2>
						{content.seasons.map((season) => (
							<div key={season.id} className="mb-8">
								<h3 className="text-xl font-semibold mb-4">
									Temporada {season.season_number}
									{season.title && ` - ${season.title}`}
								</h3>
								{season.episodes && season.episodes.length > 0 && (
									<div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
										{season.episodes.map((episode) => (
											<div 
												key={episode.id}
												className="bg-card rounded-lg p-4 border border-border hover:border-primary transition cursor-pointer"
											>
												<div className="flex gap-4">
													<div className="flex-shrink-0 w-24 h-16 bg-muted rounded flex items-center justify-center">
														<Play size={24} className="text-muted-foreground" />
													</div>
													<div className="flex-1 min-w-0">
														<h4 className="font-semibold text-sm mb-1">
															Ep. {episode.episode_number} - {episode.title}
														</h4>
													</div>
												</div>
												{episode.description && (
													<p className="text-sm text-muted-foreground mt-2 line-clamp-2">
														{episode.description}
													</p>
												)}
											</div>
										))}
									</div>
								)}
							</div>
						))}
					</div>
				)}
			</main>

			<Footer />
		</div>
	)
}
