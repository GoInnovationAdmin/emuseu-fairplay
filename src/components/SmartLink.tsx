import { Link } from 'react-router-dom'
import { ReactNode } from 'react'

interface SmartLinkProps {
	href: string
	children: ReactNode
	className?: string
	onClick?: () => void
}

export default function SmartLink({ href, children, className, onClick }: SmartLinkProps) {
	// Verificar se é URL externa
	const isExternal = href.startsWith('http://') || href.startsWith('https://')
	
	if (isExternal) {
		// Verificar se é do mesmo domínio
		try {
			const linkUrl = new URL(href)
			const currentUrl = new URL(window.location.href)
			const isSameDomain = linkUrl.hostname === currentUrl.hostname
			
			if (isSameDomain) {
				// Mesmo domínio - usar navegação client-side
				const handleClick = (e: React.MouseEvent) => {
					e.preventDefault()
					
					if (onClick) onClick()
					
					// Verificar se tem hash router (#/)
					if (linkUrl.hash && linkUrl.hash.startsWith('#/')) {
						// Navegar usando window.location.hash para HashRouter
						window.location.hash = linkUrl.hash.substring(1) // Remove o #
					} else {
						// Navegar usando pathname normal
						const path = linkUrl.pathname + linkUrl.search + linkUrl.hash
						window.location.href = path
					}
				}
				
				return (
					<a 
						href={href} 
						className={className}
						onClick={handleClick}
					>
						{children}
					</a>
				)
			}
		} catch (e) {
			// Se der erro ao parsear URL, tratar como externo
		}
		
		// Link externo - abrir em nova aba
		return (
			<a 
				href={href} 
				target="_blank" 
				rel="noopener noreferrer" 
				className={className}
				onClick={onClick}
			>
				{children}
			</a>
		)
	}
	
	// Link interno relativo - usar Link do React Router
	return (
		<Link to={href} className={className} onClick={onClick}>
			{children}
		</Link>
	)
}
