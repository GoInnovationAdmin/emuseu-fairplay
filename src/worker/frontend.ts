// Worker para servir o frontend SPA do R2 com fallback para index.html
interface Env {
	MEDIA_BUCKET: R2Bucket
	DB: D1Database
}

// Domínios permitidos para hotlink protection
const ALLOWED_DOMAINS = [
	'play.emuseudoesporte.com.br',
	'play.goinnovation.ai',
	'localhost',
]

// Função para validar referer (proteção contra hotlinking)
function isRefererAllowed(referer: string | null): boolean {
	if (!referer) {
		// Permitir acesso direto (sem referer) para navegação normal
		return true
	}
	
	try {
		const refererUrl = new URL(referer)
		return ALLOWED_DOMAINS.some(domain => refererUrl.hostname.includes(domain))
	} catch {
		return false
	}
}

// Função para buscar configurações do site
async function getSiteSettings(env: Env): Promise<any> {
	try {
		const { results } = await env.DB.prepare('SELECT * FROM site_settings WHERE id = 1').all()
		return results && results[0] ? results[0] : {}
	} catch (error) {
		console.error('Error fetching site settings:', error)
		return {}
	}
}

// Função para injetar meta tags dinâmicas no HTML
function injectMetaTags(html: string, settings: any): string {
	const siteName = settings.site_name || 'GoPlay'
	const siteDescription = settings.site_description || 'Associação Latino Americana de OTT e Streaming'
	const ogImage = settings.og_image_url || ''
	const keywords = settings.site_keywords || ''
	const twitterHandle = settings.twitter_handle || ''

	// Substituir meta description
	html = html.replace(
		/<meta name="description" content="[^"]*" \/>/,
		`<meta name="description" content="${siteDescription}" />`
	)

	// Substituir Open Graph tags
	html = html.replace(
		/<meta property="og:title" content="[^"]*" \/>/,
		`<meta property="og:title" content="${siteName}" />`
	)
	html = html.replace(
		/<meta property="og:description" content="[^"]*" \/>/,
		`<meta property="og:description" content="${siteDescription}" />`
	)
	html = html.replace(
		/<meta property="og:site_name" content="[^"]*" \/>/,
		`<meta property="og:site_name" content="${siteName}" />`
	)

	// Adicionar ou atualizar og:image se configurado
	if (ogImage) {
		if (html.includes('property="og:image"')) {
			html = html.replace(
				/<meta property="og:image" content="[^"]*" \/>/,
				`<meta property="og:image" content="${ogImage}" />`
			)
		} else {
			// Adicionar após og:site_name
			html = html.replace(
				/(<meta property="og:site_name"[^>]*>)/,
				`$1\n\t\t<meta property="og:image" content="${ogImage}" />`
			)
		}
	}

	// Substituir Twitter Card tags
	html = html.replace(
		/<meta name="twitter:title" content="[^"]*" \/>/,
		`<meta name="twitter:title" content="${siteName}" />`
	)
	html = html.replace(
		/<meta name="twitter:description" content="[^"]*" \/>/,
		`<meta name="twitter:description" content="${siteDescription}" />`
	)

	// Adicionar ou atualizar twitter:image se configurado
	if (ogImage) {
		if (html.includes('name="twitter:image"')) {
			html = html.replace(
				/<meta name="twitter:image" content="[^"]*" \/>/,
				`<meta name="twitter:image" content="${ogImage}" />`
			)
		} else {
			// Adicionar após twitter:description
			html = html.replace(
				/(<meta name="twitter:description"[^>]*>)/,
				`$1\n\t\t<meta name="twitter:image" content="${ogImage}" />`
			)
		}
	}

	// Adicionar twitter:site se configurado
	if (twitterHandle && !html.includes('name="twitter:site"')) {
		html = html.replace(
			/(<meta name="twitter:card"[^>]*>)/,
			`$1\n\t\t<meta name="twitter:site" content="${twitterHandle}" />`
		)
	}

	// Adicionar keywords se configurado
	if (keywords && !html.includes('name="keywords"')) {
		html = html.replace(
			/(<meta name="description"[^>]*>)/,
			`$1\n\t\t<meta name="keywords" content="${keywords}" />`
		)
	}

	// Substituir título da página
	html = html.replace(
		/<title[^>]*>.*?<\/title>/,
		`<title id="page-title" class="notranslate">${siteName}</title>`
	)

	return html
}

export default {
	async fetch(request: Request, env: Env): Promise<Response> {
		const url = new URL(request.url)
		let path = url.pathname
		const referer = request.headers.get('Referer')

		// Remove leading slash
		if (path.startsWith('/')) {
			path = path.substring(1)
		}

		// Se for vazio, usar index.html
		if (path === '') {
			path = 'index.html'
		}
		
		// Proteção contra hotlinking para arquivos de mídia
		const isMedia = /\.(jpg|jpeg|png|gif|webp|avif|svg|mp4|webm|mov)$/i.test(path)
		if (isMedia && !isRefererAllowed(referer)) {
			console.log('🚫 Hotlinking blocked:', {
				path,
				referer,
				ip: request.headers.get('CF-Connecting-IP')
			})
			return new Response('Forbidden: Hotlinking not allowed', { 
				status: 403,
				headers: {
					'Content-Type': 'text/plain',
				},
			})
		}

		// Tentar buscar o arquivo no R2
		const object = await env.MEDIA_BUCKET.get(path)

		if (object) {
			// Tratamento especial para index.html: injetar meta tags dinâmicas
			if (path === 'index.html') {
				const settings = await getSiteSettings(env)
				let html = await object.text()
				html = injectMetaTags(html, settings)
				
				const headers = new Headers()
				headers.set('content-type', 'text/html; charset=utf-8')
				headers.set('cache-control', 'public, max-age=3600')
				headers.set('access-control-allow-origin', '*')
				headers.set('access-control-allow-methods', 'GET, HEAD, OPTIONS')

				return new Response(html, {
					headers,
				})
			}
			
			// Arquivo encontrado, retornar com headers apropriados
			const headers = new Headers()
			object.writeHttpMetadata(headers)
			headers.set('etag', object.httpEtag)
			
			// Detectar tipo de arquivo para cache apropriado
			const isImage = /\.(jpg|jpeg|png|gif|webp|avif|svg|ico|bmp|tiff)$/i.test(path)
			const isVideo = /\.(mp4|webm|mov|avi|mkv)$/i.test(path)
			const isAsset = path.startsWith('assets/')
			
			// Cache agressivo para assets imutáveis (JS/CSS com hash)
			if (isAsset) {
				headers.set('cache-control', 'public, max-age=31536000, immutable')
			}
			// Cache longo para imagens e vídeos (1 ano)
			else if (isImage || isVideo) {
				headers.set('cache-control', 'public, max-age=31536000')
			}
			// Cache moderado para outros arquivos (1 hora)
			else {
				headers.set('cache-control', 'public, max-age=3600')
			}

			// CORS headers
			headers.set('access-control-allow-origin', '*')
			headers.set('access-control-allow-methods', 'GET, HEAD, OPTIONS')

			return new Response(object.body, {
				headers,
			})
		}

		// Se não encontrou e não é um arquivo de asset, retornar index.html (SPA fallback)
		// Isso permite que o React Router funcione
		if (!path.startsWith('assets/') && !path.includes('.')) {
			const indexObject = await env.MEDIA_BUCKET.get('index.html')
			
			if (indexObject) {
				// Buscar configurações do site
				const settings = await getSiteSettings(env)
				
				// Ler o HTML
				let html = await indexObject.text()
				
				// Injetar meta tags dinâmicas
				html = injectMetaTags(html, settings)
				
				const headers = new Headers()
				headers.set('content-type', 'text/html; charset=utf-8')
				headers.set('cache-control', 'public, max-age=3600')
				headers.set('access-control-allow-origin', '*')

				return new Response(html, {
					headers,
				})
			}
		}

		// Arquivo não encontrado
		return new Response('Not Found', { 
			status: 404,
			headers: {
				'content-type': 'text/plain',
			},
		})
	},
}
