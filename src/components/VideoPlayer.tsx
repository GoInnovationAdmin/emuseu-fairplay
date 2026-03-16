import { useState, useRef, useEffect } from 'react'
import { Play } from 'lucide-react'
import { useQuery } from '@tanstack/react-query'
import Player from '@vimeo/player'
import { isYouTubeUrl, getYouTubeEmbedUrl, isVimeoUrl, getVimeoEmbedUrl, getVimeoVideoId } from '../lib/youtube'
import { API_URL } from '../config/env'
import { trackVideoStart, trackVideoPause, trackVideoProgress, trackVideoComplete, trackVideoUnmute } from './GoogleAnalytics'


interface VideoPlayerProps {
	url: string
	title?: string
	className?: string
	poster?: string
}

// Declarar YouTube IFrame API no window
declare global {
	interface Window {
		YT: any
		onYouTubeIframeAPIReady?: () => void
	}
}

export default function VideoPlayer({ url, title = 'Video', className = '', poster }: VideoPlayerProps) {
	const videoRef = useRef<HTMLVideoElement>(null)
	const youtubePlayerRef = useRef<any>(null)
	const youtubeContainerRef = useRef<HTMLDivElement>(null)
	const vimeoContainerRef = useRef<HTMLDivElement>(null)
	const vimeoPlayerRef = useRef<Player | null>(null)
	const [error, setError] = useState(false)
	const [retryCount, setRetryCount] = useState(0)
	const [isLoading, setIsLoading] = useState(true)
	const [showCustomPlay, setShowCustomPlay] = useState(true)
	const [progressMilestones, setProgressMilestones] = useState<Set<number>>(new Set())
	const [hasStarted, setHasStarted] = useState(false)
	
	// Verificar se é URL do YouTube ou Vimeo
	const isYouTube = isYouTubeUrl(url)
	const isVimeo = isVimeoUrl(url)
	const isExternalVideo = isYouTube || isVimeo
	
	// Se for YouTube ou Vimeo, tentar extrair URL de embed
	// Se não for, usar a URL diretamente (vídeo local ou externo)
	const embedUrl = isYouTube 
		? getYouTubeEmbedUrl(url) 
		: isVimeo 
			? getVimeoEmbedUrl(url) 
			: url
	
	// Validar se a URL externa é válida
	const hasInvalidExternalUrl = isExternalVideo && !embedUrl
	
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

	// Timeout para forçar o loading a desaparecer após 3 segundos
	useEffect(() => {
		const loadingTimeout = setTimeout(() => {
			if (isLoading) {
				console.log('Loading timeout - forçando exibição do player')
				setIsLoading(false)
			}
		}, 3000)
		
		return () => clearTimeout(loadingTimeout)
	}, [isLoading])

	// Retry automático em caso de erro
	useEffect(() => {
		if (error && retryCount < 3 && videoRef.current) {
			const timer = setTimeout(() => {
				console.log(`Tentando recarregar vídeo (tentativa ${retryCount + 1}/3)...`)
				setError(false)
				setIsLoading(true)
				videoRef.current?.load()
				setRetryCount(prev => prev + 1)
			}, 2000) // Aguarda 2 segundos antes de tentar novamente
			
			return () => clearTimeout(timer)
		}
	}, [error, retryCount])

	const handleError = () => {
		console.error('Erro ao carregar vídeo:', embedUrl)
		setError(true)
		setIsLoading(false)
	}

	const handleLoadedMetadata = () => {
		console.log('Metadados carregados - exibindo player')
		setIsLoading(false)
	}

	const handleLoadedData = () => {
		console.log('Vídeo carregado com sucesso')
		setIsLoading(false)
		setError(false)
	}

	const handleCanPlay = () => {
		console.log('Vídeo pronto para tocar')
		setIsLoading(false)
	}
	
	const handlePlay = () => {
		setShowCustomPlay(false)
		if (!hasStarted) {
			trackVideoStart(title, url, 'local')
			setHasStarted(true)
		}
	}
	
	const handleCustomPlayClick = () => {
		if (videoRef.current) {
			videoRef.current.play()
			setShowCustomPlay(false)
		}
	}

	// Refs para tracking do Vimeo (evita re-render do useEffect)
	const vimeoHasStartedRef = useRef(false)
	const vimeoMilestonesRef = useRef<Set<number>>(new Set())

	// useEffect para inicializar o player Vimeo (deve estar antes de qualquer return)
	useEffect(() => {
		if (!isVimeo || !vimeoContainerRef.current) return
		
		const videoId = getVimeoVideoId(url)
		if (!videoId) return

		// Resetar refs
		vimeoHasStartedRef.current = false
		vimeoMilestonesRef.current = new Set()

		// Criar player Vimeo
		const player = new Player(vimeoContainerRef.current, {
			id: parseInt(videoId),
			responsive: true,
			title: false,
			byline: false,
			portrait: false,
			playsinline: true,
		})

		vimeoPlayerRef.current = player

		// Eventos de tracking
		player.on('loaded', () => {
			setIsLoading(false)
		})

		player.on('play', () => {
			if (!vimeoHasStartedRef.current) {
				trackVideoStart(title, url, 'vimeo')
				vimeoHasStartedRef.current = true
			}
		})

		player.on('pause', async () => {
			try {
				const currentTime = await player.getCurrentTime()
				const duration = await player.getDuration()
				trackVideoPause(title, currentTime, duration)
			} catch (e) {
				// Ignorar erro
			}
		})

		player.on('ended', async () => {
			try {
				const duration = await player.getDuration()
				trackVideoComplete(title, duration)
				vimeoMilestonesRef.current = new Set()
				vimeoHasStartedRef.current = false
			} catch (e) {
				// Ignorar erro
			}
		})

		player.on('timeupdate', (data: { seconds: number; percent: number; duration: number }) => {
			const percentWatched = data.percent * 100
			const milestones = [25, 50, 75]
			
			milestones.forEach((milestone) => {
				if (percentWatched >= milestone && !vimeoMilestonesRef.current.has(milestone)) {
					trackVideoProgress(title, milestone, data.seconds, data.duration)
					vimeoMilestonesRef.current.add(milestone)
				}
			})
		})

		player.on('error', () => {
			setError(true)
			setIsLoading(false)
		})

		return () => {
			player.destroy()
			vimeoPlayerRef.current = null
		}
	}, [isVimeo, url, title]) // Removido hasStarted e vimeoMilestones das dependências

	// Validação de URL
	if (!url) {
		return (
			<div className={`bg-muted rounded-lg flex items-center justify-center ${className}`} style={{ minHeight: '400px' }}>
				<p className="text-muted-foreground">Nenhuma URL de vídeo fornecida</p>
			</div>
		)
	}
	
	// URL externa inválida (YouTube ou Vimeo)
	if (hasInvalidExternalUrl) {
		return (
			<div className={`bg-muted rounded-lg flex items-center justify-center ${className}`} style={{ minHeight: '400px' }}>
				<div className="text-center p-6">
					<p className="text-destructive font-semibold mb-2">URL de vídeo inválida</p>
					<p className="text-muted-foreground text-sm">Verifique se a URL do YouTube ou Vimeo está correta</p>
					<p className="text-muted-foreground text-xs mt-2 font-mono break-all">{url}</p>
				</div>
			</div>
		)
	}

	// Carregar YouTube IFrame API
	useEffect(() => {
		if (!isYouTube || !embedUrl) return

		// Verificar se a API já está carregada
		if (window.YT && window.YT.Player) {
			initYouTubePlayer()
			return
		}

		// Carregar script da API do YouTube
		const tag = document.createElement('script')
		tag.src = 'https://www.youtube.com/iframe_api'
		const firstScriptTag = document.getElementsByTagName('script')[0]
		firstScriptTag.parentNode?.insertBefore(tag, firstScriptTag)

		// Callback quando a API estiver pronta
		window.onYouTubeIframeAPIReady = () => {
			initYouTubePlayer()
		}

		return () => {
			if (youtubePlayerRef.current) {
				youtubePlayerRef.current.destroy()
			}
		}
	}, [isYouTube, embedUrl])

	// Inicializar player do YouTube
	const initYouTubePlayer = () => {
		if (!youtubeContainerRef.current || !window.YT) return

		// Extrair video ID da URL de embed
		const videoId = embedUrl?.split('/embed/')[1]?.split('?')[0]
		if (!videoId) return

		youtubePlayerRef.current = new window.YT.Player(youtubeContainerRef.current, {
			videoId: videoId,
			playerVars: {
				autoplay: 0,
				controls: 1,
				rel: 0,
				modestbranding: 1,
				enablejsapi: 1,
				playsinline: 1, // Necessário para iOS
				origin: window.location.origin, // Necessário para WebView
				widget_referrer: window.location.origin,
			},
			events: {
				onReady: onPlayerReady,
				onStateChange: onPlayerStateChange,
				onError: onPlayerError,
			},
		})
	}

	// Quando o player estiver pronto
	const onPlayerReady = () => {
		console.log('YouTube player pronto')
		setIsLoading(false)
	}

	// Quando ocorrer erro no player
	const onPlayerError = (event: any) => {
		console.error('Erro no YouTube player:', event.data)
		// Códigos de erro do YouTube:
		// 2 - ID do vídeo inválido
		// 5 - Erro de HTML5 player
		// 100 - Vídeo não encontrado
		// 101/150/153 - Vídeo não permite embed (restrição do proprietário)
		setError(true)
		setIsLoading(false)
		
		// Destruir o player para evitar erros adicionais
		if (youtubePlayerRef.current) {
			try {
				youtubePlayerRef.current.destroy()
				youtubePlayerRef.current = null
			} catch (e) {
				// Ignorar erro ao destruir
			}
		}
	}

	// Quando o estado do player mudar
	const onPlayerStateChange = (event: any) => {
		const player = event.target
		const state = event.data

		// Estados do YouTube Player
		// -1: unstarted, 0: ended, 1: playing, 2: paused, 3: buffering, 5: video cued
		switch (state) {
			case window.YT.PlayerState.PLAYING:
				if (!hasStarted) {
					trackVideoStart(title, url, 'youtube')
					setHasStarted(true)
				}
				// Iniciar tracking de progresso
				startProgressTracking(player)
				break

			case window.YT.PlayerState.PAUSED:
				const currentTime = player.getCurrentTime()
				const duration = player.getDuration()
				trackVideoPause(title, currentTime, duration)
				break

			case window.YT.PlayerState.ENDED:
				const videoDuration = player.getDuration()
				trackVideoComplete(title, videoDuration)
				setProgressMilestones(new Set()) // Reset milestones
				setHasStarted(false)
				break
		}
	}

	// Tracking de progresso (25%, 50%, 75%)
	const startProgressTracking = (player: any) => {
		const interval = setInterval(() => {
			if (!player || typeof player.getPlayerState !== 'function') {
				clearInterval(interval)
				return
			}

			const state = player.getPlayerState()
			if (state !== window.YT.PlayerState.PLAYING) {
				clearInterval(interval)
				return
			}

			const currentTime = player.getCurrentTime()
			const duration = player.getDuration()
			const percentWatched = (currentTime / duration) * 100

			// Verificar milestones
			const milestones = [25, 50, 75]
			milestones.forEach((milestone) => {
				if (percentWatched >= milestone && !progressMilestones.has(milestone)) {
					trackVideoProgress(title, milestone, currentTime, duration)
					setProgressMilestones((prev) => new Set(prev).add(milestone))
				}
			})
		}, 1000) // Verificar a cada segundo
	}

	if (isYouTube && embedUrl) {
		return (
			<div className={`relative w-full ${className}`} style={{ paddingBottom: '56.25%' }}>
				{isLoading && (
					<div className="absolute inset-0 flex items-center justify-center bg-muted rounded-lg z-20">
						<div className="text-center">
							<div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
							<p className="text-muted-foreground">Carregando vídeo...</p>
						</div>
					</div>
				)}
				{error && (
					<div className="absolute inset-0 flex items-center justify-center bg-muted rounded-lg z-20">
						<div className="text-center p-6">
							<p className="text-destructive font-semibold mb-2">Erro ao carregar vídeo</p>
							<p className="text-muted-foreground text-sm mb-4">O vídeo pode não estar disponível para reprodução em apps</p>
							<a
								href={url}
								target="_blank"
								rel="noopener noreferrer"
								className="inline-block px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition"
							>
								Assistir no YouTube
							</a>
						</div>
					</div>
				)}
				<div
					ref={youtubeContainerRef}
					className="absolute top-0 left-0 w-full h-full rounded-lg"
				/>
			</div>
		)
	}

	// Player do Vimeo
	if (isVimeo && embedUrl) {
		return (
			<div className={`relative w-full ${className}`} style={{ paddingBottom: '56.25%' }}>
				<div
					ref={vimeoContainerRef}
					className="absolute top-0 left-0 w-full h-full rounded-lg"
				/>
				{isLoading && (
					<div className="absolute inset-0 flex items-center justify-center bg-muted rounded-lg z-20">
						<div className="text-center">
							<div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
							<p className="text-muted-foreground">Carregando vídeo...</p>
						</div>
					</div>
				)}
				{error && (
					<div className="absolute inset-0 flex items-center justify-center bg-muted rounded-lg z-20">
						<div className="text-center p-6">
							<p className="text-destructive font-semibold mb-2">Erro ao carregar vídeo</p>
							<p className="text-muted-foreground text-sm mb-4">O vídeo pode não estar disponível</p>
							<a
								href={url}
								target="_blank"
								rel="noopener noreferrer"
								className="inline-block px-4 py-2 bg-cyan-600 text-white rounded-lg hover:bg-cyan-700 transition"
							>
								Assistir no Vimeo
							</a>
						</div>
					</div>
				)}
			</div>
		)
	}

	// Vídeo normal (MP4, WebM, etc)
	return (
		<div className="relative">
			{isLoading && (
				<div className="absolute inset-0 flex items-center justify-center bg-muted rounded-lg z-20" style={{ minHeight: '400px' }}>
					<div className="text-center">
						<div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
						<p className="text-muted-foreground">Preparando vídeo...</p>
						<p className="text-xs text-muted-foreground mt-2">O player aparecerá em breve</p>
					</div>
				</div>
			)}
			
			{error && retryCount >= 3 && (
				<div className="absolute inset-0 flex items-center justify-center bg-muted rounded-lg z-20" style={{ minHeight: '400px' }}>
					<div className="text-center">
						<p className="text-destructive mb-4">Erro ao carregar o vídeo</p>
						<button
							onClick={() => {
								setRetryCount(0)
								setError(false)
								setIsLoading(true)
								videoRef.current?.load()
							}}
							className="px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition"
						>
							Tentar Novamente
						</button>
					</div>
				</div>
			)}
			
			{/* Botão de Play Customizado */}
			{showCustomPlay && !isLoading && !error && poster && (
				<div 
					className="absolute inset-0 flex items-center justify-center cursor-pointer z-10 bg-black/20 rounded-lg"
					onClick={handleCustomPlayClick}
				>
					<div 
						className="rounded-full p-6 transition-all hover:scale-110"
						style={{ 
							backgroundColor: `${primaryColor}E6`, // 90% opacity
						}}
						onMouseEnter={(e) => e.currentTarget.style.backgroundColor = primaryColor}
						onMouseLeave={(e) => e.currentTarget.style.backgroundColor = `${primaryColor}E6`}
					>
						<Play size={64} fill="white" className="text-white" />
					</div>
				</div>
			)}
			
			<video
				ref={videoRef}
				controls
				controlsList="nodownload"
				className={`w-full rounded-lg ${className} ${isLoading ? 'opacity-0' : 'opacity-100'} transition-opacity`}
				preload="auto"
				poster={poster}
				playsInline
				onError={handleError}
				onLoadedMetadata={handleLoadedMetadata}
				onLoadedData={handleLoadedData}
				onCanPlay={handleCanPlay}
				onPlay={handlePlay}
				onPause={() => {
					if (videoRef.current) {
						trackVideoPause(title, videoRef.current.currentTime, videoRef.current.duration)
					}
				}}
				onEnded={() => {
					if (videoRef.current) {
						trackVideoComplete(title, videoRef.current.duration)
					}
					setProgressMilestones(new Set())
					setHasStarted(false)
				}}
				onTimeUpdate={() => {
					if (videoRef.current) {
						const currentTime = videoRef.current.currentTime
						const duration = videoRef.current.duration
						const percentWatched = (currentTime / duration) * 100

						// Verificar milestones
						const milestones = [25, 50, 75]
						milestones.forEach((milestone) => {
							if (percentWatched >= milestone && !progressMilestones.has(milestone)) {
								trackVideoProgress(title, milestone, currentTime, duration)
								setProgressMilestones((prev) => new Set(prev).add(milestone))
							}
						})
					}
				}}
				onVolumeChange={() => {
					if (videoRef.current && !videoRef.current.muted && videoRef.current.volume > 0) {
						trackVideoUnmute(title, videoRef.current.currentTime)
					}
				}}
			>
				<source src={embedUrl || url} type="video/mp4" />
				Seu navegador não suporta o elemento de vídeo.
			</video>
		</div>
	)
}
