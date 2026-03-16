import { useState, useEffect, useRef } from 'react'
import { Play, ChevronLeft, ChevronRight, ExternalLink } from 'lucide-react'
import { useQuery } from '@tanstack/react-query'
import Hls from 'hls.js'
import SmartLink from './SmartLink'
import { API_URL } from '../config/env'
import { useAuth } from '../contexts/AuthContext'
import { isVimeoUrl, getVimeoVideoId } from '../lib/youtube'

// Eventos do StoryPlayer para pausar/resumir vídeos do Hero
const PAUSE_HERO_EVENT = 'storyplayer:pause-hero'
const RESUME_HERO_EVENT = 'storyplayer:resume-hero'

// Componente para vídeo HLS no Hero (autoplay, muted, loop)
function HeroHLSVideo({ url, className }: { url: string; className?: string }) {
	const videoRef = useRef<HTMLVideoElement>(null)
	const hlsRef = useRef<Hls | null>(null)
	const [isPaused, setIsPaused] = useState(false)

	// Escutar eventos de pause/resume do StoryPlayer
	useEffect(() => {
		const handlePause = () => {
			setIsPaused(true)
			videoRef.current?.pause()
		}
		const handleResume = () => {
			setIsPaused(false)
			videoRef.current?.play().catch(() => {})
		}
		
		window.addEventListener(PAUSE_HERO_EVENT, handlePause)
		window.addEventListener(RESUME_HERO_EVENT, handleResume)
		
		return () => {
			window.removeEventListener(PAUSE_HERO_EVENT, handlePause)
			window.removeEventListener(RESUME_HERO_EVENT, handleResume)
		}
	}, [])

	useEffect(() => {
		if (!videoRef.current || isPaused) return

		// Limpar instância anterior
		if (hlsRef.current) {
			hlsRef.current.destroy()
			hlsRef.current = null
		}

		// Detectar Safari
		const isSafari = /^((?!chrome|android).)*safari/i.test(navigator.userAgent)

		if (isSafari && videoRef.current.canPlayType('application/vnd.apple.mpegurl')) {
			videoRef.current.src = url
			videoRef.current.play().catch(() => {})
			return
		}

		if (Hls.isSupported()) {
			const hls = new Hls({
				enableWorker: true,
				lowLatencyMode: false,
				startLevel: 2,
			})

			hls.loadSource(url)
			hls.attachMedia(videoRef.current)

			hls.on(Hls.Events.MANIFEST_PARSED, () => {
				if (!isPaused) videoRef.current?.play().catch(() => {})
			})

			hls.on(Hls.Events.ERROR, (_event, data) => {
				if (data.fatal) {
					if (data.type === Hls.ErrorTypes.NETWORK_ERROR) {
						hls.startLoad()
					} else if (data.type === Hls.ErrorTypes.MEDIA_ERROR) {
						hls.recoverMediaError()
					}
				}
			})

			hlsRef.current = hls
		}

		return () => {
			if (hlsRef.current) {
				hlsRef.current.destroy()
				hlsRef.current = null
			}
		}
	}, [url, isPaused])

	return (
		<video
			ref={videoRef}
			className={className}
			autoPlay
			muted
			loop
			playsInline
			preload="auto"
		/>
	)
}


// Componente para vídeo MP4 no Hero (autoplay, muted, loop) com pause/resume
function HeroVideo({ url, className }: { url: string; className?: string }) {
	const videoRef = useRef<HTMLVideoElement>(null)

	useEffect(() => {
		const handlePause = () => videoRef.current?.pause()
		const handleResume = () => videoRef.current?.play().catch(() => {})
		
		window.addEventListener(PAUSE_HERO_EVENT, handlePause)
		window.addEventListener(RESUME_HERO_EVENT, handleResume)
		
		return () => {
			window.removeEventListener(PAUSE_HERO_EVENT, handlePause)
			window.removeEventListener(RESUME_HERO_EVENT, handleResume)
		}
	}, [])

	return (
		<video
			ref={videoRef}
			src={url}
			className={className}
			autoPlay
			muted
			loop
			playsInline
			preload="auto"
		/>
	)
}


interface HeroItem {
	id: number
	title: string
	subtitle?: string
	description?: string
	media_type: 'image' | 'video' | 'uplynk'
	media_url: string
	thumbnail_url?: string
	link_type?: string
	link_id?: number
	link_url?: string
	button_text?: string
	duration?: number
	require_auth?: boolean
}

export default function HeroSection() {
	const [currentIndex, setCurrentIndex] = useState(0)
	const [isMobile, setIsMobile] = useState(false)
	const { isAuthenticated } = useAuth()

	// Detectar se é mobile (< 768px)
	useEffect(() => {
		const checkMobile = () => setIsMobile(window.innerWidth < 768)
		checkMobile()
		window.addEventListener('resize', checkMobile)
		return () => window.removeEventListener('resize', checkMobile)
	}, [])

	const { data } = useQuery({
		queryKey: ['hero-items'],
		queryFn: async () => {
			const res = await fetch(`${API_URL}/hero`)
			const json = await res.json()
			return json.data as HeroItem[]
		},
	})

	// Filtrar itens baseado na autenticação
	const items = (data || []).filter((item: HeroItem) => {
		if (item.require_auth && !isAuthenticated) return false
		return true
	})
	const hasMultipleItems = items.length > 1

	// Auto-advance carousel
	useEffect(() => {
		if (!hasMultipleItems) return

		// Usar a duração do item atual
		const currentItem = items[currentIndex]
		const duration = currentItem?.duration || 5000

		const timer = setTimeout(() => {
			setCurrentIndex((prev) => (prev + 1) % items.length)
		}, duration)

		return () => clearTimeout(timer)
	}, [hasMultipleItems, items.length, currentIndex, items])

	const goToPrevious = () => {
		setCurrentIndex((prev) => (prev - 1 + items.length) % items.length)
	}

	const goToNext = () => {
		setCurrentIndex((prev) => (prev + 1) % items.length)
	}

	if (!items.length) {
		return (
			<div className="relative w-full h-[60vh] flex items-center justify-center" style={{ background: 'hsl(var(--hero-bg))' }}>
				<div className="text-center">
					<h1 className="text-4xl md:text-6xl font-bold mb-4">Carregando...</h1>
				</div>
			</div>
		)
	}

	return (
		<div className="relative w-full overflow-hidden pt-20 md:pt-24" style={{ backgroundColor: 'hsl(var(--hero-bg))' }}>
			<div className={`relative overflow-hidden mx-auto ${isMobile ? 'py-4' : 'max-w-[1600px] py-8 md:py-6'}`}>
				<div 
					className="flex transition-transform duration-700 ease-in-out"
					style={{ 
						transform: isMobile 
							? `translateX(-${currentIndex * 100}%)`
							: `translateX(calc(8% - ${currentIndex * 84}%))`,
						paddingLeft: '0',
						paddingRight: '0'
					}}
				>
					{items.map((item) => {
						const hasValidUrl = item.link_url && typeof item.link_url === 'string' && item.link_url.trim() !== ''
						const hasContentLink = item.link_type === 'content' && item.link_id
						const isVideo = item.media_type === 'video' || item.media_type === 'uplynk'
						
						// Para vídeos sem URL configurada, usar player standalone
						let videoPlayerUrl = null
						if (isVideo && !hasValidUrl && !hasContentLink && item.media_url) {
							// Codificar URL do vídeo em base64 para passar como parâmetro
							const encodedUrl = encodeURIComponent(btoa(item.media_url))
							videoPlayerUrl = `/play/${encodedUrl}`
						}
						
						const shouldShowButton = hasValidUrl || hasContentLink || videoPlayerUrl
					
					return (
							<div 
								key={item.id}
								className={`flex-shrink-0 ${isMobile ? 'px-0' : 'px-1 md:px-2'}`}
								style={{ width: isMobile ? '100%' : '84%' }}
							>
								<div className="relative w-full mx-auto">
									<div className={`relative aspect-video overflow-hidden shadow-2xl bg-black ${isMobile ? 'rounded-none' : 'rounded-lg'}`}>
										{item.media_type === 'uplynk' ? (
											// Vídeo HLS/m3u8 (Uplynk)
											<HeroHLSVideo 
												url={item.media_url} 
												className="w-full h-full object-cover"
											/>
										) : item.media_type === 'video' ? (
											// Verificar se é Vimeo
											isVimeoUrl(item.media_url) ? (
												<iframe
													src={`https://player.vimeo.com/video/${getVimeoVideoId(item.media_url)}?autoplay=1&muted=1&loop=1&background=1&title=0&byline=0&portrait=0&controls=0`}
													className="absolute inset-0 w-full h-full"
													style={{ 
														transform: 'scale(1.2)', // Compensar bordas do player
														transformOrigin: 'center center'
													}}
													frameBorder="0"
													allow="autoplay; fullscreen"
													title={item.title}
												/>
											) : (
												<HeroVideo
													url={item.media_url}
													className="w-full h-full object-cover"
												/>
											)
										) : (
											<img
												src={item.media_url}
												alt={item.title}
												loading="eager"
												decoding="async"
												className="w-full h-full object-cover transition-all duration-500"
												style={{ filter: 'blur(20px)' }}
												onLoad={(e) => {
													e.currentTarget.style.filter = 'blur(0)'
												}}
											/>
										)}
										
										<div className="absolute inset-0 bg-gradient-to-t from-black/95 via-black/50 to-transparent" />
										
										<div className="absolute bottom-0 left-0 right-0 p-4 md:p-8">
											<h1 className="text-xl md:text-4xl font-bold mb-2 text-white drop-shadow-lg line-clamp-2">
												{item.title}
											</h1>
											{item.subtitle && (
												<p className="text-sm md:text-xl mb-2 md:mb-3 text-gray-200 drop-shadow-lg line-clamp-1">
													{item.subtitle}
												</p>
											)}
											{item.description && (
												<p className="hidden md:block text-sm md:text-base mb-4 text-gray-300 drop-shadow-lg line-clamp-2">
													{item.description}
												</p>
											)}
											
											<div className="flex items-center gap-2 md:gap-3">
												{item.link_type !== 'none' && (
													<button className="flex items-center gap-1 md:gap-2 px-4 md:px-6 py-2 md:py-3 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition text-sm md:text-base font-semibold">
														<Play size={16} fill="currentColor" className="md:w-5 md:h-5" />
														Assistir
													</button>
												)}
												
												{shouldShowButton && (
												<SmartLink
													href={
														item.link_url || 
														(item.link_type === 'content' && item.link_id ? `/watch/${item.link_id}` : '') ||
														videoPlayerUrl ||
														'#'
													}
													className="flex items-center gap-1 md:gap-2 px-4 md:px-6 py-2 md:py-3 bg-white/20 backdrop-blur-sm text-white rounded-lg hover:bg-white/30 transition text-sm md:text-base font-semibold"
												>
													<ExternalLink size={16} className="md:w-5 md:h-5" />
													<span>{item.button_text || 'Saiba Mais'}</span>
												</SmartLink>
											)}
											</div>
										</div>
									</div>
								</div>
							</div>
						)
					})}
				</div>

				{hasMultipleItems && (
					<>
						<button
							onClick={goToPrevious}
							className="absolute left-2 md:left-4 top-1/2 -translate-y-1/2 p-2 md:p-3 bg-black/60 hover:bg-black/80 rounded-full transition z-20"
							aria-label="Anterior"
						>
							<ChevronLeft size={24} className="text-white md:w-7 md:h-7" />
						</button>
						<button
							onClick={goToNext}
							className="absolute right-2 md:right-4 top-1/2 -translate-y-1/2 p-2 md:p-3 bg-black/60 hover:bg-black/80 rounded-full transition z-20"
							aria-label="Próximo"
						>
							<ChevronRight size={24} className="text-white md:w-7 md:h-7" />
						</button>
					</>
				)}

				{hasMultipleItems && (
					<div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex gap-2 z-20 justify-center">
						{items.map((_, index) => (
							<button
								key={index}
								onClick={() => setCurrentIndex(index)}
								className={`h-1 rounded-full transition-all ${
									index === currentIndex
										? 'w-8 bg-white'
										: 'w-4 bg-white/50 hover:bg-white/70'
								}`}
								aria-label={`Ir para item ${index + 1}`}
							/>
						))}
					</div>
				)}
			</div>
		</div>
	)
}
