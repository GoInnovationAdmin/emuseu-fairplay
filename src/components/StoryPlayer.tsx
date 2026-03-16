import { useState, useEffect, useRef, useCallback } from 'react'
import { ChevronLeft, ChevronRight, X, Loader2 } from 'lucide-react'
import Hls from 'hls.js'
import { ProtectedText } from '../lib/protectText'

// Declarar YouTube IFrame API
declare global {
	interface Window {
		YT: any
		onYouTubeIframeAPIReady?: () => void
	}
}

interface StoryPlayerProps {
	currentContent: any
	allContent: any[]
	onClose?: () => void
}

// Evento global para pausar vídeos do Hero
const PAUSE_HERO_EVENT = 'storyplayer:pause-hero'
const RESUME_HERO_EVENT = 'storyplayer:resume-hero'

export default function StoryPlayer({ currentContent, allContent, onClose }: StoryPlayerProps) {
	const [currentIndex, setCurrentIndex] = useState(() => {
		const idx = allContent.findIndex((c: any) => c.id === currentContent.id)
		return idx !== -1 ? idx : 0
	})
	const [slideOffset, setSlideOffset] = useState(0)
	const [isAnimating, setIsAnimating] = useState(false)
	const [touchStart, setTouchStart] = useState(0)
	const [dragOffset, setDragOffset] = useState(0)
	const [isDragging, setIsDragging] = useState(false)
	const [loadedIndices, setLoadedIndices] = useState<Set<number>>(new Set())
	
	const containerRef = useRef<HTMLDivElement>(null)
	
	// Refs persistentes - não mudam com o índice
	const videoElementsRef = useRef<Map<number, HTMLVideoElement>>(new Map())
	const hlsInstancesRef = useRef<Map<number, Hls>>(new Map())
	const youtubeIframesRef = useRef<Map<number, any>>(new Map())
	const loadedRef = useRef<Set<number>>(new Set())
	
	const [isDesktop, setIsDesktop] = useState(window.innerWidth >= 768)
	
	// Pausar vídeos do Hero ao montar
	useEffect(() => {
		window.dispatchEvent(new CustomEvent(PAUSE_HERO_EVENT))
		return () => {
			window.dispatchEvent(new CustomEvent(RESUME_HERO_EVENT))
		}
	}, [])
	
	useEffect(() => {
		const handleResize = () => setIsDesktop(window.innerWidth >= 768)
		window.addEventListener('resize', handleResize)
		return () => window.removeEventListener('resize', handleResize)
	}, [])

	const currentItem = allContent[currentIndex]
	const prevItem = currentIndex > 0 ? allContent[currentIndex - 1] : null
	const nextItem = currentIndex < allContent.length - 1 ? allContent[currentIndex + 1] : null

	const isYouTubeURL = (url: string) => url?.includes('youtube.com') || url?.includes('youtu.be')
	
	const getYouTubeID = (url: string) => {
		if (!url) return null
		const match = url.match(/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([^&?/]+)/)
		return match ? match[1] : null
	}

	// Registrar elemento de vídeo
	const registerVideo = useCallback((index: number, el: HTMLVideoElement | null) => {
		if (el && !videoElementsRef.current.has(index)) {
			videoElementsRef.current.set(index, el)
		}
	}, [])

	// Carregar vídeo (só carrega se ainda não foi carregado)
	const loadVideo = useCallback((index: number, autoPlay: boolean) => {
		const item = allContent[index]
		if (!item?.video_url) return
		
		// YouTube: controlar via API
		if (isYouTubeURL(item.video_url)) {
			const player = youtubeIframesRef.current.get(index)
			if (player && loadedRef.current.has(index)) {
				try {
					if (autoPlay) {
						player.playVideo()
					} else {
						player.pauseVideo()
					}
				} catch (e) {
					// Ignorar erro
				}
			}
			return
		}
		
		// Já carregado? Só controla play/pause
		if (loadedRef.current.has(index)) {
			const video = videoElementsRef.current.get(index)
			if (video) {
				if (autoPlay) {
					video.muted = false
					video.currentTime = 0
					video.play().catch(() => {})
				} else {
					video.pause()
				}
			}
			return
		}
		
		const video = videoElementsRef.current.get(index)
		if (!video) return
		
		const url = item.video_url
		const isHLS = url.includes('.m3u8')
		const isSafari = /^((?!chrome|android).)*safari/i.test(navigator.userAgent)

		const markLoaded = () => {
			loadedRef.current.add(index)
			setLoadedIndices(new Set(loadedRef.current))
		}

		if (isHLS) {
			if (isSafari && video.canPlayType('application/vnd.apple.mpegurl')) {
				video.src = url
				video.muted = !autoPlay
				video.load()
				video.addEventListener('canplay', () => {
					markLoaded()
					if (autoPlay) video.play().catch(() => {})
				}, { once: true })
			} else if (Hls.isSupported()) {
				const hls = new Hls({
					enableWorker: true,
					lowLatencyMode: false,
					startLevel: 2,
					maxBufferLength: 30,
				})
				hls.loadSource(url)
				hls.attachMedia(video)
				video.muted = !autoPlay
				hlsInstancesRef.current.set(index, hls)
				
				hls.on(Hls.Events.MANIFEST_PARSED, () => {
					video.addEventListener('canplay', () => {
						markLoaded()
						if (autoPlay) video.play().catch(() => {})
					}, { once: true })
				})
				
				hls.on(Hls.Events.ERROR, (_, data) => {
					if (data.fatal) markLoaded()
				})
			}
		} else {
			video.src = url
			video.muted = !autoPlay
			video.load()
			video.addEventListener('canplay', () => {
				markLoaded()
				if (autoPlay) video.play().catch(() => {})
			}, { once: true })
		}
	}, [allContent])

	// Efeito para carregar vídeos - roda quando refs estão prontas
	useEffect(() => {
		// Pequeno delay para garantir que os elementos estão no DOM
		const timer = setTimeout(() => {
			loadVideo(currentIndex, true)
			if (nextItem) loadVideo(currentIndex + 1, false)
		}, 50)
		return () => clearTimeout(timer)
	}, [currentIndex, loadVideo, nextItem])

	// Cleanup
	useEffect(() => {
		return () => {
			hlsInstancesRef.current.forEach(hls => hls.destroy())
			youtubeIframesRef.current.forEach((player: any) => {
				try {
					if (player && typeof player.destroy === 'function') {
						player.destroy()
					}
				} catch (e) {
					// Ignorar erro
				}
			})
		}
	}, [])

	// Carregar YouTube IFrame API
	useEffect(() => {
		const hasYouTube = allContent.some((item: any) => isYouTubeURL(item?.video_url))
		if (!hasYouTube) return

		if (window.YT && window.YT.Player) return

		const tag = document.createElement('script')
		tag.src = 'https://www.youtube.com/iframe_api'
		const firstScriptTag = document.getElementsByTagName('script')[0]
		firstScriptTag.parentNode?.insertBefore(tag, firstScriptTag)
	}, [allContent])

	// Inicializar apenas o player do YouTube do slide atual
	useEffect(() => {
		if (!window.YT || !window.YT.Player) return

		const index = currentIndex
		const item = allContent[index]
		
		// Destruir TODOS os outros players (manter apenas o atual)
		youtubeIframesRef.current.forEach((player, idx) => {
			if (idx !== currentIndex) {
				try {
					if (player && typeof player.destroy === 'function') {
						player.destroy()
					}
				} catch (e) {
					// Ignorar erro
				}
				youtubeIframesRef.current.delete(idx)
				loadedRef.current.delete(idx)
			}
		})
		
		if (!item?.video_url || !isYouTubeURL(item.video_url)) return
		
		// Se player já existe, não recriar
		if (youtubeIframesRef.current.has(index)) {
			return
		}

		const youtubeId = getYouTubeID(item.video_url)
		if (!youtubeId) return

		const container = document.getElementById(`youtube-player-${index}`)
		if (!container) return

		try {
			const player = new window.YT.Player(`youtube-player-${index}`, {
				videoId: youtubeId,
				playerVars: {
					autoplay: 0,
					controls: 1,
					rel: 0,
					modestbranding: 1,
					enablejsapi: 1,
					playsinline: 1,
					origin: window.location.origin,
				},
				events: {
					onReady: () => {
						// Marcar como loaded para remover loading
						loadedRef.current.add(index)
						setLoadedIndices(prev => {
							const newSet = new Set(prev)
							newSet.add(index)
							return newSet
						})
					},
					onStateChange: (event: any) => {
						// 0 = ended
						if (event.data === 0 && index === currentIndex) {
							const nextIdx = currentIndex + 1
							if (nextIdx < allContent.length) {
								setTimeout(() => setCurrentIndex(nextIdx), 500)
							}
						}
					}
				}
			})

			youtubeIframesRef.current.set(index, player as any)
		} catch (error) {
			console.error('Erro ao criar player YouTube:', error)
		}
	}, [currentIndex, allContent])

	// Navegação
	const goToNext = useCallback(() => {
		if (!nextItem || isAnimating) return
		
		// Pausar atual (vídeo ou YouTube)
		const currentVideo = videoElementsRef.current.get(currentIndex)
		if (currentVideo) currentVideo.pause()
		
		const currentYouTube = youtubeIframesRef.current.get(currentIndex)
		if (currentYouTube) {
			try {
				if (typeof currentYouTube.pauseVideo === 'function') {
					currentYouTube.pauseVideo()
				}
			} catch (e) {
				// Ignorar erro
			}
		}
		
		setIsAnimating(true)
		setSlideOffset(-1)
		
		setTimeout(() => {
			const newIndex = currentIndex + 1
			setCurrentIndex(newIndex)
			setSlideOffset(0)
			setIsAnimating(false)
			
			// Play no próximo (vídeo HLS ou YouTube)
			const nextVideo = videoElementsRef.current.get(newIndex)
			if (nextVideo && loadedRef.current.has(newIndex)) {
				nextVideo.muted = false
				nextVideo.currentTime = 0
				nextVideo.play().catch(() => {})
			}
			
			const nextYouTube = youtubeIframesRef.current.get(newIndex)
			if (nextYouTube && loadedRef.current.has(newIndex)) {
				try {
					nextYouTube.playVideo()
				} catch (e) {
					// Ignorar erro
				}
			}
			
			// Preload do novo próximo
			if (newIndex < allContent.length - 1) {
				setTimeout(() => loadVideo(newIndex + 1, false), 100)
			}
			
			window.history.pushState({}, '', `/#/watch/${nextItem.slug}`)
		}, 300)
	}, [nextItem, isAnimating, currentIndex, allContent.length, loadVideo])

	const goToPrev = useCallback(() => {
		if (!prevItem || isAnimating) return
		
		// Pausar atual (vídeo ou YouTube)
		const currentVideo = videoElementsRef.current.get(currentIndex)
		if (currentVideo) currentVideo.pause()
		
		const currentYouTube = youtubeIframesRef.current.get(currentIndex)
		if (currentYouTube) {
			try {
				if (typeof currentYouTube.pauseVideo === 'function') {
					currentYouTube.pauseVideo()
				}
			} catch (e) {
				// Ignorar erro
			}
		}
		
		setIsAnimating(true)
		setSlideOffset(1)
		
		setTimeout(() => {
			const newIndex = currentIndex - 1
			setCurrentIndex(newIndex)
			setSlideOffset(0)
			setIsAnimating(false)
			
			// Play no anterior (vídeo HLS ou YouTube)
			const prevVideo = videoElementsRef.current.get(newIndex)
			if (prevVideo && loadedRef.current.has(newIndex)) {
				prevVideo.muted = false
				prevVideo.currentTime = 0
				prevVideo.play().catch(() => {})
			}
			
			const prevYouTube = youtubeIframesRef.current.get(newIndex)
			if (prevYouTube && loadedRef.current.has(newIndex)) {
				try {
					prevYouTube.playVideo()
				} catch (e) {
					// Ignorar erro
				}
			}
			
			// Preload do novo anterior
			if (newIndex > 0) {
				setTimeout(() => loadVideo(newIndex - 1, false), 100)
			}
			
			window.history.pushState({}, '', `/#/watch/${prevItem.slug}`)
		}, 300)
	}, [prevItem, isAnimating, currentIndex, loadVideo])

	// Touch handlers
	const handleTouchStart = (e: React.TouchEvent) => {
		if (isAnimating) return
		setTouchStart(e.targetTouches[0].clientX)
		setIsDragging(true)
	}

	const handleTouchMove = (e: React.TouchEvent) => {
		if (!isDragging || isAnimating) return
		const currentX = e.targetTouches[0].clientX
		const diff = currentX - touchStart
		const maxDrag = window.innerWidth * 0.4
		setDragOffset(Math.max(-maxDrag, Math.min(maxDrag, diff)))
	}

	const handleTouchEnd = () => {
		if (!isDragging) return
		setIsDragging(false)
		
		const threshold = 50
		if (dragOffset < -threshold && nextItem) {
			goToNext()
		} else if (dragOffset > threshold && prevItem) {
			goToPrev()
		}
		
		setDragOffset(0)
		setTouchStart(0)
	}

	// Keyboard
	useEffect(() => {
		const handleKeyDown = (e: KeyboardEvent) => {
			if (e.key === 'ArrowLeft') {
				e.preventDefault()
				goToPrev()
			} else if (e.key === 'ArrowRight') {
				e.preventDefault()
				goToNext()
			} else if (e.key === 'Escape' && onClose) {
				e.preventDefault()
				onClose()
			}
		}
		window.addEventListener('keydown', handleKeyDown, true)
		return () => window.removeEventListener('keydown', handleKeyDown, true)
	}, [goToPrev, goToNext, onClose])

	useEffect(() => {
		containerRef.current?.focus()
	}, [currentIndex])

	const handleEnded = (index: number) => {
		if (index === currentIndex && nextItem) goToNext()
	}

	const handleVideoClick = (index: number) => {
		if (index !== currentIndex) return
		const video = videoElementsRef.current.get(index)
		if (video) {
			if (video.paused) video.play().catch(() => {})
			else video.pause()
		}
	}

	if (!currentItem) return null

	const getSlideTransform = (index: number) => {
		let position = 0
		if (index < currentIndex) position = -1
		else if (index > currentIndex) position = 1
		
		const animOffset = slideOffset * 100
		const dragPercent = isDragging ? (dragOffset / window.innerWidth) * 100 : 0
		const totalOffset = (position * 100) + animOffset + dragPercent
		
		return `translateX(${totalOffset}%)`
	}

	const containerClasses = isDesktop
		? "fixed inset-0 bg-black z-40 flex items-center justify-center outline-none pt-16"
		: "fixed inset-0 bg-black z-50 flex items-center justify-center outline-none"

	// Renderizar current, prev e next
	const indicesToRender = [currentIndex - 1, currentIndex, currentIndex + 1]
		.filter(i => i >= 0 && i < allContent.length)

	return (
		<div 
			ref={containerRef}
			tabIndex={0}
			className={containerClasses}
			onTouchStart={handleTouchStart}
			onTouchMove={handleTouchMove}
			onTouchEnd={handleTouchEnd}
		>
			{/* Progress indicators */}
			<div className={`absolute ${isDesktop ? 'top-20' : 'top-4'} left-4 right-16 z-40 flex items-center gap-1`}>
				{allContent.map((_, idx) => (
					<div
						key={idx}
						className={`h-1 flex-1 rounded-full transition-all ${
							idx === currentIndex ? 'bg-white' : idx < currentIndex ? 'bg-white/50' : 'bg-white/20'
						}`}
					/>
				))}
			</div>

			{/* Close button */}
			{onClose && (
				<button
					onClick={onClose}
					className={`absolute ${isDesktop ? 'top-20' : 'top-4'} right-4 z-50 p-2 bg-black/50 hover:bg-black/70 rounded-full transition-colors`}
				>
					<X size={24} className="text-white" />
				</button>
			)}

			{/* Nav buttons */}
			{prevItem && (
				<button
					onClick={goToPrev}
					className="absolute left-2 md:left-4 top-1/2 -translate-y-1/2 z-40 p-2 md:p-3 bg-black/50 hover:bg-black/70 rounded-full transition-colors"
				>
					<ChevronLeft size={24} className="text-white md:w-8 md:h-8" />
				</button>
			)}
			{nextItem && (
				<button
					onClick={goToNext}
					className="absolute right-2 md:right-4 top-1/2 -translate-y-1/2 z-40 p-2 md:p-3 bg-black/50 hover:bg-black/70 rounded-full transition-colors"
				>
					<ChevronRight size={24} className="text-white md:w-8 md:h-8" />
				</button>
			)}

			{/* Slides container */}
			<div className="relative w-full h-full overflow-hidden">
				{indicesToRender.map(index => {
					const item = allContent[index]
					const isCurrent = index === currentIndex
					const isLoaded = loadedIndices.has(index)
					const isYouTube = isYouTubeURL(item?.video_url)
					const youtubeId = isYouTube ? getYouTubeID(item.video_url) : null
					
					return (
						<div 
							key={index}
							className="absolute inset-0 w-full h-full transition-transform duration-300 ease-out"
							style={{ transform: getSlideTransform(index) }}
						>
							{/* Loading apenas para o atual */}
							{isCurrent && !isLoaded && (
								<div className="absolute inset-0 flex items-center justify-center bg-black z-20">
									<Loader2 size={48} className="text-white animate-spin" />
								</div>
							)}
							
							{isYouTube && youtubeId ? (
							// YouTube: div vazio que será transformado em player pela API
							<div 
								id={`youtube-player-${index}`}
								className="w-full h-full"
								style={{ position: 'relative', zIndex: 1 }}
							/>
						) : (
								<video
									ref={(el) => registerVideo(index, el)}
									className="w-full h-full object-contain"
									playsInline
									preload="auto"
									onEnded={() => handleEnded(index)}
									onClick={() => handleVideoClick(index)}
								/>
							)}
							
							<div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent p-4 pb-8 pointer-events-none" style={{ zIndex: 10 }}>
								<h1 className="text-white text-xl md:text-2xl font-bold mb-1">
									<ProtectedText text={item.title} />
								</h1>
								{isCurrent && item.description && (
									<p className="text-white/80 text-sm line-clamp-2">
										<ProtectedText text={item.description} />
									</p>
								)}
							</div>
						</div>
					)
				})}
			</div>
		</div>
	)
}

export { PAUSE_HERO_EVENT, RESUME_HERO_EVENT }
