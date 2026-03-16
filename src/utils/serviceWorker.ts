// Registrar Service Worker
export function registerServiceWorker() {
	if ('serviceWorker' in navigator) {
		window.addEventListener('load', () => {
			navigator.serviceWorker
				.register('/service-worker.js')
				.then((registration) => {
					console.log('[App] Service Worker registered:', registration.scope)
					
					// Verificar atualizações a cada 1 hora
					setInterval(() => {
						registration.update()
					}, 60 * 60 * 1000)
					
					// Detectar quando há uma nova versão disponível
					registration.addEventListener('updatefound', () => {
						const newWorker = registration.installing
						if (newWorker) {
							newWorker.addEventListener('statechange', () => {
								if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
									// Nova versão disponível
									console.log('[App] Nova versão disponível!')
									// Você pode mostrar uma notificação para o usuário atualizar
									showUpdateNotification()
								}
							})
						}
					})
				})
				.catch((error) => {
					console.error('[App] Service Worker registration failed:', error)
				})
			
			// Escutar mensagens do Service Worker
			navigator.serviceWorker.addEventListener('message', (event) => {
				if (event.data && event.data.type === 'CACHE_CLEARED') {
					console.log('[App] Cache foi limpo!')
					// Recarregar a página para buscar dados frescos
					window.location.reload()
				}
			})
		})
	}
}

// Limpar cache manualmente (útil após atualizar conteúdo no CMS)
export function clearServiceWorkerCache() {
	if ('serviceWorker' in navigator && navigator.serviceWorker.controller) {
		navigator.serviceWorker.controller.postMessage({
			type: 'CLEAR_CACHE'
		})
	}
}

// Forçar atualização do Service Worker
export function updateServiceWorker() {
	if ('serviceWorker' in navigator) {
		navigator.serviceWorker.getRegistrations().then((registrations) => {
			registrations.forEach((registration) => {
				registration.update()
			})
		})
	}
}

// Mostrar notificação de atualização (você pode customizar)
function showUpdateNotification() {
	// Criar um toast ou modal simples
	const notification = document.createElement('div')
	notification.innerHTML = `
		<div style="
			position: fixed;
			bottom: 20px;
			right: 20px;
			background: #1a1a1a;
			color: white;
			padding: 16px 24px;
			border-radius: 8px;
			box-shadow: 0 4px 12px rgba(0,0,0,0.3);
			z-index: 9999;
			display: flex;
			gap: 12px;
			align-items: center;
		">
			<span>Nova versão disponível!</span>
			<button onclick="window.location.reload()" style="
				background: #3b82f6;
				color: white;
				border: none;
				padding: 8px 16px;
				border-radius: 4px;
				cursor: pointer;
				font-weight: 600;
			">
				Atualizar
			</button>
		</div>
	`
	document.body.appendChild(notification)
	
	// Remover após 10 segundos
	setTimeout(() => {
		notification.remove()
	}, 10000)
}

// Desregistrar Service Worker (útil para debug)
export function unregisterServiceWorker() {
	if ('serviceWorker' in navigator) {
		navigator.serviceWorker.getRegistrations().then((registrations) => {
			registrations.forEach((registration) => {
				registration.unregister()
				console.log('[App] Service Worker unregistered')
			})
		})
	}
}
