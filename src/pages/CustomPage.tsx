import { useParams, useNavigate } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { Linkedin, Globe, Mail, Phone, ArrowLeft, Lock } from 'lucide-react'
import Header from '../components/Header'
import Footer from '../components/Footer'
import { API_URL } from '../config/env'
import { useAuth } from '../contexts/AuthContext'


interface GalleryPerson {
	image_url: string
	name: string
	role: string
	group: string
	icon: 'linkedin' | 'website' | 'email' | 'phone' | ''
	link: string
}

export default function CustomPage() {
	const { slug } = useParams<{ slug: string }>()
	const navigate = useNavigate()
	const { isAuthenticated } = useAuth()

	const { data, isLoading, error } = useQuery({
		queryKey: ['page', slug],
		queryFn: async () => {
			console.log('Fetching page:', slug)
			const res = await fetch(`${API_URL}/pages/${slug}`)
			console.log('Response status:', res.status)
			if (!res.ok) throw new Error('Page not found')
			const json = await res.json()
			console.log('Page data:', json)
			return json
		},
		enabled: !!slug,
	})

	const page = data?.data
	
	console.log('CustomPage render:', { slug, isLoading, error, page })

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

	if (!page) {
		return (
			<div className="min-h-screen">
				<Header />
				<div className="container mx-auto px-4 py-20 text-center">
					<h1 className="text-4xl font-bold mb-4">Página não encontrada</h1>
					<p className="text-muted-foreground">A página que você procura não existe.</p>
				</div>
			</div>
		)
	}

	// Verificar se a página requer autenticação
	if (page.require_auth && !isAuthenticated) {
		return (
			<div className="min-h-screen">
				<Header />
				<div className="container mx-auto px-4 py-20">
					<div className="max-w-2xl mx-auto text-center">
						<div className="mb-6 flex justify-center">
							<div className="w-20 h-20 rounded-full bg-primary/10 flex items-center justify-center">
								<Lock size={40} className="text-primary" />
							</div>
						</div>
						<h1 className="text-4xl font-bold mb-4">Conteúdo Restrito</h1>
						<p className="text-muted-foreground mb-8 text-lg">
							Esta página está disponível somente para usuários cadastrados.
						</p>
						<div className="flex gap-4 justify-center">
							<button
								onClick={() => navigate('/login')}
								className="px-6 py-3 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 font-medium"
							>
								Fazer Login
							</button>
							<button
								onClick={() => navigate('/register')}
								className="px-6 py-3 bg-secondary text-secondary-foreground rounded-lg hover:bg-secondary/90 font-medium"
							>
								Criar Conta
							</button>
							<button
								onClick={() => navigate('/')}
								className="px-6 py-3 bg-muted text-foreground rounded-lg hover:bg-muted/80 font-medium"
							>
								Voltar ao Início
							</button>
						</div>
					</div>
				</div>
				<Footer />
			</div>
		)
	}

	// Função para renderizar ícone
	const getIcon = (iconType: string) => {
		switch (iconType) {
			case 'linkedin': return <Linkedin size={14} />
			case 'website': return <Globe size={14} />
			case 'email': return <Mail size={14} />
			case 'phone': return <Phone size={14} />
			default: return null
		}
	}

	// Função para formatar link
	const formatLink = (icon: string, link: string) => {
		if (icon === 'email' && !link.startsWith('mailto:')) {
			return `mailto:${link}`
		}
		if (icon === 'phone' && !link.startsWith('tel:')) {
			return `tel:${link}`
		}
		return link
	}

	// Parse gallery data e groups se existirem
	const galleryData: GalleryPerson[] = page.gallery_data ? JSON.parse(page.gallery_data) : []
	const galleryGroups: string[] = page.gallery_groups ? JSON.parse(page.gallery_groups) : []
	
	// Agrupar pessoas por grupo
	const groupedPeople = galleryGroups.length > 0 
		? galleryGroups.map(group => ({
				group,
				people: galleryData.filter(person => person.group === group)
		  }))
		: [{ group: '', people: galleryData }]

	return (
		<div className="min-h-screen">
			<Header />

			<main className="pt-20">
				{/* Iframe ocupa largura total, outros tipos usam container */}
				{page.page_type === 'iframe' ? (
					<div className="w-full">
						{/* Botão Voltar - usa container para alinhar com header */}
						<div className="container mx-auto px-4 mb-4">
							<div className="flex justify-end">
								<button
									onClick={() => navigate('/')}
									className="flex items-center gap-2 px-4 py-2 bg-foreground/10 hover:bg-foreground/20 rounded-lg transition-colors whitespace-nowrap"
								>
									<ArrowLeft size={20} />
									<span className="hidden sm:inline">Voltar</span>
								</button>
							</div>
						</div>
						{page.iframe_html ? (
							// Renderizar HTML direto na página (permite tradução pelo ConveyThis)
							// isolation isola estilos sem afetar header/menu
							<div 
								className="w-full iframe-html-content"
								style={{ 
									minHeight: 'calc(100vh - 5rem)',
									isolation: 'isolate',
								}}
								dangerouslySetInnerHTML={{ __html: page.iframe_html }}
							/>
						) : (
							// Renderizar iframe com URL
							<div 
								className={`w-full relative ${page.iframe_scroll ? 'overflow-auto' : 'overflow-hidden'}`}
								style={{ height: page.iframe_scroll ? 'auto' : 'calc(100vh - 5rem)', minHeight: page.iframe_scroll ? 'calc(100vh - 5rem)' : undefined }}
							>
								<iframe
									src={page.iframe_url || ''}
									className="w-full border-0"
									style={{ 
										height: page.iframe_scroll ? '100%' : '110%', 
										minHeight: page.iframe_scroll ? 'calc(100vh - 5rem)' : undefined,
										marginTop: '0', 
										marginBottom: page.iframe_scroll ? '0' : '-10%' 
									}}
									title={page.title}
									allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
									allowFullScreen
								/>
							</div>
						)}
					</div>
				) : (
				<div className="container mx-auto px-4 py-8">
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

					{/* Renderizar baseado no tipo de página */}
					{page.page_type === 'gallery' ? (
						<div className="space-y-12">
							{groupedPeople.map((groupData, groupIndex) => (
								<div key={groupIndex}>
									{groupData.group && (
										<h2 className="text-3xl font-bold mb-6">{groupData.group}</h2>
									)}
									<div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
										{groupData.people.map((person, index) => (
											<div key={index} className="bg-card border border-border rounded-lg overflow-hidden hover:shadow-lg transition-shadow">
												{/* Foto */}
												{person.image_url && (
													<div className="aspect-square overflow-hidden">
														<img 
															src={person.image_url} 
															alt={person.name}
															className="w-full h-full object-cover"
														/>
													</div>
												)}
												
												{/* Informações */}
												<div className="p-3">
													<h3 className="font-bold text-base mb-1">{person.name}</h3>
													<p className="text-xs text-muted-foreground mb-2">{person.role}</p>
													
													{/* Link com ícone */}
													{person.icon && person.link && (
														<a
															href={formatLink(person.icon, person.link)}
															target="_blank"
															rel="noopener noreferrer"
															className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md transition-colors text-xs font-medium ${
																person.icon === 'linkedin' 
																	? 'bg-[#0A66C2] text-white hover:bg-[#004182]' 
																	: 'bg-primary text-primary-foreground hover:bg-primary/90'
															}`}
														>
															{getIcon(person.icon)}
															<span>
																{person.icon === 'linkedin' && 'LinkedIn'}
																{person.icon === 'website' && 'Website'}
																{person.icon === 'email' && 'Email'}
																{person.icon === 'phone' && 'Telefone'}
															</span>
														</a>
													)}
												</div>
											</div>
										))}
									</div>
								</div>
							))}
						</div>
					) : (
						<div 
							className="prose prose-invert max-w-none custom-page-content"
							dangerouslySetInnerHTML={{ __html: page.content }}
						/>
					)}
				</div>
				)}
			</main>

			<Footer />

			<style>{`
				.custom-page-content {
					color: hsl(var(--foreground));
					line-height: 1.5;
				}
				.custom-page-content h1 {
					font-size: 2.5rem;
					font-weight: bold;
					margin-top: 2rem;
					margin-bottom: 1rem;
				}
				.custom-page-content h2 {
					font-size: 2rem;
					font-weight: bold;
					margin-top: 1.5rem;
					margin-bottom: 0.75rem;
				}
				.custom-page-content h3 {
					font-size: 1.5rem;
					font-weight: bold;
					margin-top: 1.25rem;
					margin-bottom: 0.5rem;
				}
				.custom-page-content p {
					margin-bottom: 0.5rem;
				}
				/* Alinhamento de texto - Quill usa classes .ql-align-* */
				.custom-page-content .ql-align-center {
					text-align: center;
				}
				.custom-page-content .ql-align-right {
					text-align: right;
				}
				.custom-page-content .ql-align-left {
					text-align: left;
				}
				.custom-page-content .ql-align-justify {
					text-align: justify;
				}
				/* Tamanhos de fonte - Quill */
				.custom-page-content .ql-size-small {
					font-size: 0.75em;
				}
				.custom-page-content .ql-size-large {
					font-size: 1.5em;
				}
				.custom-page-content .ql-size-huge {
					font-size: 2.5em;
				}
				/* Fontes - Quill */
				.custom-page-content .ql-font-serif {
					font-family: Georgia, Times New Roman, serif;
				}
				.custom-page-content .ql-font-monospace {
					font-family: Monaco, Courier New, monospace;
				}
				.custom-page-content ul,
				.custom-page-content ol {
					margin-left: 2rem;
					margin-bottom: 1rem;
				}
				.custom-page-content li {
					margin-bottom: 0.5rem;
				}
				.custom-page-content a {
					color: hsl(var(--primary));
					text-decoration: underline;
				}
				.custom-page-content a:hover {
					opacity: 0.8;
				}
				.custom-page-content img {
					max-width: 100%;
					height: auto;
					border-radius: 0.5rem;
					margin: 1rem 0;
					display: inline-block;
				}
				/* Alinhamento de imagens - suporte para float e classes Quill */
				.custom-page-content img[style*="float: left"],
				.custom-page-content img.ql-align-left {
					float: left !important;
					margin-right: 1rem !important;
					margin-bottom: 0.5rem !important;
					margin-left: 0 !important;
				}
				.custom-page-content img[style*="float: right"],
				.custom-page-content img.ql-align-right {
					float: right !important;
					margin-left: 1rem !important;
					margin-bottom: 0.5rem !important;
					margin-right: 0 !important;
				}
				.custom-page-content img[style*="display: block"],
				.custom-page-content img.ql-align-center {
					display: block !important;
					margin-left: auto !important;
					margin-right: auto !important;
					float: none !important;
				}
				.custom-page-content iframe {
					max-width: 100%;
					border-radius: 0.5rem;
					margin: 1.5rem 0;
				}
				.custom-page-content strong {
					font-weight: bold;
				}
				.custom-page-content em {
					font-style: italic;
				}
				.custom-page-content u {
					text-decoration: underline;
				}
				.custom-page-content s {
					text-decoration: line-through;
				}
				
				/* Layouts de Colunas */
				.custom-page-content .columns-2-layout {
					display: grid !important;
					grid-template-columns: repeat(2, 1fr) !important;
					gap: 2rem !important;
					margin: 2rem 0 !important;
				}
				.custom-page-content .columns-3-layout {
					display: grid !important;
					grid-template-columns: repeat(3, 1fr) !important;
					gap: 1.5rem !important;
					margin: 2rem 0 !important;
				}
				.custom-page-content .columns-4-layout {
					display: grid !important;
					grid-template-columns: repeat(2, 1fr) !important;
					gap: 1.5rem !important;
					margin: 2rem 0 !important;
				}
				.custom-page-content .column {
					padding: 1.5rem !important;
					background: hsl(var(--muted) / 0.3) !important;
					border-radius: 0.5rem !important;
					border: 1px solid hsl(var(--border)) !important;
					min-height: 100px !important;
				}
				.custom-page-content .column p {
					margin-bottom: 0.5rem;
				}
				.custom-page-content .column p:last-child {
					margin-bottom: 0;
				}
				.custom-page-content .column > p:first-child {
					margin-top: 0;
				}
				
				/* Responsivo - em mobile, colunas viram linhas */
				@media (max-width: 768px) {
					.custom-page-content .columns-2-layout,
					.custom-page-content .columns-3-layout,
					.custom-page-content .columns-4-layout {
						grid-template-columns: 1fr;
						gap: 1rem;
					}
				}
				
				/* Galeria de Imagens - Grid Fixo */
				.custom-page-content .image-gallery {
					display: grid;
					gap: 1rem;
					margin: 2rem 0;
				}
				
				/* Grid dinâmico baseado em data-columns */
				.custom-page-content .image-gallery[data-columns="2"] {
					grid-template-columns: repeat(2, 1fr);
				}
				.custom-page-content .image-gallery[data-columns="3"] {
					grid-template-columns: repeat(3, 1fr);
				}
				.custom-page-content .image-gallery[data-columns="4"] {
					grid-template-columns: repeat(4, 1fr);
				}
				.custom-page-content .image-gallery[data-columns="5"] {
					grid-template-columns: repeat(5, 1fr);
				}
				.custom-page-content .image-gallery[data-columns="6"] {
					grid-template-columns: repeat(6, 1fr);
				}
				.custom-page-content .image-gallery[data-columns="7"] {
					grid-template-columns: repeat(7, 1fr);
				}
				.custom-page-content .image-gallery[data-columns="8"] {
					grid-template-columns: repeat(8, 1fr);
				}
				
				.custom-page-content .gallery-item {
					border-radius: 0.5rem;
					overflow: hidden;
					background: hsl(var(--card));
					border: 1px solid hsl(var(--border));
					transition: transform 0.2s, box-shadow 0.2s;
					aspect-ratio: 1;
					display: flex;
					flex-direction: column;
				}
				.custom-page-content .gallery-item:hover {
					transform: translateY(-4px);
					box-shadow: 0 8px 16px rgba(0,0,0,0.3);
				}
				.custom-page-content .gallery-item img {
					width: 100%;
					height: 100%;
					object-fit: cover;
					margin: 0;
					display: block;
					flex: 1;
				}
				.custom-page-content .gallery-caption {
					padding: 0.75rem;
					text-align: center;
					font-weight: 500;
					font-size: 0.875rem;
					margin: 0;
					background: hsl(var(--muted) / 0.5);
					flex-shrink: 0;
				}
				
				/* Responsivo - galeria em mobile (2 colunas) */
				@media (max-width: 768px) {
					.custom-page-content .image-gallery[data-columns] {
						grid-template-columns: repeat(2, 1fr) !important;
						gap: 0.75rem;
					}
				}
			`}</style>
		</div>
	)
}
