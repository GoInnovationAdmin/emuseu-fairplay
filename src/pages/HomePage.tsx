import { useMemo } from 'react'
import Header from '../components/Header'
import Footer from '../components/Footer'
import HeroSection from '../components/HeroSection'
import ContentCarousel from '../components/ContentCarousel'
import SmartLink from '../components/SmartLink'
import { useInitialData } from '../hooks/useInitialData'
import { useAuth } from '../contexts/AuthContext'


// Função para embaralhar array (Fisher-Yates shuffle)
function shuffleArray<T>(array: T[]): T[] {
	const shuffled = [...array]
	for (let i = shuffled.length - 1; i > 0; i--) {
		const j = Math.floor(Math.random() * (i + 1));
		[shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]]
	}
	return shuffled
}

export default function HomePage() {
	const { isAuthenticated } = useAuth()

	// Buscar TODOS os dados iniciais em uma única chamada otimizada
	const { data: initialData } = useInitialData()

	// Filtrar trilhos que requerem autenticação se o usuário não estiver logado
	const contentTypes = useMemo(() => {
		if (!initialData?.types) return []
		return initialData.types.filter((item) => {
			// Se require_auth está ativo e usuário não está autenticado, não mostrar
			if (item.require_auth && !isAuthenticated) return false
			return true
		})
	}, [initialData?.types, isAuthenticated])

	// Embaralhar destaques toda vez que a página carregar
	const shuffledFeatured = useMemo(() => {
		if (!initialData?.featured) return []
		return shuffleArray(initialData.featured)
	}, [initialData?.featured])

	// Banners
	const banners = initialData?.banners || []
	
	// Separar banners: topo (sem position_after_rail) e posicionados (com position_after_rail)
	const topBanners = banners.filter((b: any) => !b.position_after_rail)
	
	// Função para obter banners que devem aparecer após um trilho específico
	const getBannersAfterRail = (railId: number) => {
		return banners.filter((b: any) => b.position_after_rail === railId)
	}

	// Componente para renderizar um banner
	const renderBanner = (banner: any) => (
		<SmartLink
			key={banner.id}
			href={banner.link_url || '#'}
			className="block mb-4 rounded-lg overflow-hidden hover:opacity-90 transition-opacity relative"
		>
			<div className="relative">
				{/* Imagem Desktop */}
				<img
					src={banner.image_url}
					alt={banner.title}
					className="hidden md:block w-full h-auto object-cover"
				/>
				{/* Imagem Mobile */}
				<img
					src={banner.image_mobile_url || banner.image_url}
					alt={banner.title}
					className="md:hidden w-full h-auto object-cover"
				/>
				
				{/* Texto sobre o banner */}
				{(banner.banner_title || banner.banner_description) && (
					<div className="absolute inset-0 bg-gradient-to-r from-black/70 via-black/40 to-transparent flex items-center">
						<div className="container mx-auto px-4 md:px-8">
							<div className="max-w-2xl">
								{banner.banner_title && (
									<h2 className="text-2xl md:text-4xl lg:text-5xl font-bold text-white mb-2 md:mb-4 drop-shadow-lg">
										{banner.banner_title}
									</h2>
								)}
								{banner.banner_description && (
									<p className="text-sm md:text-lg lg:text-xl text-gray-200 drop-shadow-lg">
										{banner.banner_description}
									</p>
								)}
							</div>
						</div>
					</div>
				)}
			</div>
		</SmartLink>
	)

	return (
		<div className="min-h-screen">
			<Header />
			
			<main>
				<HeroSection />
				
				<div className="container mx-auto py-8">
					{/* Seção de Destaque */}
				{shuffledFeatured.length > 0 && (
					<ContentCarousel title="Em Destaque" content={shuffledFeatured} cardSize="large" isFeatured={true} />
				)}
					
					{/* Banners do topo (sem posição definida) */}
				{topBanners.length > 0 && (
					<div className="my-8">
						{topBanners.map(renderBanner)}
					</div>
				)}
					
					{/* Seções dinâmicas baseadas nos itens do menu */}
				{contentTypes.map((menuItem: any) => {
					const railBanners = getBannersAfterRail(menuItem.id)
					return (
						<div key={menuItem.id}>
							<ContentTypeSection menuItem={menuItem} />
							{/* Banners posicionados após este trilho */}
							{railBanners.length > 0 && (
								<div className="my-8">
									{railBanners.map(renderBanner)}
								</div>
							)}
						</div>
					)
				})}
				</div>
			</main>

			<Footer />
		</div>
	)
}

// Componente para cada seção de tipo de conteúdo (agora recebe conteúdo já carregado)
interface ContentTypeSectionProps {
	menuItem: {
		id: number
		label: string
		slug: string
		thumb_format?: '16:9' | '9:16' | 'mini-16:9'
		randomize_order?: boolean
		auto_scroll?: boolean
		content: any[]
	}
}

function ContentTypeSection({ menuItem }: ContentTypeSectionProps) {
	// Aplicar randomização se configurado
	const content = useMemo(() => {
		if (!menuItem.content || menuItem.content.length === 0) return []
		
		// Se randomize_order estiver ativo, embaralhar o array
		if (menuItem.randomize_order) {
			return shuffleArray(menuItem.content)
		}
		
		return menuItem.content
	}, [menuItem.content, menuItem.randomize_order])

	// Não renderizar se não houver conteúdo
	if (content.length === 0) {
		return null
	}

	return (
		<ContentCarousel 
			title={menuItem.label} 
			content={content} 
			thumbFormat={menuItem.thumb_format} 
			autoScroll={menuItem.auto_scroll || false}
			categorySlug={menuItem.slug}
		/>
	)
}
