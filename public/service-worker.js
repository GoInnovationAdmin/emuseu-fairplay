const CACHE_VERSION = 'emuseu-v2'
const STATIC_CACHE = `${CACHE_VERSION}-static`
const DYNAMIC_CACHE = `${CACHE_VERSION}-dynamic`
const API_CACHE = `${CACHE_VERSION}-api`

// URLs da API para cache prioritário
const API_BASE = 'api.play.emuseudoesporte.com.br'
const PRIORITY_API_ENDPOINTS = [
	'/api/content/all-types',
	'/api/settings',
	'/api/menu'
]

// Tempo máximo de cache
const CACHE_DURATION = {
	static: 30 * 24 * 60 * 60 * 1000, // 30 dias para assets estáticos
	api: 5 * 60 * 1000, // 5 minutos para dados da API
	priorityApi: 60 * 1000, // 1 minuto para API prioritária (mas serve stale)
	images: 7 * 24 * 60 * 60 * 1000, // 7 dias para imagens
}

// Instalar Service Worker
self.addEventListener('install', (event) => {
	console.log('[SW] Installing v2...')
	self.skipWaiting()
})

// Ativar Service Worker
self.addEventListener('activate', (event) => {
	console.log('[SW] Activating v2...')
	event.waitUntil(
		caches.keys().then((cacheNames) => {
			return Promise.all(
				cacheNames.map((cacheName) => {
					// Limpar caches de versões antigas
					if (cacheName.startsWith('emuseu-') && !cacheName.startsWith(CACHE_VERSION)) {
						console.log('[SW] Deleting old cache:', cacheName)
						return caches.delete(cacheName)
					}
				})
			)
		}).then(() => self.clients.claim())
	)
})

// Verificar se o cache está expirado
function isCacheExpired(response, maxAge) {
	if (!response) return true
	const cachedTime = response.headers.get('sw-cached-time')
	if (!cachedTime) return true
	return (Date.now() - parseInt(cachedTime)) > maxAge
}

// Adicionar timestamp ao response
function addTimestamp(response) {
	const headers = new Headers(response.headers)
	headers.set('sw-cached-time', Date.now().toString())
	return new Response(response.body, {
		status: response.status,
		statusText: response.statusText,
		headers
	})
}

// Cache-First: Serve do cache, só vai na rede se não tiver
async function cacheFirst(request, cacheName, maxAge) {
	const cache = await caches.open(cacheName)
	const cached = await cache.match(request)
	
	if (cached && !isCacheExpired(cached, maxAge)) {
		return cached
	}
	
	try {
		const response = await fetch(request)
		if (response.ok) {
			cache.put(request, addTimestamp(response.clone()))
		}
		return response
	} catch (e) {
		return cached || new Response('Offline', { status: 503 })
	}
}

// Stale-While-Revalidate: Serve cache imediatamente, atualiza em background
async function staleWhileRevalidate(request, cacheName, maxAge) {
	const cache = await caches.open(cacheName)
	const cached = await cache.match(request)
	
	// Sempre buscar nova versão em background
	const fetchPromise = fetch(request).then(response => {
		if (response.ok) {
			cache.put(request, addTimestamp(response.clone()))
		}
		return response
	}).catch(() => null)
	
	// Se tem cache (mesmo expirado), retorna imediatamente
	if (cached) {
		// Atualiza em background
		fetchPromise
		return cached
	}
	
	// Sem cache, espera a rede
	const response = await fetchPromise
	return response || new Response('Offline', { status: 503 })
}

// Network-First: Tenta rede, fallback para cache
async function networkFirst(request, cacheName) {
	try {
		const response = await fetch(request)
		if (response.ok) {
			const cache = await caches.open(cacheName)
			cache.put(request, addTimestamp(response.clone()))
		}
		return response
	} catch (e) {
		const cached = await caches.match(request)
		return cached || new Response('Offline', { status: 503 })
	}
}

// Interceptar requisições
self.addEventListener('fetch', (event) => {
	const { request } = event
	const url = new URL(request.url)
	
	// Ignorar não-GET
	if (request.method !== 'GET') return
	
	// Ignorar admin (sempre dados frescos)
	if (url.pathname.includes('/admin')) return
	
	// API prioritária (all-types, settings) - Stale-While-Revalidate agressivo
	if (url.hostname === API_BASE && PRIORITY_API_ENDPOINTS.some(ep => url.pathname.includes(ep))) {
		event.respondWith(staleWhileRevalidate(request, API_CACHE, CACHE_DURATION.priorityApi))
		return
	}
	
	// Outras APIs - Stale-While-Revalidate normal
	if (url.hostname === API_BASE || url.pathname.startsWith('/api/')) {
		event.respondWith(staleWhileRevalidate(request, DYNAMIC_CACHE, CACHE_DURATION.api))
		return
	}
	
	// Assets estáticos (JS, CSS, fonts) - Cache-First (muito longo)
	if (url.pathname.match(/\.(js|css|woff2?|ttf|eot|mjs)$/)) {
		event.respondWith(cacheFirst(request, STATIC_CACHE, CACHE_DURATION.static))
		return
	}
	
	// Imagens - Cache-First
	if (request.destination === 'image' || url.pathname.match(/\.(jpg|jpeg|png|gif|webp|svg|avif)$/)) {
		event.respondWith(cacheFirst(request, STATIC_CACHE, CACHE_DURATION.images))
		return
	}
	
	// HTML - Network-First (sempre buscar versão nova)
	if (request.destination === 'document' || url.pathname === '/' || url.pathname.endsWith('.html')) {
		event.respondWith(networkFirst(request, DYNAMIC_CACHE))
		return
	}
})

// Mensagens do app
self.addEventListener('message', (event) => {
	if (event.data?.type === 'CLEAR_CACHE') {
		event.waitUntil(
			caches.keys().then(names => 
				Promise.all(names.filter(n => n.startsWith('emuseu-')).map(n => caches.delete(n)))
			).then(() => {
				self.clients.matchAll().then(clients => 
					clients.forEach(c => c.postMessage({ type: 'CACHE_CLEARED' }))
				)
			})
		)
	}
	if (event.data?.type === 'SKIP_WAITING') {
		self.skipWaiting()
	}
})
