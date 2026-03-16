import { useQuery } from '@tanstack/react-query'
import { API_URL } from '../config/env'

interface MenuItem {
	id: number
	label: string
	slug: string
	thumb_format?: '16:9' | '9:16' | 'mini-16:9'
	randomize_order?: boolean
	auto_scroll?: boolean
	require_auth?: boolean
	content: any[]
}

interface InitialData {
	types: MenuItem[]
	featured: any[]
	banners: any[]
	hero: any[]
}

export function useInitialData() {
	return useQuery({
		queryKey: ['initial-data'],
		queryFn: async () => {
			const res = await fetch(`${API_URL}/content/all-types`)
			const json = await res.json()
			return json.data as InitialData
		},
		staleTime: 60000, // 1 minuto
	})
}
