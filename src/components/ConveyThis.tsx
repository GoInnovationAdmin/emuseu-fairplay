import { useEffect } from 'react'

interface ConveyThisProps {
	apiKey: string
	sourceLanguage?: string
	targetLanguages?: string[]
}

export default function ConveyThis({ 
	apiKey, 
	sourceLanguage = 'pt', 
	targetLanguages = ['en'] 
}: ConveyThisProps) {
	useEffect(() => {
		// Carregar script do ConveyThis
		const script = document.createElement('script')
		script.src = `https://cdn.conveythis.com/javascript/conveythis.js?api_key=${apiKey}`
		script.async = true
		document.head.appendChild(script)

		script.onload = () => {
			// ConveyThis se auto-inicializa com a API key na URL
			console.log('ConveyThis loaded successfully')
		}

		return () => {
			// Cleanup ao desmontar
			const existingScript = document.querySelector('script[src*="conveythis"]')
			if (existingScript) {
				existingScript.remove()
			}
		}
	}, [apiKey, sourceLanguage, targetLanguages])

	return null
}
