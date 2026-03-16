import { useParams, useNavigate, Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { ArrowLeft, Lock } from 'lucide-react'
import Header from '../components/Header'
import Footer from '../components/Footer'
import ContentCard from '../components/ContentCard'
import { api } from '../lib/api'
import { API_URL } from '../config/env'
import { useAuth } from '../contexts/AuthContext'


export default function CategoryPage() {
	const { slug } = useParams<{ slug: string }>()
	const navigate = useNavigate()
	const { isAuthenticated } = useAuth()

	// Buscar menu items para pegar o thumb_format
	const { data: menuItems } = useQuery({
		queryKey: ['menu-items-all'],
		queryFn: async () => {
			const res = await fetch(`${API_URL}/menu?all=true`)
			const json = await res.json()
			return json
		},
		staleTime: 5 * 60 * 1000, // 5 minutos
		gcTime: 10 * 60 * 1000, // 10 minutos
	})

	// Buscar conteúdo por tipo (content_type_label)
	// Menu items do tipo content_type usam o slug para identificar o tipo
	const { data: content, isLoading } = useQuery({
		queryKey: ['content', 'type', slug],
		queryFn: async () => {
			// Buscar diretamente por tipo (content_type_label)
			const result = await api.getContent({ type: slug, limit: 50 })
			console.log(`[CategoryPage] Fetched content for type="${slug}":`, result.data?.length || 0, 'items')
			return result
		},
		enabled: !!slug,
		staleTime: 5 * 60 * 1000, // 5 minutos - dados ficam "frescos" por 5 minutos
		gcTime: 10 * 60 * 1000, // 10 minutos - dados ficam em cache por 10 minutos
	})

	// Encontrar o menu item correspondente para pegar o thumb_format e o label
	const menuItem = menuItems?.data?.find((item: any) => item.slug === slug)
	const thumbFormat = (menuItem?.thumb_format || '16:9') as '16:9' | '9:16' | 'mini-16:9'
	
	// Determinar o título: usar o label do menu item ou o slug como fallback
	const pageTitle = menuItem?.label || slug

	// Verificar se requer autenticação
	const requiresAuth = menuItem?.require_auth === 1 || menuItem?.require_auth === true

	// Se requer autenticação e usuário não está logado, mostrar tela de bloqueio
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

			<main className="pt-24 pb-12">
				<div className="container mx-auto px-4">
					<div className="mb-8">
						<button
							onClick={() => navigate('/')}
							className="flex items-center gap-2 px-4 py-2 mb-4 bg-foreground/10 hover:bg-foreground/20 rounded-lg transition-colors"
						>
							<ArrowLeft size={20} />
							<span>Voltar</span>
						</button>
						<h1 className="text-4xl font-bold mb-2">
							{pageTitle}
						</h1>
					</div>

					{isLoading ? (
						<div className="text-center py-20">
							<p className="text-muted-foreground">Carregando...</p>
						</div>
					) : content?.data && content.data.length > 0 ? (
						<div className={`grid gap-4 ${
							thumbFormat === '16:9' 
								? 'grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4'
								: 'grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6'
						}`}>
							{content.data.map((item) => (
								<ContentCard key={item.id} content={item} thumbFormat={thumbFormat} />
							))}
						</div>
					) : (
						<div className="text-center py-20">
							<p className="text-muted-foreground">Nenhum conteúdo encontrado nesta categoria.</p>
						</div>
					)}
				</div>
			</main>

			<Footer />
		</div>
	)
}
