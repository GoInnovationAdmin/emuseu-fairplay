import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { fileURLToPath } from 'url'
import { dirname, resolve } from 'path'

const __filename = fileURLToPath(import.meta.url)
const __dirname = dirname(__filename)

export default defineConfig({
	plugins: [react()],
	base: './',
	resolve: {
		alias: {
			'@': resolve(__dirname, './src'),
		},
	},
	build: {
		rollupOptions: {
			output: {
				manualChunks: {
					// Vendor chunks - bibliotecas grandes separadas
					'react-vendor': ['react', 'react-dom', 'react-router-dom'],
					'query-vendor': ['@tanstack/react-query'],
					'ui-vendor': ['lucide-react'],
					
					// Admin pages - carregadas apenas quando necessário
					'admin': [
						'./src/pages/AdminPage.tsx',
						'./src/pages/AdminLogin.tsx',
					],
					'admin-content': [
						'./src/pages/admin/ContentList.tsx',
						'./src/pages/admin/ContentForm.tsx',
					],
					'admin-other': [
						'./src/pages/admin/BannerList.tsx',
						'./src/pages/admin/HeroList.tsx',
						'./src/pages/admin/MenuList.tsx',
						'./src/pages/admin/PageList.tsx',
						'./src/pages/admin/PageForm.tsx',
						'./src/pages/admin/SettingsPage.tsx',
						'./src/pages/admin/UserManager.tsx',
						'./src/pages/admin/AdminUsersList.tsx',
						'./src/pages/admin/BulkImport.tsx',
					],
				},
			},
		},
		// Aumentar o limite de warning para 1MB (opcional)
		chunkSizeWarningLimit: 1000,
	},
	server: {
		port: 5173,
		proxy: {
			'/api': {
				target: 'http://localhost:8787',
				changeOrigin: true,
			},
		},
	},
})
