import { Link } from 'react-router-dom'
import { Menu, Loader2, User, LogOut, Home } from 'lucide-react'
import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useAuth } from '../hooks/useAuth'
import { API_URL } from '../config/env'


interface MenuItem {
	id: number
	label: string
	type: 'category' | 'content_type' | 'custom_url' | 'page'
	target_id?: number
	custom_url?: string
	target_name?: string
	slug?: string
	bold?: number
	text_color?: string
}

export default function Header() {
	const [isMenuOpen, setIsMenuOpen] = useState(false)
	const [isUserMenuOpen, setIsUserMenuOpen] = useState(false)
	const { user, isAuthenticated, logout } = useAuth()
	const isNative = false

	const { data: menuItems } = useQuery({
		queryKey: ['menu-items'],
		queryFn: async () => {
			const res = await fetch(`${API_URL}/menu`)
			const json = await res.json()
			return json.data as MenuItem[]
		},
	})

	const { data: settings, isLoading: settingsLoading } = useQuery({
		queryKey: ['site-settings'],
		queryFn: async () => {
			const res = await fetch(`${API_URL}/settings`)
			const json = await res.json()
			return json.data as { logo_url?: string; site_name?: string; allow_registration?: string }
		},
	})

	const allowRegistration = settings?.allow_registration !== 'false'

	const getMenuLink = (item: MenuItem) => {
		if (item.type === 'page' && item.label === 'Início') return '/'
		if (item.type === 'category') return `/category/${item.slug || item.target_id}`
		if (item.type === 'content_type') {
			// Usar o slug da API se disponível, senão gerar do label
			const slug = item.slug || item.label.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, '-')
			return `/category/${slug}`
		}
		if (item.type === 'page') return `/page/${item.slug}`
		if (item.type === 'custom_url') return item.custom_url || '#'
		return '#'
	}

	const handleLogout = () => {
		logout()
		setIsUserMenuOpen(false)
	}

	return (
		<>
			<header 
			className="fixed top-0 left-0 right-0 z-50 backdrop-blur-md border-b border-border/50" 
			style={{ 
				backgroundColor: 'hsl(var(--header-bg) / 0.95)',
				color: 'hsl(var(--header-text))',
				paddingTop: isNative ? 'env(safe-area-inset-top, 24px)' : undefined
			}}
		>
				<div className="container mx-auto px-4 py-4">
					<div className="flex items-center justify-between">
						<div className="flex items-center gap-8">
							<Link to="/" className="flex items-center notranslate">
								{settingsLoading ? (
									<div className="flex items-center gap-2">
										<Loader2 className="h-6 w-6 text-orange-500 animate-spin" />
										<span className="text-lg font-medium text-orange-500">
											Carregando...
										</span>
									</div>
								) : settings?.logo_url ? (
									<img
										src={settings.logo_url}
										alt={settings.site_name || 'Logo'}
										className="h-12 notranslate"
										style={{ objectFit: 'contain', backgroundColor: 'transparent' }}
									/>
								) : (
									<span className="text-3xl font-bold text-primary notranslate">
										{settings?.site_name || 'Carregando...'}
									</span>
								)}
							</Link>

							<nav className="hidden md:flex items-center gap-4 flex-nowrap">
								{menuItems?.map((item) => (
									<Link
										key={item.id}
										to={getMenuLink(item)}
										className={`hover:text-foreground transition whitespace-nowrap text-sm ${item.bold ? 'font-bold' : ''}`}
										style={{ color: item.text_color || undefined }}
									>
										{item.label}
									</Link>
								))}
							</nav>
						</div>

						<div className="flex items-center gap-4">
							{/* User Menu - Desktop and Mobile */}
							{isAuthenticated ? (
								<div className="relative mr-[100px] md:mr-[100px]">
									<button
										onClick={() => setIsUserMenuOpen(!isUserMenuOpen)}
										className="flex items-center gap-2 px-4 py-2 rounded-lg bg-primary/10 hover:bg-primary/20 transition"
									>
										<User size={20} className="hidden md:inline" />
										<span>{user?.name?.split(' ')[0] || user?.name}</span>
									</button>

									{isUserMenuOpen && (
										<div className="absolute right-0 mt-2 w-48 bg-card border border-border rounded-lg shadow-lg overflow-hidden">
											<div className="px-4 py-3 border-b border-border">
												<p className="text-sm font-medium">{user?.name}</p>
												<p className="text-xs text-muted-foreground truncate">{user?.email}</p>
											</div>
											<button
												onClick={handleLogout}
												className="w-full flex items-center gap-2 px-4 py-2 text-left hover:bg-muted transition"
											>
												<LogOut size={16} />
												<span>Sair</span>
											</button>
										</div>
									)}
								</div>
							) : (
								<>
									{/* Desktop Login/Register */}
									<div className="hidden md:flex items-center gap-2 mr-[100px]">
										{!settingsLoading && (
											<>
												<Link
													to="/login"
													className="px-4 py-2 text-foreground/80 hover:text-foreground transition"
												>
													Entrar
												</Link>
												{allowRegistration && (
													<Link
														to="/register"
														className="px-4 py-2 bg-primary hover:bg-primary/90 text-primary-foreground rounded-lg transition"
													>
														Cadastrar
													</Link>
												)}
											</>
										)}
									</div>
									{/* Mobile Login Button */}
									<div className="md:hidden mr-2">
										{!settingsLoading && (
											<Link
												to="/login"
												className="px-3 py-2 text-sm bg-primary hover:bg-primary/90 text-primary-foreground rounded-lg transition"
											>
												Entrar
											</Link>
										)}
									</div>
								</>
							)}

							{/* Mobile Menu and Home buttons */}
							<div className="md:hidden flex items-center gap-3">
								<button
									className="text-foreground/80 hover:text-foreground transition"
									onClick={() => setIsMenuOpen(!isMenuOpen)}
								>
									<Menu size={24} />
								</button>
								<Link
									to="/"
									className="text-foreground/80 hover:text-foreground transition"
								>
									<Home size={24} />
								</Link>
							</div>
						</div>
					</div>

					{/* Mobile menu */}
					{isMenuOpen && (
						<nav className="md:hidden mt-4 flex flex-col gap-4 pb-4 px-4 bg-black/95 backdrop-blur-md rounded-lg">
							{menuItems?.map((item) => (
								<Link
									key={item.id}
									to={getMenuLink(item)}
									className={`hover:text-foreground transition py-2 ${item.bold ? 'font-bold' : ''}`}
									style={{ color: item.text_color || undefined }}
									onClick={() => setIsMenuOpen(false)}
								>
									{item.label}
								</Link>
							))}

							{/* Mobile Auth Links */}
							<div className="border-t border-border pt-4 flex flex-col gap-2">
								{isAuthenticated ? (
									<>
										<div className="px-2 py-2 text-sm">
											<p className="font-medium">{user?.name}</p>
											<p className="text-xs text-muted-foreground">{user?.email}</p>
										</div>
										<button
											onClick={handleLogout}
											className="flex items-center gap-2 px-2 py-2 text-left hover:bg-muted rounded transition"
										>
											<LogOut size={16} />
											<span>Sair</span>
										</button>
									</>
								) : (
									<>
										{!settingsLoading && (
											<>
												<Link
													to="/login"
													className="px-4 py-2 text-foreground/80 hover:text-foreground transition"
													onClick={() => setIsMenuOpen(false)}
												>
													Entrar
												</Link>
												{allowRegistration && (
													<Link
														to="/register"
														className="px-4 py-2 bg-primary hover:bg-primary/90 text-primary-foreground rounded-lg transition text-center"
														onClick={() => setIsMenuOpen(false)}
													>
														Cadastrar
													</Link>
												)}
											</>
										)}
									</>
								)}
							</div>
						</nav>
					)}
				</div>
			</header>
		</>
	)
}
