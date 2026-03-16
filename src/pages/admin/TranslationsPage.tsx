import { useState, useEffect } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Languages, RefreshCw } from 'lucide-react'
import { API_URL } from '../../config/env'

export default function TranslationsPage() {
	const [embedURL, setEmbedURL] = useState<string | null>(null)
	const [loading, setLoading] = useState(true)
	const [error, setError] = useState<string | null>(null)

	// Buscar configurações do site para pegar a API key do Go Translator
	const { data: settings } = useQuery({
		queryKey: ['site-settings'],
		queryFn: async () => {
			const res = await fetch(`${API_URL}/settings`)
			const json = await res.json()
			return json.data
		},
	})

	const fetchEmbedToken = async () => {
		if (!settings?.gotranslator_api_key) {
			setError('API Key do Go Translator não configurada')
			setLoading(false)
			return
		}

		setLoading(true)
		setError(null)

		try {
			const res = await fetch('https://translator.goinnovation.ai/api/embed-token', {
				headers: {
					'X-API-Key': settings.gotranslator_api_key
				}
			})

			if (!res.ok) {
				throw new Error('Erro ao obter token de acesso')
			}

			const data = await res.json()
			setEmbedURL(data.embedUrl)
		} catch (err) {
			setError(err instanceof Error ? err.message : 'Erro desconhecido')
		} finally {
			setLoading(false)
		}
	}

	useEffect(() => {
		if (settings?.gotranslator_enabled === 'true' && settings?.gotranslator_api_key) {
			fetchEmbedToken()
		} else if (settings) {
			setLoading(false)
			if (settings.gotranslator_enabled !== 'true') {
				setError('Go Translator não está ativado. Ative em Client Config.')
			}
		}
	}, [settings])

	if (loading) {
		return (
			<div className="p-8">
				<div className="flex items-center gap-3 mb-6">
					<Languages size={28} className="text-primary" />
					<h1 className="text-3xl font-bold">Traduções</h1>
				</div>
				<div className="flex items-center justify-center h-96">
					<div className="flex items-center gap-3 text-muted-foreground">
						<RefreshCw size={24} className="animate-spin" />
						<span>Carregando editor de traduções...</span>
					</div>
				</div>
			</div>
		)
	}

	if (error) {
		return (
			<div className="p-8">
				<div className="flex items-center gap-3 mb-6">
					<Languages size={28} className="text-primary" />
					<h1 className="text-3xl font-bold">Traduções</h1>
				</div>
				<div className="bg-destructive/10 border border-destructive/30 rounded-lg p-6 text-center">
					<p className="text-destructive mb-4">{error}</p>
					<button
						onClick={fetchEmbedToken}
						className="px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90"
					>
						Tentar novamente
					</button>
				</div>
			</div>
		)
	}

	return (
		<div className="p-8 h-full flex flex-col">
			<div className="flex items-center gap-3 mb-6">
				<Languages size={28} className="text-primary" />
				<div>
					<h1 className="text-3xl font-bold">Traduções</h1>
					<p className="text-sm text-muted-foreground">
						Gerencie as traduções do site usando o Go Translator
					</p>
				</div>
			</div>

			{embedURL && (
				<div className="flex-1 bg-card border border-border rounded-lg overflow-hidden min-h-[600px]">
					<iframe
						src={embedURL}
						className="w-full h-full min-h-[600px]"
						style={{ border: 'none' }}
						title="Go Translator - Editor de Traduções"
					/>
				</div>
			)}
		</div>
	)
}
