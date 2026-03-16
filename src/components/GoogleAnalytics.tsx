import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'

interface GoogleAnalyticsProps {
	measurementId?: string
}

// Declarar gtag no window
declare global {
	interface Window {
		gtag?: (...args: any[]) => void
		dataLayer?: any[]
	}
}

export default function GoogleAnalytics({ measurementId }: GoogleAnalyticsProps) {
	const location = useLocation()

	useEffect(() => {
		if (!measurementId) return

		// Carregar script do Google Analytics
		const script1 = document.createElement('script')
		script1.async = true
		script1.src = `https://www.googletagmanager.com/gtag/js?id=${measurementId}`
		document.head.appendChild(script1)

		// Inicializar gtag
		const script2 = document.createElement('script')
		script2.innerHTML = `
			window.dataLayer = window.dataLayer || [];
			function gtag(){dataLayer.push(arguments);}
			gtag('js', new Date());
			gtag('config', '${measurementId}', {
				page_path: window.location.pathname,
			});
		`
		document.head.appendChild(script2)

		return () => {
			// Cleanup scripts ao desmontar
			document.head.removeChild(script1)
			document.head.removeChild(script2)
		}
	}, [measurementId])

	// Track page views quando a rota mudar
	useEffect(() => {
		if (!measurementId || !window.gtag) return

		window.gtag('config', measurementId, {
			page_path: location.pathname + location.search,
		})
	}, [location, measurementId])

	return null
}

// Função helper para tracking de eventos
export const trackEvent = (eventName: string, parameters?: Record<string, any>) => {
	if (window.gtag) {
		window.gtag('event', eventName, parameters)
	}
}

// Funções específicas para tracking de cliques
export const trackCarouselClick = (carouselName: string, contentTitle: string, contentSlug: string) => {
	trackEvent('clique-trilho', {
		event_category: 'Engagement',
		event_label: `${carouselName}-${contentTitle}`,
		carousel_name: carouselName,
		content_title: contentTitle,
		content_slug: contentSlug,
	})
}

export const trackContentClick = (contentTitle: string, contentType: string, location: string) => {
	trackEvent('clique-conteudo', {
		event_category: 'Content',
		event_label: `${location}-${contentTitle}`,
		content_title: contentTitle,
		content_type: contentType,
		click_location: location,
	})
}

export const trackHeroClick = (heroTitle: string, heroLink: string) => {
	trackEvent('clique-hero', {
		event_category: 'Hero',
		event_label: heroTitle,
		hero_title: heroTitle,
		hero_link: heroLink,
	})
}

export const trackBannerClick = (bannerTitle: string, bannerLink: string) => {
	trackEvent('clique-banner', {
		event_category: 'Banner',
		event_label: bannerTitle,
		banner_title: bannerTitle,
		banner_link: bannerLink,
	})
}

// Funções específicas para tracking de vídeos
export const trackVideoStart = (videoTitle: string, videoUrl: string, videoType: 'youtube' | 'vimeo' | 'local') => {
	trackEvent('video_start', {
		event_category: 'Video',
		event_label: videoTitle,
		video_title: videoTitle,
		video_url: videoUrl,
		video_type: videoType,
	})
}

export const trackVideoPause = (videoTitle: string, currentTime: number, duration: number) => {
	const percentWatched = duration > 0 ? Math.round((currentTime / duration) * 100) : 0
	trackEvent('video_pause', {
		event_category: 'Video',
		event_label: videoTitle,
		video_title: videoTitle,
		current_time: Math.round(currentTime),
		duration: Math.round(duration),
		percent_watched: percentWatched,
	})
}

export const trackVideoProgress = (videoTitle: string, milestone: number, currentTime: number, duration: number) => {
	trackEvent('video_progress', {
		event_category: 'Video',
		event_label: `${videoTitle} - ${milestone}%`,
		video_title: videoTitle,
		milestone: milestone,
		current_time: Math.round(currentTime),
		duration: Math.round(duration),
	})
}

export const trackVideoComplete = (videoTitle: string, duration: number) => {
	trackEvent('video_complete', {
		event_category: 'Video',
		event_label: videoTitle,
		video_title: videoTitle,
		duration: Math.round(duration),
	})
}

export const trackVideoUnmute = (videoTitle: string, currentTime: number) => {
	trackEvent('video_unmute', {
		event_category: 'Video',
		event_label: videoTitle,
		video_title: videoTitle,
		current_time: Math.round(currentTime),
	})
}

// Funções específicas para tracking de arquivos
export const trackFileDownload = (fileName: string, fileType: string, fileSize?: number) => {
	trackEvent('file_download', {
		event_category: 'File',
		event_label: fileName,
		file_name: fileName,
		file_type: fileType,
		file_size: fileSize,
	})
}

export const trackFileOpen = (fileName: string, fileType: string) => {
	trackEvent('file_open', {
		event_category: 'File',
		event_label: fileName,
		file_name: fileName,
		file_type: fileType,
	})
}

export const trackFileCopyURL = (fileName: string, urlType: 'direct' | 'slug') => {
	trackEvent('file_copy_url', {
		event_category: 'File',
		event_label: fileName,
		file_name: fileName,
		url_type: urlType,
	})
}
