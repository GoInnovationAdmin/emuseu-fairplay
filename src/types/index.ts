export interface Category {
	id: number
	name: string
	slug: string
	description?: string
	image_url?: string
	display_order: number
	created_at: string
	updated_at: string
}

export interface ContentType {
	id: number
	name: string
	slug: string
}

export interface Content {
	id: number
	title: string
	slug: string
	description?: string
	long_description?: string
	content_type_id: number
	content_type?: ContentType
	thumbnail_url?: string
	banner_url?: string
	video_url?: string
	trailer_url?: string
	duration?: number
	release_year?: number
	rating?: string
	is_featured: boolean
	is_published: boolean
	require_auth?: boolean | number
	view_count: number
	categories?: Category[]
	seasons?: Season[]
	created_at: string
	updated_at: string
}

export interface Season {
	id: number
	content_id: number
	season_number: number
	title?: string
	description?: string
	thumbnail_url?: string
	episodes?: Episode[]
	created_at: string
}

export interface Episode {
	id: number
	season_id: number
	episode_number: number
	title: string
	description?: string
	thumbnail_url?: string
	video_url?: string
	duration?: number
	created_at: string
}

export interface Banner {
	id: number
	title: string
	subtitle?: string
	image_url: string
	link_type: 'content' | 'external' | 'none'
	link_id?: number
	link_url?: string
	display_order: number
	is_active: boolean
	created_at: string
	updated_at: string
}

export interface Setting {
	key: string
	value: string
	description?: string
	updated_at: string
}

export interface APIResponse<T> {
	success: boolean
	data?: T
	error?: string
	message?: string
}

export interface PaginatedResponse<T> {
	success: boolean
	data: T[]
	pagination: {
		page: number
		limit: number
		total: number
		totalPages: number
	}
}
