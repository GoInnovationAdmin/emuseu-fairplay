import { useQuery } from '@tanstack/react-query'
import { API_URL } from '../config/env'

export function useAdminPermissions() {
	const { data: adminUser } = useQuery({
		queryKey: ['admin-current-user'],
		queryFn: async () => {
			const token = localStorage.getItem('admin_token')
			if (!token) return null

			try {
				// Buscar usuário atual via endpoint /api/admin/me
				const res = await fetch(`${API_URL}/admin/me`, {
					headers: { 'Authorization': `Bearer ${token}` }
				})

				if (!res.ok) {
					return null
				}

				const data = await res.json()
				return {
					isSuperAdmin: data.user?.isSuperAdmin || false,
					permissions: data.user?.permissions || [],
				}
			} catch (error) {
				console.error('Error loading permissions:', error)
				return null
			}
		},
		retry: false,
		staleTime: 5 * 60 * 1000, // Cache por 5 minutos
	})

	const hasPermission = (permission: string) => {
		if (!adminUser) return true // Enquanto carrega, mostra tudo
		if (adminUser.isSuperAdmin) return true
		return adminUser.permissions.includes(permission) || adminUser.permissions.includes('*')
	}

	return {
		isSuperAdmin: adminUser?.isSuperAdmin || false,
		permissions: adminUser?.permissions || [],
		hasPermission,
		isLoading: !adminUser,
	}
}
