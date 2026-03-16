import { useQuery } from '@tanstack/react-query'
import { API_URL } from '../config/env'

interface SiteSettings {
	site_name?: string
	logo_url?: string
	favicon_url?: string
	google_analytics_id?: string
	site_description?: string
	og_image_url?: string
	site_keywords?: string
	allow_registration?: string
	conveythis_enabled?: string
	conveythis_api_key?: string
	allow_direct_upload?: string
	// Google OAuth
	google_oauth_enabled?: string
	google_client_id?: string
	google_js_origin?: string
}

export function useSiteSettings() {
	const { data: settings, isLoading } = useQuery({
		queryKey: ['site-settings'],
		queryFn: async () => {
			const res = await fetch(`${API_URL}/settings`)
			const json = await res.json()
			return json.data as SiteSettings
		},
	})

	return { settings, isLoading }
}
