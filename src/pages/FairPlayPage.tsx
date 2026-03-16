import { useEffect, useRef, useCallback, useState, lazy, Suspense } from 'react'
import { useNavigate } from 'react-router-dom'
import Header from '../components/Header'
import Footer from '../components/Footer'
import { API_URL } from '../config/env'
import './FairPlayPage.css'

// Lazy load do Globe para code-splitting (reduz bundle principal)
const Globe = lazy(() => import('react-globe.gl'))

type GlobePoint = {
	name: string
	lat: number
	lng: number
	color: string
}

// Mapa de coordenadas por nome de país (sem acentos para compatibilidade)
const countryCoords: Record<string, { lat: number; lng: number; color: string }> = {
	'Brasil': { lat: -14.235, lng: -51.9253, color: '#70f0ff' },
	'Argentina': { lat: -38.4161, lng: -63.6167, color: '#70f0ff' },
	'Chile': { lat: -35.6751, lng: -71.543, color: '#70f0ff' },
	'Mexico': { lat: 23.6345, lng: -102.5528, color: '#38bdf8' },
	'USA': { lat: 37.0902, lng: -95.7129, color: '#06b6d4' },
	'Estados Unidos': { lat: 37.0902, lng: -95.7129, color: '#06b6d4' },
	'Canada': { lat: 56.1304, lng: -106.3468, color: '#06b6d4' },
	'Portugal': { lat: 39.3999, lng: -8.2245, color: '#a78bfa' },
	'Espanha': { lat: 40.4637, lng: -3.7492, color: '#a78bfa' },
	'Franca': { lat: 46.2276, lng: 2.2137, color: '#a78bfa' },
	'Alemanha': { lat: 51.1657, lng: 10.4515, color: '#a78bfa' },
	'Italia': { lat: 41.8719, lng: 12.5674, color: '#a78bfa' },
	'Inglaterra': { lat: 52.3555, lng: -1.1743, color: '#a78bfa' },
	'Nigeria': { lat: 9.082, lng: 8.6753, color: '#fbbf24' },
	'Africa do Sul': { lat: -30.5595, lng: 22.9375, color: '#fbbf24' },
	'Egito': { lat: 26.8206, lng: 30.8025, color: '#fbbf24' },
	'India': { lat: 20.5937, lng: 78.9629, color: '#fb7185' },
	'Japao': { lat: 36.2048, lng: 138.2529, color: '#fb7185' },
	'Indonesia': { lat: -0.7893, lng: 113.9213, color: '#fb7185' },
	'China': { lat: 35.8617, lng: 104.1954, color: '#fb7185' },
	'Coreia do Sul': { lat: 35.9078, lng: 127.7669, color: '#fb7185' },
	'Australia': { lat: -25.2744, lng: 133.7751, color: '#34d399' },
	'Nova Zelandia': { lat: -40.9006, lng: 174.886, color: '#34d399' },
}

export default function FairPlayPage() {
	const navigate = useNavigate()
	const [countriesWithContent, setCountriesWithContent] = useState<string[]>([])
	const [isLoadingCountries, setIsLoadingCountries] = useState(true)

	// Buscar países com conteúdo da API (com stale-while-revalidate no backend)
	useEffect(() => {
		const fetchCountries = async () => {
			try {
				const res = await fetch(`${API_URL}/content/countries`)
				const json = await res.json()
				if (json.success && json.data) {
					setCountriesWithContent(json.data)
				}
			} catch (error) {
				console.error('Erro ao buscar países:', error)
			} finally {
				setIsLoadingCountries(false)
			}
		}
		fetchCountries()
	}, [])

	const handleCountryPick = useCallback((countryName: string) => {
		// Redireciona para a página de busca com o país como parâmetro
		navigate(`/search?country=${encodeURIComponent(countryName)}`)
	}, [navigate])

	return (
		<div className="fairplay-root">
			<Header />
			<div className="fairplay-hero">
				<div className="fairplay-overlay">
					<h1 className="fairplay-title">Fairplay pelo Mundo</h1>
					<p className="fairplay-subtitle">
						Descubra historias inspiradoras de fairplay no esporte
					</p>
				</div>
				<section className="fairplay-globe-section">
					<div className="fairplay-globe-container">
						<Suspense fallback={
							<div className="fairplay-loading">
								<div className="fairplay-loading-spinner"></div>
								<p>Carregando globo...</p>
							</div>
						}>
							{/* Opção 1: Globo renderiza imediatamente, países são adicionados quando carregam */}
							<InteractiveGlobe
								countries={countriesWithContent}
								onPick={handleCountryPick}
								isLoading={isLoadingCountries}
							/>
						</Suspense>
					</div>

				</section>
				<div className="fairplay-instructions">
					{isLoadingCountries 
						? 'Carregando países...'
						: countriesWithContent.length > 0 
							? 'Mova o planeta e selecione um pais para ver os videos'
							: 'Nenhum pais com conteudo cadastrado ainda'}
				</div>
			</div>
			<Footer />
		</div>
	)
}

function InteractiveGlobe({
	countries,
	onPick,
	isLoading: _isLoading = false,
}: {
	countries: string[]
	onPick: (countryName: string) => void
	isLoading?: boolean
}) {
	// _isLoading disponível para uso futuro (ex: indicador de loading sobre o globo)
	void _isLoading
	const globeRef = useRef<any>(null)
	const containerRef = useRef<HTMLDivElement>(null)
	const [dimensions, setDimensions] = useState({ width: 0, height: 0 })
	const pauseTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)
	const [isMobile, setIsMobile] = useState(false)

	// Converter nomes de países para pontos no globo
	const points: GlobePoint[] = countries
		.filter(name => countryCoords[name]) // Só países com coordenadas conhecidas
		.map((name) => ({
			name,
			lat: countryCoords[name].lat,
			lng: countryCoords[name].lng,
			color: countryCoords[name].color,
		}))

	const handlePointClick = useCallback(
		(point: object) => {
			const p = point as GlobePoint
			onPick(p.name)
		},
		[onPick],
	)

	const pauseAutoRotate = useCallback(() => {
		const globe = globeRef.current
		if (!globe) return

		globe.controls().autoRotate = false

		if (pauseTimeoutRef.current) {
			clearTimeout(pauseTimeoutRef.current)
		}

		pauseTimeoutRef.current = setTimeout(() => {
			if (globeRef.current) {
				globeRef.current.controls().autoRotate = true
			}
		}, 5000)
	}, [])

	useEffect(() => {
		const updateDimensions = () => {
			setIsMobile(window.innerWidth < 768)
			if (containerRef.current) {
				setDimensions({
					width: containerRef.current.clientWidth,
					height: containerRef.current.clientHeight,
				})
			}
		}

		updateDimensions()
		window.addEventListener('resize', updateDimensions)
		return () => window.removeEventListener('resize', updateDimensions)
	}, [])

	useEffect(() => {
		const globe = globeRef.current
		if (globe) {
			const controls = globe.controls()
			controls.autoRotate = true
			controls.autoRotateSpeed = 0.5
			controls.enableZoom = false
			const isMobile = window.innerWidth < 768
			const altitude = isMobile ? 3.0 : 2.2
			globe.pointOfView({ lat: 20, lng: 0, altitude })
		}
	}, [dimensions])

	useEffect(() => {
		const container = containerRef.current
		if (!container) return

		const handleInteraction = () => pauseAutoRotate()

		container.addEventListener('mousedown', handleInteraction)
		container.addEventListener('touchstart', handleInteraction)
		container.addEventListener('wheel', handleInteraction)

		return () => {
			container.removeEventListener('mousedown', handleInteraction)
			container.removeEventListener('touchstart', handleInteraction)
			container.removeEventListener('wheel', handleInteraction)
			if (pauseTimeoutRef.current) {
				clearTimeout(pauseTimeoutRef.current)
			}
		}
	}, [pauseAutoRotate])

	return (
		<div
			ref={containerRef}
			style={{
				position: 'absolute',
				inset: 0,
				width: '100%',
				height: '100%',
			}}
		>
			{dimensions.width > 0 && dimensions.height > 0 && (
				<Globe
					ref={globeRef}
					width={dimensions.width}
					height={dimensions.height}
					globeImageUrl="https://unpkg.com/three-globe/example/img/earth-blue-marble.jpg"
					bumpImageUrl="https://unpkg.com/three-globe/example/img/earth-topology.png"
					backgroundImageUrl="https://unpkg.com/three-globe/example/img/night-sky.png"
					atmosphereColor="#70f0ff"
					atmosphereAltitude={0.2}
					pointsData={points}
					pointLat="lat"
					pointLng="lng"
					pointColor="color"
					pointAltitude={0.01}
					pointRadius={isMobile ? 1.5 : 0.8}
					pointLabel={() => ''}
					labelsData={points}
					labelLat="lat"
					labelLng="lng"
					labelText="name"
					labelSize={isMobile ? 3.5 : 1.5}
					labelColor={() => 'rgba(255, 255, 255, 0.95)'}
					labelDotRadius={isMobile ? 1.0 : 0.4}
					labelAltitude={0.02}
					onLabelClick={handlePointClick}
					onPointClick={handlePointClick}
					enablePointerInteraction={true}
				/>
			)}
		</div>
	)
}
