import { useEffect } from 'react'
import { useQuery } from '@tanstack/react-query'
import { API_URL } from '../config/env'

declare global {
	interface Window {
		google: any
		googleTranslateElementInit: () => void
	}
}

interface SiteSettings {
	conveythis_enabled?: string
	conveythis_api_key?: string
	gotranslator_enabled?: string
	gotranslator_api_key?: string
}

export default function TranslationWidget() {
	const { data: settings } = useQuery<SiteSettings>({
		queryKey: ['site-settings'],
		queryFn: async () => {
			const res = await fetch(`${API_URL}/settings`)
			const json = await res.json()
			return json.data
		},
		staleTime: 1000 * 60 * 5, // 5 minutes
	})

	useEffect(() => {
		if (!settings) return

		// Go Translator
		if (settings.gotranslator_enabled === 'true' && settings.gotranslator_api_key) {
			// Remove ConveyThis script if exists
			const conveyScript = document.getElementById('conveythis-script')
			if (conveyScript) conveyScript.remove()

			// Add Go Translator script if not exists
			if (!document.getElementById('gotranslator-script')) {
				const script = document.createElement('script')
				script.id = 'gotranslator-script'
				script.src = 'https://translator.goinnovation.ai/widget.js'
				script.setAttribute('data-api-key', settings.gotranslator_api_key)
				script.async = true
				document.body.appendChild(script)
			}
		}
		// ConveyThis
		else if (settings.conveythis_enabled === 'true' && settings.conveythis_api_key) {
			// Remove Go Translator script if exists
			const goTransScript = document.getElementById('gotranslator-script')
			if (goTransScript) goTransScript.remove()

			// Add ConveyThis script if not exists
			if (!document.getElementById('conveythis-script')) {
				const script = document.createElement('script')
				script.id = 'conveythis-script'
				script.src = `https://cdn.conveythis.com/javascript/conveythis-initializer.js`
				script.async = true
				script.setAttribute('data-api-key', settings.conveythis_api_key)
				document.body.appendChild(script)
			}
		}
		// Cleanup if both disabled
		else {
			const goTransScript = document.getElementById('gotranslator-script')
			if (goTransScript) goTransScript.remove()
			const conveyScript = document.getElementById('conveythis-script')
			if (conveyScript) conveyScript.remove()
		}
	}, [settings])

	// This component doesn't render anything visible - the translation widgets inject their own UI
	return null
}
