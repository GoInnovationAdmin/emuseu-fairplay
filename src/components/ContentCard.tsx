import { Link } from 'react-router-dom'
import { Play, Lock } from 'lucide-react'
import { useRef, useState } from 'react'
import SmartLink from './SmartLink'
import { ProtectedText } from '../lib/protectText'
import { trackCarouselClick } from './GoogleAnalytics'
import { useAuth } from '../contexts/AuthContext'
import { isVimeoUrl, getVimeoVideoId } from '../lib/youtube'
import type { Content } from '../types'

interface ContentCardProps {
	content: Content
	thumbFormat?: '16:9' | '9:16' | 'mini-16:9'
	carouselName?: string
}

export default function ContentCard({ content, thumbFormat, carouselName }: ContentCardProps) {
	const { isAuthenticated } = useAuth()
	const videoRef = useRef<HTMLVideoElement>(null)
	const [isHovering, setIsHovering] = useState(false)
	
	// Handler para tracking de cliques
	const handleClick = () => {
		if (carouselName) {
			trackCarouselClick(carouselName, content.title, content.slug)
		}
	}
	
	// Detectar se é URL externa
	const isExternalURL = content.slug.startsWith('http://') || content.slug.startsWith('https://')
	
	// Detectar se é vídeo local (não YouTube, não Vimeo)
	const isLocalVideo = content.video_url && 
		!content.video_url.includes('youtube.com') && 
		!content.video_url.includes('youtu.be') &&
		!content.video_url.includes('vimeo.com')
	
	// Detectar se é vídeo do Vimeo
	const isVimeo = content.video_url && isVimeoUrl(content.video_url)
	const vimeoVideoId = isVimeo ? getVimeoVideoId(content.video_url!) : null
	
	// Handlers para hover
	const handleMouseEnter = () => {
		setIsHovering(true)
		if (videoRef.current && isLocalVideo) {
			videoRef.current.play().catch(() => {
				// Ignorar erro se o vídeo não puder ser reproduzido
			})
		}
	}
	
	const handleMouseLeave = () => {
		setIsHovering(false)
		if (videoRef.current && isLocalVideo) {
			videoRef.current.pause()
			videoRef.current.currentTime = 0
		}
	}
	
	// Se thumbFormat foi passado, usar ele. Caso contrário, usar lógica antiga
	let aspectRatio: string
	let showText: boolean = true
	
	if (thumbFormat) {
		if (thumbFormat === 'mini-16:9') {
			aspectRatio = 'aspect-[16/9]'
			showText = false // Mini não mostra texto
		} else {
			aspectRatio = thumbFormat === '16:9' ? 'aspect-[16/9]' : 'aspect-[2/3]'
		}
	} else {
		// Fallback: Usar 16:9 para podcasts, streaming academy, streaming ladies e webinars
		const contentTypeLabel = ((content as any).content_type_label || (content as any).content_type_name || '').toLowerCase()
		const isWideFormat = contentTypeLabel.includes('podcast') || 
		                     contentTypeLabel.includes('streaming academy') ||
		                     contentTypeLabel.includes('streaming ladies') ||
		                     contentTypeLabel.includes('webinar')
		aspectRatio = isWideFormat ? 'aspect-[16/9]' : 'aspect-[2/3]'
	}
	
	// Fallback para thumbnails do YouTube que não existem em maxresdefault
	const handleImageError = (e: React.SyntheticEvent<HTMLImageElement>) => {
		const img = e.currentTarget
		const src = img.src
		
		// Se for maxresdefault, tentar hqdefault
		if (src.includes('maxresdefault.jpg')) {
			img.src = src.replace('maxresdefault.jpg', 'hqdefault.jpg')
		}
		// Se hqdefault falhar, tentar mqdefault
		else if (src.includes('hqdefault.jpg')) {
			img.src = src.replace('hqdefault.jpg', 'mqdefault.jpg')
		}
		// Se tudo falhar, esconder a imagem
		else {
			img.style.display = 'none'
		}
	}
	
	// Conteúdo do card
	const cardContent = (
		<>
			<div className={`${aspectRatio} relative bg-muted overflow-hidden`}>
				{/* Thumbnail */}
				{content.thumbnail_url ? (
					<img 
						src={content.thumbnail_url} 
						alt={content.title}
						loading="lazy"
						decoding="async"
						className={`w-full h-full ${thumbFormat === 'mini-16:9' ? 'object-contain bg-black' : 'object-cover'} ${(isLocalVideo || isVimeo) && isHovering ? 'opacity-0' : 'opacity-100'} transition-all duration-300`}
						style={{ filter: 'blur(10px)' }}
						onLoad={(e) => {
							e.currentTarget.style.filter = 'blur(0)'
						}}
						onError={handleImageError}
					/>
				) : (
					<div className="w-full h-full bg-muted flex items-center justify-center">
						<Play size={48} className="text-muted-foreground" />
					</div>
				)}
				
				{/* Vídeo preview (para vídeos locais) */}
				{isLocalVideo && (
					<video
						ref={videoRef}
						src={content.video_url}
						muted
						loop
						playsInline
						preload="metadata"
						className={`absolute inset-0 w-full h-full object-cover ${isHovering ? 'opacity-100' : 'opacity-0'} transition-opacity duration-300`}
					/>
				)}
				
				{/* Vimeo preview (iframe com autoplay muted) */}
				{isVimeo && vimeoVideoId && isHovering && (
					<iframe
						src={`https://player.vimeo.com/video/${vimeoVideoId}?autoplay=1&muted=1&loop=1&background=1&title=0&byline=0&portrait=0`}
						className="absolute inset-0 w-full h-full object-cover"
						frameBorder="0"
						allow="autoplay; fullscreen"
						title={content.title}
					/>
				)}
				
				{/* Máscara de conteúdo restrito */}
				{(content.require_auth === true || content.require_auth === 1) && !isAuthenticated && (
					<>
						{/* Imagem duplicada com blur para o efeito */}
						{content.thumbnail_url && (
							<img 
								src={content.thumbnail_url} 
								alt=""
								className="absolute inset-0 w-full h-full object-cover blur-md brightness-50 z-10"
							/>
						)}
						<div className="absolute inset-0 bg-black/40 flex flex-col items-center justify-center gap-2 z-20">
							<Lock size={32} className="text-white" />
							<span className="text-white text-sm font-semibold">Entre para ver</span>
						</div>
					</>
				)}
				
				<div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity">
				</div>
			</div>

			{showText && (
				<div className="p-3">
					<h3 className="font-semibold text-sm line-clamp-1">
						<ProtectedText text={content.title} />
					</h3>
					{content.description && (
						<p className="text-xs text-muted-foreground line-clamp-2 mt-1">
							<ProtectedText text={content.description} />
						</p>
					)}
				</div>
			)}
		</>
	)
	
	// Se for URL externa, verificar autenticação primeiro
	if (isExternalURL) {
		// Se requer autenticação e usuário não está logado, redirecionar para login
		if ((content.require_auth === true || content.require_auth === 1) && !isAuthenticated) {
			return (
				<Link 
					to="/login"
					className="group relative block rounded-lg overflow-hidden bg-card transition-transform hover:scale-105"
					onMouseEnter={handleMouseEnter}
					onMouseLeave={handleMouseLeave}
					onClick={handleClick}
				>
					{cardContent}
				</Link>
			)
		}
		
		return (
			<SmartLink
				href={content.slug}
				className="group relative block rounded-lg overflow-hidden bg-card transition-transform hover:scale-105"
				onClick={handleClick}
			>
				<div onMouseEnter={handleMouseEnter} onMouseLeave={handleMouseLeave}>
					{cardContent}
				</div>
			</SmartLink>
		)
	}
	
	// Se requer autenticação e usuário não está logado, redirecionar para login
	const linkTo = (content.require_auth === true || content.require_auth === 1) && !isAuthenticated 
		? '/login' 
		: `/watch/${content.slug}`
	
	return (
		<Link 
			to={linkTo}
			className="group relative block rounded-lg overflow-hidden bg-card transition-transform hover:scale-105"
			onMouseEnter={handleMouseEnter}
			onMouseLeave={handleMouseLeave}
			onClick={handleClick}
		>
			{cardContent}
		</Link>
	)
}
