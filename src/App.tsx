import { Routes, Route } from 'react-router-dom'
import { useEffect, Suspense, lazy } from 'react'
import HomePage from './pages/HomePage'
import ContentPage from './pages/ContentPage'
import CategoryPage from './pages/CategoryPage'
import { AuthProvider } from './contexts/AuthContext'
import { useSiteSettings } from './hooks/useSiteSettings'
import GoogleAnalytics from './components/GoogleAnalytics'
import MetaTags from './components/MetaTags'
import DynamicTheme from './components/DynamicTheme'
import TranslationWidget from './components/GoogleTranslate'
import { registerServiceWorker } from './utils/serviceWorker'

// Lazy load de páginas menos usadas (reduz bundle inicial)
const AdminPage = lazy(() => import('./pages/AdminPage'))
const AdminLogin = lazy(() => import('./pages/AdminLogin'))
const CustomPage = lazy(() => import('./pages/CustomPage'))
const FilePage = lazy(() => import('./pages/FilePage'))
const SearchPage = lazy(() => import('./pages/SearchPage'))
const FairPlayPage = lazy(() => import('./pages/FairPlayPage'))
const VideoPlayerPage = lazy(() => import('./pages/VideoPlayerPage'))
const Login = lazy(() => import('./pages/Login'))
const Register = lazy(() => import('./pages/Register'))
const ForgotPassword = lazy(() => import('./pages/ForgotPassword'))
const ResetPassword = lazy(() => import('./pages/ResetPassword'))
const VerifyEmail = lazy(() => import('./pages/VerifyEmail'))
const GoogleCallback = lazy(() => import('./pages/GoogleCallback'))

// Loading fallback para lazy components
const PageLoader = () => (
	<div className="min-h-screen bg-background flex items-center justify-center">
		<div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
	</div>
)

function App() {
	// Carregar configurações do site (atualiza favicon e título automaticamente)
	const { settings } = useSiteSettings()

	// Registrar Service Worker para cache offline e performance
	useEffect(() => {
		registerServiceWorker()
	}, [])

	// Detectar quando a página volta a ficar visível após hibernação do navegador
	useEffect(() => {
		let lastActiveTime = Date.now()
		let wasHidden = false

		const handleVisibilityChange = () => {
			if (document.visibilityState === 'hidden') {
				wasHidden = true
				lastActiveTime = Date.now()
			} else if (document.visibilityState === 'visible' && wasHidden) {
				const timeHidden = Date.now() - lastActiveTime
				
				// Se ficou mais de 5 minutos escondido, verificar se precisa recarregar
				if (timeHidden > 5 * 60 * 1000) {
					// Verificar se o React ainda está funcionando tentando acessar o DOM
					const root = document.getElementById('root')
					const hasContent = root && root.children.length > 0
					
					if (!hasContent) {
						// React morreu, recarregar a página
						window.location.reload()
						return
					}
				}
				
				// Forçar re-render suave para garantir que tudo está visível
				document.body.style.opacity = '0.99'
				requestAnimationFrame(() => {
					document.body.style.opacity = '1'
				})
				
				wasHidden = false
			}
		}

		// Também detectar quando a página "acorda" do freeze (Page Lifecycle API)
		const handlePageShow = (event: PageTransitionEvent) => {
			if (event.persisted) {
				// Página foi restaurada do bfcache, pode precisar de refresh
				const root = document.getElementById('root')
				const hasContent = root && root.children.length > 0
				
				if (!hasContent) {
					window.location.reload()
				}
			}
		}

		// Detectar quando o navegador "congela" a página (mobile)
		const handleFreeze = () => {
			lastActiveTime = Date.now()
		}

		const handleResume = () => {
			const timeHidden = Date.now() - lastActiveTime
			
			// Se ficou congelado por mais de 30 segundos, verificar estado
			if (timeHidden > 30 * 1000) {
				const root = document.getElementById('root')
				const hasContent = root && root.children.length > 0
				
				if (!hasContent) {
					window.location.reload()
				}
			}
		}

		document.addEventListener('visibilitychange', handleVisibilityChange)
		window.addEventListener('pageshow', handlePageShow)
		document.addEventListener('freeze', handleFreeze)
		document.addEventListener('resume', handleResume)

		return () => {
			document.removeEventListener('visibilitychange', handleVisibilityChange)
			window.removeEventListener('pageshow', handlePageShow)
			document.removeEventListener('freeze', handleFreeze)
			document.removeEventListener('resume', handleResume)
		}
	}, [])

	return (
		<AuthProvider>
			{/* Tema Dinâmico (cores customizáveis) */}
			<DynamicTheme />

			{/* Meta Tags Dinâmicas */}
			<MetaTags />

			{/* Google Analytics */}
			<GoogleAnalytics measurementId={settings?.google_analytics_id} />

			{/* Widget de Tradução (ConveyThis ou Go Translator) */}
			<TranslationWidget />

			<Routes>
				<Route path="/" element={<HomePage />} />
				<Route path="/watch/:slug" element={<ContentPage />} />
				<Route path="/category/:slug" element={<CategoryPage />} />
				{/* Rotas com lazy loading */}
				<Route path="/play/:videoUrl" element={<Suspense fallback={<PageLoader />}><VideoPlayerPage /></Suspense>} />
				<Route path="/search" element={<Suspense fallback={<PageLoader />}><SearchPage /></Suspense>} />
				<Route path="/fairplay" element={<Suspense fallback={<PageLoader />}><FairPlayPage /></Suspense>} />
				<Route path="/login" element={<Suspense fallback={<PageLoader />}><Login /></Suspense>} />
				<Route path="/register" element={<Suspense fallback={<PageLoader />}><Register /></Suspense>} />
				<Route path="/forgot-password" element={<Suspense fallback={<PageLoader />}><ForgotPassword /></Suspense>} />
				<Route path="/reset-password" element={<Suspense fallback={<PageLoader />}><ResetPassword /></Suspense>} />
				<Route path="/verify-email" element={<Suspense fallback={<PageLoader />}><VerifyEmail /></Suspense>} />
				<Route path="/auth/google/callback" element={<Suspense fallback={<PageLoader />}><GoogleCallback /></Suspense>} />
				<Route path="/admin/login" element={<Suspense fallback={<PageLoader />}><AdminLogin /></Suspense>} />
				<Route path="/admin/*" element={<Suspense fallback={<PageLoader />}><AdminPage /></Suspense>} />
				<Route path="/p/:slug" element={<Suspense fallback={<PageLoader />}><CustomPage /></Suspense>} />
				<Route path="/f/:slug" element={<Suspense fallback={<PageLoader />}><FilePage /></Suspense>} />
			</Routes>
		</AuthProvider>
	)
}

export default App
