import React from 'react'
import ReactDOM from 'react-dom/client'
import { HashRouter } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import App from './App'
import './index.css'
import { APP_VERSION, BUILD_DATE } from './version'

// Log da versão na console
console.log(`%c🚀 eMuseu do Esporte v${APP_VERSION}`, 'color: #e50914; font-size: 16px; font-weight: bold')
console.log(`%c📅 Build: ${new Date(BUILD_DATE).toLocaleString('pt-BR')}`, 'color: #888; font-size: 12px')

const queryClient = new QueryClient({
	defaultOptions: {
		queries: {
			refetchOnWindowFocus: false,
			retry: 1,
			staleTime: 5 * 60 * 1000,
		},
	},
})

const rootElement = document.getElementById('root')
if (!rootElement) {
	console.error('eMuseu: Root element not found!')
	document.body.innerHTML = '<div style="color:white;padding:20px;">ERROR: Root element not found</div>'
} else {
	try {
		ReactDOM.createRoot(rootElement).render(
			<React.StrictMode>
				<QueryClientProvider client={queryClient}>
					<HashRouter>
						<App />
					</HashRouter>
				</QueryClientProvider>
			</React.StrictMode>,
		)
	} catch (error) {
		console.error('eMuseu: Error rendering app:', error)
		document.body.innerHTML = '<div style="color:white;padding:20px;">ERROR: ' + error + '</div>'
	}
}
