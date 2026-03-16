// ==================== VIMEO ====================

/**
 * Verifica se uma URL é do Vimeo
 */
export function isVimeoUrl(url: string): boolean {
	if (!url) return false
	
	try {
		const urlObj = new URL(url)
		return urlObj.hostname.includes('vimeo.com') || urlObj.hostname.includes('player.vimeo.com')
	} catch {
		return false
	}
}

/**
 * Extrai o ID do vídeo de uma URL do Vimeo
 * Suporta formatos:
 * - https://vimeo.com/VIDEO_ID
 * - https://player.vimeo.com/video/VIDEO_ID
 * - https://vimeo.com/channels/CHANNEL/VIDEO_ID
 * - https://vimeo.com/groups/GROUP/videos/VIDEO_ID
 */
export function getVimeoVideoId(url: string): string | null {
	if (!url) return null

	try {
		const urlObj = new URL(url)
		
		// player.vimeo.com/video/VIDEO_ID
		if (urlObj.hostname === 'player.vimeo.com') {
			const match = urlObj.pathname.match(/\/video\/(\d+)/)
			return match ? match[1] : null
		}
		
		// vimeo.com/VIDEO_ID ou vimeo.com/channels/X/VIDEO_ID ou vimeo.com/groups/X/videos/VIDEO_ID
		if (urlObj.hostname.includes('vimeo.com')) {
			// Pegar o último segmento numérico do pathname
			const match = urlObj.pathname.match(/\/(\d+)(?:\/|$)/)
			return match ? match[1] : null
		}
		
		return null
	} catch {
		return null
	}
}

/**
 * Converte uma URL do Vimeo em URL de embed
 */
export function getVimeoEmbedUrl(url: string): string | null {
	const videoId = getVimeoVideoId(url)
	if (!videoId) return null
	
	return `https://player.vimeo.com/video/${videoId}`
}

/**
 * Busca informações do vídeo do Vimeo usando oEmbed API
 */
export async function getVimeoVideoInfo(url: string): Promise<{
	title: string
	thumbnail: string
	author: string
	duration?: number
} | null> {
	if (!isVimeoUrl(url)) return null
	
	try {
		const oembedUrl = `https://vimeo.com/api/oembed.json?url=${encodeURIComponent(url)}`
		const response = await fetch(oembedUrl)
		
		if (!response.ok) return null
		
		const data = await response.json()
		
		return {
			title: data.title || '',
			thumbnail: data.thumbnail_url || '',
			author: data.author_name || '',
			duration: data.duration || undefined,
		}
	} catch (error) {
		console.error('Error fetching Vimeo info:', error)
		return null
	}
}

// ==================== YOUTUBE ====================

/**
 * Extrai o ID do vídeo de uma URL do YouTube
 * Suporta formatos:
 * - https://www.youtube.com/watch?v=VIDEO_ID
 * - https://youtu.be/VIDEO_ID
 * - https://www.youtube.com/embed/VIDEO_ID
 * - https://www.youtube.com/shorts/VIDEO_ID
 */
export function getYouTubeVideoId(url: string): string | null {
	if (!url) return null

	try {
		const urlObj = new URL(url)
		
		// youtube.com/watch?v=VIDEO_ID
		if (urlObj.hostname.includes('youtube.com') && urlObj.searchParams.has('v')) {
			return urlObj.searchParams.get('v')
		}
		
		// youtu.be/VIDEO_ID
		if (urlObj.hostname === 'youtu.be') {
			return urlObj.pathname.slice(1)
		}
		
		// youtube.com/embed/VIDEO_ID
		if (urlObj.hostname.includes('youtube.com') && urlObj.pathname.startsWith('/embed/')) {
			return urlObj.pathname.split('/')[2]
		}
		
		// youtube.com/shorts/VIDEO_ID
		if (urlObj.hostname.includes('youtube.com') && urlObj.pathname.startsWith('/shorts/')) {
			return urlObj.pathname.split('/')[2]
		}
		
		return null
	} catch {
		return null
	}
}

/**
 * Converte uma URL do YouTube em URL de embed
 */
export function getYouTubeEmbedUrl(url: string): string | null {
	const videoId = getYouTubeVideoId(url)
	if (!videoId) return null
	
	return `https://www.youtube.com/embed/${videoId}`
}

/**
 * Verifica se uma URL é do YouTube
 */
export function isYouTubeUrl(url: string): boolean {
	if (!url) return false
	
	try {
		const urlObj = new URL(url)
		return urlObj.hostname.includes('youtube.com') || urlObj.hostname === 'youtu.be'
	} catch {
		return false
	}
}

/**
 * Tenta obter a melhor thumbnail disponível para um vídeo do YouTube
 * Tenta em ordem: maxresdefault > sddefault > hqdefault > mqdefault > default
 */
async function getBestThumbnail(videoId: string): Promise<string> {
	const qualities = [
		'maxresdefault',  // 1280x720
		'sddefault',      // 640x480
		'hqdefault',      // 480x360
		'mqdefault',      // 320x180
		'default',        // 120x90
	]
	
	for (const quality of qualities) {
		const url = `https://img.youtube.com/vi/${videoId}/${quality}.jpg`
		try {
			const response = await fetch(url, { method: 'HEAD' })
			// YouTube retorna 200 mesmo para placeholder, mas o tamanho é diferente
			// maxresdefault placeholder tem ~1KB, real tem >10KB
			const contentLength = response.headers.get('content-length')
			if (response.ok && contentLength && parseInt(contentLength) > 5000) {
				return url
			}
		} catch {
			continue
		}
	}
	
	// Fallback para hqdefault que sempre existe
	return `https://img.youtube.com/vi/${videoId}/hqdefault.jpg`
}

/**
 * Busca informações do vídeo do YouTube usando oEmbed API
 */
export async function getYouTubeVideoInfo(url: string): Promise<{
	title: string
	thumbnail: string
	author: string
} | null> {
	if (!isYouTubeUrl(url)) return null
	
	try {
		const oembedUrl = `https://www.youtube.com/oembed?url=${encodeURIComponent(url)}&format=json`
		const response = await fetch(oembedUrl)
		
		if (!response.ok) return null
		
		const data = await response.json()
		
		// Buscar melhor thumbnail disponível
		const videoId = getYouTubeVideoId(url)
		let thumbnail = data.thumbnail_url
		
		if (videoId) {
			thumbnail = await getBestThumbnail(videoId)
		}
		
		return {
			title: data.title || '',
			thumbnail: thumbnail || data.thumbnail_url || '',
			author: data.author_name || '',
		}
	} catch (error) {
		console.error('Error fetching YouTube info:', error)
		return null
	}
}

// ==================== FUNÇÕES GENÉRICAS ====================

export type VideoProvider = 'youtube' | 'vimeo' | 'direct' | 'unknown'

/**
 * Detecta o provedor de vídeo a partir da URL
 */
export function detectVideoProvider(url: string): VideoProvider {
	if (!url) return 'unknown'
	
	if (isYouTubeUrl(url)) return 'youtube'
	if (isVimeoUrl(url)) return 'vimeo'
	
	// Verificar se é um vídeo direto (mp4, webm, etc)
	try {
		const urlObj = new URL(url)
		const path = urlObj.pathname.toLowerCase()
		if (path.endsWith('.mp4') || path.endsWith('.webm') || path.endsWith('.mov') || path.endsWith('.m3u8')) {
			return 'direct'
		}
	} catch {
		// URL inválida
	}
	
	return 'unknown'
}

/**
 * Verifica se a URL é de um vídeo externo (YouTube ou Vimeo)
 */
export function isExternalVideoUrl(url: string): boolean {
	return isYouTubeUrl(url) || isVimeoUrl(url)
}

/**
 * Busca informações do vídeo automaticamente (YouTube ou Vimeo)
 */
export async function getVideoInfo(url: string): Promise<{
	title: string
	thumbnail: string
	author: string
	duration?: number
	provider: VideoProvider
} | null> {
	const provider = detectVideoProvider(url)
	
	if (provider === 'youtube') {
		const info = await getYouTubeVideoInfo(url)
		if (info) {
			return { ...info, provider: 'youtube' }
		}
	}
	
	if (provider === 'vimeo') {
		const info = await getVimeoVideoInfo(url)
		if (info) {
			return { ...info, provider: 'vimeo' }
		}
	}
	
	return null
}

/**
 * Obtém a URL de embed para qualquer provedor
 */
export function getVideoEmbedUrl(url: string): string | null {
	const provider = detectVideoProvider(url)
	
	if (provider === 'youtube') return getYouTubeEmbedUrl(url)
	if (provider === 'vimeo') return getVimeoEmbedUrl(url)
	
	return null
}
