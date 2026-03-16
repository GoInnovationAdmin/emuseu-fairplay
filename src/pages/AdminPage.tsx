import { useEffect } from 'react'
import { useNavigate, Routes, Route, Link } from 'react-router-dom'
import { LayoutDashboard, Film, Image, Settings, LogOut, Download, FileText, Users, Shield, FolderOpen, Code, Languages } from 'lucide-react'
import { useQuery } from '@tanstack/react-query'
import ContentList from './admin/ContentList'
import ContentForm from './admin/ContentForm'
import BannerList from './admin/BannerList'
import HeroList from './admin/HeroList'
import MenuList from './admin/MenuList'
import BulkImport from './admin/BulkImport'
import SettingsPage from './admin/SettingsPage'
import ClientConfigPage from './admin/ClientConfigPage'
import PageList from './admin/PageList'
import PageForm from './admin/PageForm'
import FileList from './admin/FileList'
import FileForm from './admin/FileForm'
import UserManager from './admin/UserManager'
import AdminUsersList from './admin/AdminUsersList'
import TranslationsPage from './admin/TranslationsPage'
import { API_URL } from '../config/env'
import { useAdminPermissions } from '../hooks/useAdminPermissions'


function Dashboard() {
	const { data: content } = useQuery({
		queryKey: ['dashboard-content'],
		queryFn: async () => {
			const res = await fetch(`${API_URL}/content?limit=1`)
			return res.json()
		},
	})

	const { data: banners } = useQuery({
		queryKey: ['dashboard-banners'],
		queryFn: async () => {
			const res = await fetch(`${API_URL}/banners`)
			return res.json()
		},
	})

	return (
		<div>
			<h1 className="text-3xl font-bold mb-6">Dashboard</h1>
			<div className="grid grid-cols-1 md:grid-cols-2 gap-6">
				<div className="bg-card rounded-lg p-6 border border-border">
					<h3 className="text-muted-foreground text-sm mb-2">Total de Conteúdos</h3>
					<p className="text-3xl font-bold">{content?.pagination?.total || 0}</p>
				</div>
				<div className="bg-card rounded-lg p-6 border border-border">
					<h3 className="text-muted-foreground text-sm mb-2">Banners Ativos</h3>
					<p className="text-3xl font-bold">{banners?.data?.filter((b: any) => b.is_active).length || 0}</p>
				</div>
			</div>
			<div className="mt-8">
				<h2 className="text-xl font-semibold mb-4">Início Rápido</h2>
				<div className="grid grid-cols-1 md:grid-cols-2 gap-4">
					<Link to="/admin/content/new" className="p-6 bg-card border border-border rounded-lg hover:border-primary transition">
						<Film size={32} className="mb-2 text-primary" />
						<h3 className="font-semibold mb-1">Adicionar Conteúdo</h3>
						<p className="text-sm text-muted-foreground">Adicione filmes, séries ou documentários</p>
					</Link>
					<Link to="/admin/bulk-import" className="p-6 bg-card border border-border rounded-lg hover:border-primary transition">
						<Download size={32} className="mb-2 text-primary" />
						<h3 className="font-semibold mb-1">Importação em Lote</h3>
						<p className="text-sm text-muted-foreground">Importe múltiplos vídeos do YouTube</p>
					</Link>
				</div>
			</div>
		</div>
	)
}

export default function AdminPage() {
	const navigate = useNavigate()
	const { hasPermission, isSuperAdmin } = useAdminPermissions()

	// Buscar configurações do site para pegar a logo
	const { data: settings } = useQuery({
		queryKey: ['site-settings'],
		queryFn: async () => {
			const res = await fetch(`${API_URL}/settings`)
			const json = await res.json()
			return json.data
		},
	})

	useEffect(() => {
		const token = localStorage.getItem('admin_token')
		if (!token) {
			navigate('/admin/login')
		}
	}, [navigate])

	const handleLogout = () => {
		localStorage.removeItem('admin_token')
		navigate('/admin/login')
	}

	return (
		<div className="min-h-screen flex">
			{/* Sidebar */}
			<aside className="w-64 bg-card border-r border-border flex flex-col">
				<div className="p-6 border-b border-border">
					{settings?.logo_url ? (
						<img
							src={settings.logo_url}
							alt={settings.site_name || 'Logo'}
							className="h-10 w-auto mb-2"
						/>
					) : (
						<h2 className="text-2xl font-bold text-primary">{settings?.site_name || 'AbottsPlay'}</h2>
					)}
					<p className="text-sm text-muted-foreground">Admin CMS</p>
				</div>

				<nav className="flex-1 p-4">
					<ul className="space-y-2">
						<li>
							<Link
								to="/admin"
								className="flex items-center gap-3 px-4 py-3 rounded-lg hover:bg-secondary transition"
							>
								<LayoutDashboard size={20} />
								<span>Dashboard</span>
							</Link>
						</li>
						{hasPermission('content') && (
							<li>
								<Link
									to="/admin/content"
									className="flex items-center gap-3 px-4 py-3 rounded-lg hover:bg-secondary transition"
								>
									<Film size={20} />
									<span>Conteúdo</span>
								</Link>
							</li>
						)}
						{hasPermission('bulk_import') && (
							<li>
								<Link
									to="/admin/bulk-import"
									className="flex items-center gap-3 px-4 py-3 rounded-lg hover:bg-secondary transition"
								>
									<Download size={20} />
									<span>Importação em Lote</span>
								</Link>
							</li>
						)}
						{hasPermission('pages') && (
							<li>
								<Link
									to="/admin/pages"
									className="flex items-center gap-3 px-4 py-3 rounded-lg hover:bg-secondary transition"
								>
									<FileText size={20} />
									<span>Páginas</span>
								</Link>
							</li>
						)}
						{hasPermission('files') && (
							<li>
								<Link
									to="/admin/files"
									className="flex items-center gap-3 px-4 py-3 rounded-lg hover:bg-secondary transition"
								>
									<FolderOpen size={20} />
									<span>Arquivos</span>
								</Link>
							</li>
						)}
						{hasPermission('banners') && (
							<li>
								<Link
									to="/admin/banners"
									className="flex items-center gap-3 px-4 py-3 rounded-lg hover:bg-secondary transition"
								>
									<Image size={20} />
									<span>Banners</span>
								</Link>
							</li>
						)}
						{hasPermission('hero') && (
							<li>
								<Link
									to="/admin/hero"
									className="flex items-center gap-3 px-4 py-3 rounded-lg hover:bg-secondary transition"
								>
									<Image size={20} />
									<span>Destaques Hero</span>
								</Link>
							</li>
						)}
						{hasPermission('menu') && (
							<li>
								<Link
									to="/admin/menu"
									className="flex items-center gap-3 px-4 py-3 rounded-lg hover:bg-secondary transition"
								>
									<Settings size={20} />
									<span>Menu e Trilhos</span>
								</Link>
							</li>
						)}
						{hasPermission('users') && (
							<li>
								<Link
									to="/admin/users"
									className="flex items-center gap-3 px-4 py-3 rounded-lg hover:bg-secondary transition"
								>
									<Users size={20} />
									<span>Usuários</span>
								</Link>
							</li>
						)}
						{hasPermission('admin_users') && (
							<li>
								<Link
									to="/admin/admin-users"
									className="flex items-center gap-3 px-4 py-3 rounded-lg hover:bg-secondary transition"
								>
									<Shield size={20} />
									<span>Usuários CMS</span>
								</Link>
							</li>
						)}
						{hasPermission('settings') && (
							<li>
								<Link
									to="/admin/settings"
									className="flex items-center gap-3 px-4 py-3 rounded-lg hover:bg-secondary transition"
								>
									<Settings size={20} />
									<span>Configurações</span>
								</Link>
							</li>
						)}
						{isSuperAdmin && (
							<li>
								<Link
									to="/admin/client-config"
									className="flex items-center gap-3 px-4 py-3 rounded-lg hover:bg-secondary transition"
								>
									<Code size={20} />
									<span>Client Config</span>
								</Link>
							</li>
						)}
						{hasPermission('translations') && settings?.gotranslator_enabled === 'true' && (
							<li>
								<Link
									to="/admin/translations"
									className="flex items-center gap-3 px-4 py-3 rounded-lg hover:bg-secondary transition"
								>
									<Languages size={20} />
									<span>Traduções</span>
								</Link>
							</li>
						)}
					</ul>
				</nav>

				<div className="p-4 border-t border-border">
					<button
						onClick={handleLogout}
						className="flex items-center gap-3 px-4 py-3 rounded-lg hover:bg-destructive/10 text-destructive transition w-full"
					>
						<LogOut size={20} />
						<span>Sair</span>
					</button>
				</div>
			</aside>

			{/* Main Content */}
			<main className="flex-1 p-8 bg-background">
				<Routes>
					<Route index element={<Dashboard />} />
					<Route path="content" element={<ContentList />} />
					<Route path="content/new" element={<ContentForm />} />
					<Route path="content/:id" element={<ContentForm />} />
					<Route path="bulk-import" element={<BulkImport />} />
					<Route path="pages" element={<PageList />} />
					<Route path="pages/new" element={<PageForm />} />
					<Route path="pages/:id" element={<PageForm />} />
					<Route path="files" element={<FileList />} />
					<Route path="files/new" element={<FileForm />} />
					<Route path="files/:id" element={<FileForm />} />
					<Route path="banners" element={<BannerList />} />
					<Route path="hero" element={<HeroList />} />
					<Route path="menu" element={<MenuList />} />
					<Route path="users" element={<UserManager />} />
					<Route path="admin-users" element={<AdminUsersList />} />
					<Route path="translations" element={<TranslationsPage />} />
					<Route path="client-config" element={<ClientConfigPage />} />
					<Route path="settings" element={<SettingsPage />} />
				</Routes>
			</main>
		</div>
	)
}
