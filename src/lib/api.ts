import type { Content, Category, Banner, Setting, APIResponse, PaginatedResponse } from '../types'

const API_BASE = import.meta.env.VITE_API_URL || '/api'

async function fetchAPI<T>(endpoint: string, options?: RequestInit): Promise<T> {
	const response = await fetch(`${API_BASE}${endpoint}`, {
		...options,
		headers: {
			'Content-Type': 'application/json',
			...options?.headers,
		},
	})

	if (!response.ok) {
		throw new Error(`API Error: ${response.statusText}`)
	}

	return response.json()
}

export const api = {
	// Content
	getContent: (params?: {
		category?: string
		type?: string
		featured?: boolean
		limit?: number
		page?: number
	}) => {
		const searchParams = new URLSearchParams()
		if (params?.category) searchParams.set('category', params.category)
		if (params?.type) searchParams.set('type', params.type)
		if (params?.featured) searchParams.set('featured', 'true')
		if (params?.limit) searchParams.set('limit', params.limit.toString())
		if (params?.page) searchParams.set('page', params.page.toString())
		
		const query = searchParams.toString()
		return fetchAPI<PaginatedResponse<Content>>(`/content${query ? `?${query}` : ''}`)
	},

	getContentBySlug: (slug: string) =>
		fetchAPI<APIResponse<Content>>(`/content/${slug}`),

	// Categories
	getCategories: () =>
		fetchAPI<APIResponse<Category[]>>('/categories'),

	getCategoryBySlug: (slug: string) =>
		fetchAPI<APIResponse<Category>>(`/categories/${slug}`),

	// Banners
	getBanners: () =>
		fetchAPI<APIResponse<Banner[]>>('/banners'),

	// Settings
	getSettings: () =>
		fetchAPI<APIResponse<Record<string, string>>>('/settings'),

	getSetting: (key: string) =>
		fetchAPI<APIResponse<Setting>>(`/settings/${key}`),

	// Admin endpoints
	admin: {
		createContent: (data: Partial<Content>, token: string) =>
			fetchAPI<APIResponse<Content>>('/content', {
				method: 'POST',
				headers: { Authorization: `Bearer ${token}` },
				body: JSON.stringify(data),
			}),

		updateContent: (id: number, data: Partial<Content>, token: string) =>
			fetchAPI<APIResponse<null>>(`/content/${id}`, {
				method: 'PUT',
				headers: { Authorization: `Bearer ${token}` },
				body: JSON.stringify(data),
			}),

		deleteContent: (id: number, token: string) =>
			fetchAPI<APIResponse<null>>(`/content/${id}`, {
				method: 'DELETE',
				headers: { Authorization: `Bearer ${token}` },
			}),

		createCategory: (data: Partial<Category>, token: string) =>
			fetchAPI<APIResponse<Category>>('/categories', {
				method: 'POST',
				headers: { Authorization: `Bearer ${token}` },
				body: JSON.stringify(data),
			}),

		updateCategory: (id: number, data: Partial<Category>, token: string) =>
			fetchAPI<APIResponse<null>>(`/categories/${id}`, {
				method: 'PUT',
				headers: { Authorization: `Bearer ${token}` },
				body: JSON.stringify(data),
			}),

		deleteCategory: (id: number, token: string) =>
			fetchAPI<APIResponse<null>>(`/categories/${id}`, {
				method: 'DELETE',
				headers: { Authorization: `Bearer ${token}` },
			}),

		createBanner: (data: Partial<Banner>, token: string) =>
			fetchAPI<APIResponse<Banner>>('/banners', {
				method: 'POST',
				headers: { Authorization: `Bearer ${token}` },
				body: JSON.stringify(data),
			}),

		updateBanner: (id: number, data: Partial<Banner>, token: string) =>
			fetchAPI<APIResponse<null>>(`/banners/${id}`, {
				method: 'PUT',
				headers: { Authorization: `Bearer ${token}` },
				body: JSON.stringify(data),
			}),

		deleteBanner: (id: number, token: string) =>
			fetchAPI<APIResponse<null>>(`/banners/${id}`, {
				method: 'DELETE',
				headers: { Authorization: `Bearer ${token}` },
			}),

		updateSetting: (key: string, value: string, token: string) =>
			fetchAPI<APIResponse<null>>(`/settings/${key}`, {
				method: 'PUT',
				headers: { Authorization: `Bearer ${token}` },
				body: JSON.stringify({ value }),
			}),

		uploadMedia: async (file: File, token: string) => {
			const formData = new FormData()
			formData.append('file', file)

			const response = await fetch(`${API_BASE}/media/upload`, {
				method: 'POST',
				headers: { Authorization: `Bearer ${token}` },
				body: formData,
			})

			if (!response.ok) {
				throw new Error('Upload failed')
			}

			return response.json()
		},

		deleteMedia: (filename: string, token: string) =>
			fetchAPI<APIResponse<null>>(`/media/${filename}`, {
				method: 'DELETE',
				headers: { Authorization: `Bearer ${token}` },
			}),
	},
}
