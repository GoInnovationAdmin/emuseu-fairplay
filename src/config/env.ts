/**
 * Configuração centralizada de variáveis de ambiente
 * Todas as URLs devem ser referenciadas através deste arquivo
 */

export const config = {
	// URL base da API (Worker)
	apiUrl: import.meta.env.VITE_API_URL || 'https://api.play.goinnovation.ai/api',
	
	// URL pública do R2 (para servir assets/mídia)
	r2Url: import.meta.env.VITE_R2_PUBLIC_URL || 'https://play.goinnovation.ai',
	
	// Ambiente
	environment: import.meta.env.VITE_ENVIRONMENT || 'production',
} as const

// Helper para construir URLs completas da API
export const apiEndpoint = (path: string) => {
	// Remove barra inicial se existir para evitar duplicação
	const cleanPath = path.startsWith('/') ? path.slice(1) : path
	return `${config.apiUrl}/${cleanPath}`
}

// Helper para construir URLs de mídia do R2
export const mediaUrl = (path: string) => {
	// Remove barra inicial se existir
	const cleanPath = path.startsWith('/') ? path.slice(1) : path
	return `${config.r2Url}/${cleanPath}`
}

// Re-exportar para facilitar imports
export const API_URL = config.apiUrl
export const R2_URL = config.r2Url
