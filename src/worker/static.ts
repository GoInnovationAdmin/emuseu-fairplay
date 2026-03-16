// Worker para servir arquivos estáticos do R2 com fallback para SPA
interface Env {
	MEDIA_BUCKET: R2Bucket
}

export async function handleStaticFiles(request: Request, env: Env): Promise<Response> {
	const url = new URL(request.url)
	let path = url.pathname

	// Remove leading slash
	if (path.startsWith('/')) {
		path = path.substring(1)
	}

	// Se for vazio, usar index.html
	if (path === '') {
		path = 'index.html'
	}

	// Tentar buscar o arquivo no R2
	const object = await env.MEDIA_BUCKET.get(path)

	if (object) {
		// Arquivo encontrado, retornar
		const headers = new Headers()
		object.writeHttpMetadata(headers)
		headers.set('etag', object.httpEtag)
		headers.set('cache-control', 'public, max-age=3600')

		return new Response(object.body, {
			headers,
		})
	}

	// Se não encontrou e não é um arquivo de asset, retornar index.html (SPA fallback)
	if (!path.startsWith('assets/') && !path.includes('.')) {
		const indexObject = await env.MEDIA_BUCKET.get('index.html')
		
		if (indexObject) {
			const headers = new Headers()
			headers.set('content-type', 'text/html')
			headers.set('cache-control', 'public, max-age=3600')

			return new Response(indexObject.body, {
				headers,
			})
		}
	}

	// Arquivo não encontrado
	return new Response('Not Found', { status: 404 })
}
