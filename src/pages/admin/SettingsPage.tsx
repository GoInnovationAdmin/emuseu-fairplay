import { useState, useEffect } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Save, Trash2 } from 'lucide-react'
import FileUpload from '../../components/admin/FileUpload'
import { uploadFile, uploadFileRaw } from '../../lib/upload'
import { API_URL } from '../../config/env'
import { clearServiceWorkerCache } from '../../utils/serviceWorker'


export default function SettingsPage() {
	const queryClient = useQueryClient()
	const [formData, setFormData] = useState({
		site_name: '',
		logo_url: '',
		favicon_url: '',
		primary_color: '',
		secondary_color: '',
		header_bg_color: '',
		footer_bg_color: '',
		hero_bg_color: '',
		header_text_color: '',
		footer_text_color: '',
		body_text_color: '',
		site_description: '',
		site_keywords: '',
		og_image_url: '',
		twitter_handle: '',
		organization_name: '',
		organization_url: '',
		organization_logo: '',
		contact_email: '',
		contact_phone: '',
		social_facebook: '',
		social_instagram: '',
		social_linkedin: '',
		social_youtube: '',
		footer_title: '',
		footer_description: '',
		google_analytics_id: '',
		allow_registration: 'true',
	})

	const { data, isLoading } = useQuery({
		queryKey: ['site-settings'],
		queryFn: async () => {
			const res = await fetch(`${API_URL}/settings`)
			const json = await res.json()
			return json.data
		},
	})

	useEffect(() => {
		if (data) {
			setFormData({
				site_name: data.site_name || '',
				logo_url: data.logo_url || '',
				favicon_url: data.favicon_url || '',
				primary_color: data.primary_color || '#e50914',
				secondary_color: data.secondary_color || '#0d0d0d',
				header_bg_color: data.header_bg_color || '#141414',
				footer_bg_color: data.footer_bg_color || '#141414',
				hero_bg_color: data.hero_bg_color || '#0d0d0d',
				header_text_color: data.header_text_color || '#ffffff',
				footer_text_color: data.footer_text_color || '#ffffff',
				body_text_color: data.body_text_color || '#ffffff',
				site_description: data.site_description || '',
				site_keywords: data.site_keywords || '',
				og_image_url: data.og_image_url || '',
				twitter_handle: data.twitter_handle || '',
				organization_name: data.organization_name || '',
				organization_url: data.organization_url || '',
				organization_logo: data.organization_logo || '',
				contact_email: data.contact_email || '',
				contact_phone: data.contact_phone || '',
				social_facebook: data.social_facebook || '',
				social_instagram: data.social_instagram || '',
				social_linkedin: data.social_linkedin || '',
				social_youtube: data.social_youtube || '',
				footer_title: data.footer_title || '',
				footer_description: data.footer_description || '',
				google_analytics_id: data.google_analytics_id || '',
				allow_registration: data.allow_registration || 'true',
			})
		}
	}, [data])

	const saveMutation = useMutation({
		mutationFn: async (data: typeof formData) => {
			const token = localStorage.getItem('admin_token')
			const res = await fetch(`${API_URL}/settings`, {
				method: 'PUT',
				headers: {
					'Content-Type': 'application/json',
					'Authorization': `Bearer ${token}`,
				},
				body: JSON.stringify(data),
			})
			
			if (!res.ok) throw new Error('Erro ao salvar')
			return res.json()
		},
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: ['site-settings'] })
			alert('Configurações salvas com sucesso!')
		},
	})

	const handleSave = () => {
		saveMutation.mutate(formData)
	}

	if (isLoading) {
		return (
			<div className="p-8">
				<div className="animate-pulse">
					<div className="h-8 bg-muted rounded w-1/4 mb-8"></div>
					<div className="space-y-4">
						<div className="h-12 bg-muted rounded"></div>
						<div className="h-12 bg-muted rounded"></div>
						<div className="h-12 bg-muted rounded"></div>
					</div>
				</div>
			</div>
		)
	}

	return (
		<div className="p-8">
			<div className="max-w-4xl">
				<h1 className="text-3xl font-bold mb-2">Configurações do Site</h1>
				<p className="text-muted-foreground mb-8">
					Configure a identidade visual e informações gerais do site
				</p>

				<div className="bg-card border border-border rounded-lg p-6 space-y-6">
					<div>
						<label className="block text-sm font-medium mb-2">Nome do Site</label>
						<input
							type="text"
							value={formData.site_name}
							onChange={(e) => setFormData(prev => ({ ...prev, site_name: e.target.value }))}
							className="w-full px-3 py-2 bg-background border border-border rounded-lg"
							placeholder="AbottsPlay"
						/>
						<p className="text-xs text-muted-foreground mt-1">
							Nome exibido no header quando não há logo
						</p>
					</div>

					<FileUpload
						label="Logo do Site"
						accept="image/*"
						value={formData.logo_url}
						onChange={(url) => setFormData(prev => ({ ...prev, logo_url: url }))}
						onUpload={uploadFileRaw}
						recommendedSize="160x40px"
						aspectRatio="4:1 (horizontal)"
						preview={true}
					/>
					<p className="text-xs text-muted-foreground -mt-4">
						Resolução ideal: 160x40px (altura fixa de 40px no header). Formato PNG com fundo transparente recomendado.
					</p>

					<FileUpload
						label="Favicon"
						accept="image/*"
						value={formData.favicon_url}
						onChange={(url) => setFormData(prev => ({ ...prev, favicon_url: url }))}
						onUpload={uploadFile}
						recommendedSize="32x32px ou 64x64px"
						aspectRatio="1:1 (quadrado)"
						preview={true}
					/>
					<p className="text-xs text-muted-foreground -mt-4">
						Ícone exibido na aba do navegador. Formato ICO, PNG ou SVG.
					</p>

					<div className="grid grid-cols-2 gap-4">
						<div>
							<label className="block text-sm font-medium mb-2">Cor Primária</label>
							<div className="flex gap-2">
								<input
									type="color"
									value={formData.primary_color}
									onChange={(e) => setFormData(prev => ({ ...prev, primary_color: e.target.value }))}
									className="w-16 h-10 rounded cursor-pointer"
								/>
								<input
									type="text"
									value={formData.primary_color}
									onChange={(e) => setFormData(prev => ({ ...prev, primary_color: e.target.value }))}
									className="flex-1 px-3 py-2 bg-background border border-border rounded-lg font-mono"
									placeholder="#e50914"
								/>
							</div>
							<p className="text-xs text-muted-foreground mt-1">
								Cor principal do tema (botões, links, destaques)
							</p>
						</div>

						<div>
							<label className="block text-sm font-medium mb-2">Cor de Fundo Geral</label>
							<div className="flex gap-2">
								<input
									type="color"
									value={formData.secondary_color}
									onChange={(e) => setFormData(prev => ({ ...prev, secondary_color: e.target.value }))}
									className="w-16 h-10 rounded cursor-pointer"
								/>
								<input
									type="text"
									value={formData.secondary_color}
									onChange={(e) => setFormData(prev => ({ ...prev, secondary_color: e.target.value }))}
									className="flex-1 px-3 py-2 bg-background border border-border rounded-lg font-mono"
									placeholder="#0d0d0d"
								/>
							</div>
							<p className="text-xs text-muted-foreground mt-1">
								Cor de fundo principal do site
							</p>
						</div>
					</div>

					<div className="grid grid-cols-2 gap-4">
						<div>
							<label className="block text-sm font-medium mb-2">Cor Fundo Header</label>
							<div className="flex gap-2">
								<input
									type="color"
									value={formData.header_bg_color}
									onChange={(e) => setFormData(prev => ({ ...prev, header_bg_color: e.target.value }))}
									className="w-16 h-10 rounded cursor-pointer"
								/>
								<input
									type="text"
									value={formData.header_bg_color}
									onChange={(e) => setFormData(prev => ({ ...prev, header_bg_color: e.target.value }))}
									className="flex-1 px-3 py-2 bg-background border border-border rounded-lg font-mono"
									placeholder="#141414"
								/>
							</div>
							<p className="text-xs text-muted-foreground mt-1">
								Cor de fundo do menu superior
							</p>
						</div>

						<div>
							<label className="block text-sm font-medium mb-2">Cor Fundo Footer</label>
							<div className="flex gap-2">
								<input
									type="color"
									value={formData.footer_bg_color}
									onChange={(e) => setFormData(prev => ({ ...prev, footer_bg_color: e.target.value }))}
									className="w-16 h-10 rounded cursor-pointer"
								/>
								<input
									type="text"
									value={formData.footer_bg_color}
									onChange={(e) => setFormData(prev => ({ ...prev, footer_bg_color: e.target.value }))}
									className="flex-1 px-3 py-2 bg-background border border-border rounded-lg font-mono"
									placeholder="#141414"
								/>
							</div>
							<p className="text-xs text-muted-foreground mt-1">
								Cor de fundo do rodapé
							</p>
						</div>
					</div>

					<div>
						<label className="block text-sm font-medium mb-2">Cor Fundo Carrossel Hero</label>
						<div className="flex gap-2">
							<input
								type="color"
								value={formData.hero_bg_color}
								onChange={(e) => setFormData(prev => ({ ...prev, hero_bg_color: e.target.value }))}
								className="w-16 h-10 rounded cursor-pointer"
							/>
							<input
								type="text"
								value={formData.hero_bg_color}
								onChange={(e) => setFormData(prev => ({ ...prev, hero_bg_color: e.target.value }))}
								className="flex-1 px-3 py-2 bg-background border border-border rounded-lg font-mono"
								placeholder="#0d0d0d"
							/>
						</div>
						<p className="text-xs text-muted-foreground mt-1">
							Cor de fundo do banner/carrossel principal (topo da página)
						</p>
					</div>

					{/* Text Colors Section */}
					<div className="pt-6 border-t border-border">
						<h2 className="text-xl font-bold mb-4">Cores de Texto</h2>
						<p className="text-sm text-muted-foreground mb-4">
							Configure as cores de texto para diferentes áreas do site.
						</p>
					</div>

					<div>
						<label className="block text-sm font-medium mb-2">Cor Texto Header</label>
						<div className="flex gap-2">
							<input
								type="color"
								value={formData.header_text_color}
								onChange={(e) => setFormData(prev => ({ ...prev, header_text_color: e.target.value }))}
								className="w-16 h-10 rounded cursor-pointer"
							/>
							<input
								type="text"
								value={formData.header_text_color}
								onChange={(e) => setFormData(prev => ({ ...prev, header_text_color: e.target.value }))}
								className="flex-1 px-3 py-2 bg-background border border-border rounded-lg font-mono"
								placeholder="#ffffff"
							/>
						</div>
						<p className="text-xs text-muted-foreground mt-1">
							Cor do texto no cabeçalho (menu, links)
						</p>
					</div>

					<div>
						<label className="block text-sm font-medium mb-2">Cor Texto Footer</label>
						<div className="flex gap-2">
							<input
								type="color"
								value={formData.footer_text_color}
								onChange={(e) => setFormData(prev => ({ ...prev, footer_text_color: e.target.value }))}
								className="w-16 h-10 rounded cursor-pointer"
							/>
							<input
								type="text"
								value={formData.footer_text_color}
								onChange={(e) => setFormData(prev => ({ ...prev, footer_text_color: e.target.value }))}
								className="flex-1 px-3 py-2 bg-background border border-border rounded-lg font-mono"
								placeholder="#ffffff"
							/>
						</div>
						<p className="text-xs text-muted-foreground mt-1">
							Cor do texto no rodapé
						</p>
					</div>

					<div>
						<label className="block text-sm font-medium mb-2">Cor Texto Geral</label>
						<div className="flex gap-2">
							<input
								type="color"
								value={formData.body_text_color}
								onChange={(e) => setFormData(prev => ({ ...prev, body_text_color: e.target.value }))}
								className="w-16 h-10 rounded cursor-pointer"
							/>
							<input
								type="text"
								value={formData.body_text_color}
								onChange={(e) => setFormData(prev => ({ ...prev, body_text_color: e.target.value }))}
								className="flex-1 px-3 py-2 bg-background border border-border rounded-lg font-mono"
								placeholder="#ffffff"
							/>
						</div>
						<p className="text-xs text-muted-foreground mt-1">
							Cor padrão do texto em todo o site (títulos, parágrafos, etc.)
						</p>
					</div>

					{/* Analytics Section */}
					<div className="pt-6 border-t border-border">
						<h2 className="text-xl font-bold mb-4">Analytics & Tracking</h2>
						<p className="text-sm text-muted-foreground mb-4">
							Configure ferramentas de análise e rastreamento de visitantes.
						</p>
						
						<div className="space-y-4">
							<div>
								<label className="block text-sm font-medium mb-2">Google Analytics ID</label>
								<input
									type="text"
									value={formData.google_analytics_id}
									onChange={(e) => setFormData(prev => ({ ...prev, google_analytics_id: e.target.value }))}
									className="w-full px-3 py-2 bg-background border border-border rounded-lg font-mono text-sm"
									placeholder="G-XXXXXXXXXX ou UA-XXXXXXXXX-X"
								/>
								<p className="text-xs text-muted-foreground mt-1">
									ID do Google Analytics 4 (GA4) ou Universal Analytics. Exemplo: G-XXXXXXXXXX
								</p>
							</div>

							<div>
								<label className="flex items-center gap-3 cursor-pointer">
									<input
										type="checkbox"
										checked={formData.allow_registration === 'true'}
										onChange={(e) => setFormData(prev => ({ ...prev, allow_registration: e.target.checked ? 'true' : 'false' }))}
										className="w-5 h-5 rounded border-border"
									/>
									<div>
										<span className="block text-sm font-medium">Permitir usuários criarem conta</span>
										<span className="block text-xs text-muted-foreground">
											Se desativado, apenas administradores poderão adicionar usuários
										</span>
									</div>
								</label>
							</div>
						</div>
					</div>

					{/* SEO Section */}
					<div className="pt-6 border-t border-border">
						<h2 className="text-xl font-bold mb-4">SEO & Meta Tags</h2>
						
						<div className="space-y-4">
							<div>
								<label className="block text-sm font-medium mb-2">Descrição do Site (Meta Description)</label>
								<textarea
									value={formData.site_description}
									onChange={(e) => setFormData(prev => ({ ...prev, site_description: e.target.value }))}
									className="w-full px-3 py-2 bg-background border border-border rounded-lg"
									rows={3}
									placeholder="Associação Latino Americana de OTT e Streaming..."
									maxLength={160}
								/>
								<p className="text-xs text-muted-foreground mt-1">
									Descrição padrão para SEO (máx. 160 caracteres). Aparece nos resultados de busca.
								</p>
							</div>

							<div>
								<label className="block text-sm font-medium mb-2">Palavras-chave (Keywords)</label>
								<input
									type="text"
									value={formData.site_keywords}
									onChange={(e) => setFormData(prev => ({ ...prev, site_keywords: e.target.value }))}
									className="w-full px-3 py-2 bg-background border border-border rounded-lg"
									placeholder="streaming, ott, vídeo, conteúdo digital"
								/>
								<p className="text-xs text-muted-foreground mt-1">
									Palavras-chave separadas por vírgula
								</p>
							</div>

							<FileUpload
								label="Imagem Open Graph (Compartilhamento Social)"
								accept="image/*"
								value={formData.og_image_url}
								onChange={(url) => setFormData(prev => ({ ...prev, og_image_url: url }))}
								onUpload={uploadFile}
								recommendedSize="1200x630px"
								aspectRatio="1.91:1"
								preview={true}
							/>
							<p className="text-xs text-muted-foreground -mt-4">
								Imagem exibida ao compartilhar o site no Facebook, LinkedIn, WhatsApp, etc.
							</p>

							<div>
								<label className="block text-sm font-medium mb-2">Twitter Handle</label>
								<input
									type="text"
									value={formData.twitter_handle}
									onChange={(e) => setFormData(prev => ({ ...prev, twitter_handle: e.target.value }))}
									className="w-full px-3 py-2 bg-background border border-border rounded-lg"
									placeholder="@abotts"
								/>
								<p className="text-xs text-muted-foreground mt-1">
									Usuário do Twitter/X (com @)
								</p>
							</div>
						</div>
					</div>

					{/* Organization Section */}
					<div className="pt-6 border-t border-border">
						<h2 className="text-xl font-bold mb-4">Informações da Organização</h2>
						
						<div className="space-y-4">
							<div>
								<label className="block text-sm font-medium mb-2">Nome da Organização</label>
								<input
									type="text"
									value={formData.organization_name}
									onChange={(e) => setFormData(prev => ({ ...prev, organization_name: e.target.value }))}
									className="w-full px-3 py-2 bg-background border border-border rounded-lg"
									placeholder="Abotts - Associação Latino Americana de OTT"
								/>
							</div>

							<div>
								<label className="block text-sm font-medium mb-2">URL da Organização</label>
								<input
									type="url"
									value={formData.organization_url}
									onChange={(e) => setFormData(prev => ({ ...prev, organization_url: e.target.value }))}
									className="w-full px-3 py-2 bg-background border border-border rounded-lg"
									placeholder="https://abotts.org"
								/>
							</div>

							<FileUpload
								label="Logo da Organização (Schema.org)"
								accept="image/*"
								value={formData.organization_logo}
								onChange={(url) => setFormData(prev => ({ ...prev, organization_logo: url }))}
								onUpload={uploadFile}
								recommendedSize="Quadrado (ex: 512x512px)"
								aspectRatio="1:1"
								preview={true}
							/>
							<p className="text-xs text-muted-foreground -mt-4">
								Logo para dados estruturados (Schema.org). Ajuda motores de busca a identificar sua organização.
							</p>
						</div>
					</div>

					{/* Contact Section */}
					<div className="pt-6 border-t border-border">
						<h2 className="text-xl font-bold mb-4">Contato</h2>
						
						<div className="grid grid-cols-2 gap-4">
							<div>
								<label className="block text-sm font-medium mb-2">Email</label>
								<input
									type="email"
									value={formData.contact_email}
									onChange={(e) => setFormData(prev => ({ ...prev, contact_email: e.target.value }))}
									className="w-full px-3 py-2 bg-background border border-border rounded-lg"
									placeholder="contato@abotts.org"
								/>
							</div>

							<div>
								<label className="block text-sm font-medium mb-2">Telefone</label>
								<input
									type="tel"
									value={formData.contact_phone}
									onChange={(e) => setFormData(prev => ({ ...prev, contact_phone: e.target.value }))}
									className="w-full px-3 py-2 bg-background border border-border rounded-lg"
									placeholder="+55 11 99999-9999"
								/>
							</div>
						</div>
					</div>

					{/* Footer Section */}
					<div className="pt-6 border-t border-border">
						<h2 className="text-xl font-bold mb-4">Rodapé (Footer)</h2>
						<p className="text-sm text-muted-foreground mb-4">
							Configure o título e descrição que aparecerão na seção "Sobre" do rodapé.
						</p>
						
						<div className="space-y-4">
							<div>
								<label className="block text-sm font-medium mb-2">Título do Footer</label>
								<input
									type="text"
									value={formData.footer_title}
									onChange={(e) => setFormData(prev => ({ ...prev, footer_title: e.target.value }))}
									className="w-full px-3 py-2 bg-background border border-border rounded-lg"
									placeholder="Ex: Abotts"
								/>
								<p className="text-xs text-muted-foreground mt-1">
									Se vazio, usará o nome do site
								</p>
							</div>

							<div>
								<label className="block text-sm font-medium mb-2">Descrição do Footer</label>
								<textarea
									value={formData.footer_description}
									onChange={(e) => setFormData(prev => ({ ...prev, footer_description: e.target.value }))}
									className="w-full px-3 py-2 bg-background border border-border rounded-lg"
									rows={3}
									placeholder="Ex: ABOTTS Associação Latino Americana de OTT e Streaming"
								/>
								<p className="text-xs text-muted-foreground mt-1">
									Se vazio, usará a descrição do site
								</p>
							</div>
						</div>
					</div>

					{/* Social Media Section */}
					<div className="pt-6 border-t border-border">
						<h2 className="text-xl font-bold mb-4">Redes Sociais</h2>
						
						<div className="grid grid-cols-2 gap-4">
							<div>
								<label className="block text-sm font-medium mb-2">Facebook</label>
								<input
									type="url"
									value={formData.social_facebook}
									onChange={(e) => setFormData(prev => ({ ...prev, social_facebook: e.target.value }))}
									className="w-full px-3 py-2 bg-background border border-border rounded-lg"
									placeholder="https://facebook.com/abotts"
								/>
							</div>

							<div>
								<label className="block text-sm font-medium mb-2">Instagram</label>
								<input
									type="url"
									value={formData.social_instagram}
									onChange={(e) => setFormData(prev => ({ ...prev, social_instagram: e.target.value }))}
									className="w-full px-3 py-2 bg-background border border-border rounded-lg"
									placeholder="https://instagram.com/abotts"
								/>
							</div>

							<div>
								<label className="block text-sm font-medium mb-2">LinkedIn</label>
								<input
									type="url"
									value={formData.social_linkedin}
									onChange={(e) => setFormData(prev => ({ ...prev, social_linkedin: e.target.value }))}
									className="w-full px-3 py-2 bg-background border border-border rounded-lg"
									placeholder="https://linkedin.com/company/abotts"
								/>
							</div>

							<div>
								<label className="block text-sm font-medium mb-2">YouTube</label>
								<input
									type="url"
									value={formData.social_youtube}
									onChange={(e) => setFormData(prev => ({ ...prev, social_youtube: e.target.value }))}
									className="w-full px-3 py-2 bg-background border border-border rounded-lg"
									placeholder="https://youtube.com/@abotts"
								/>
							</div>
						</div>
					</div>

					<div className="flex gap-4 pt-4 border-t border-border">
						<button
							onClick={handleSave}
							disabled={saveMutation.isPending}
							className="flex items-center gap-2 px-6 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 disabled:opacity-50"
						>
							<Save size={16} />
							{saveMutation.isPending ? 'Salvando...' : 'Salvar Configurações'}
						</button>
						<button
							onClick={async () => {
								if (confirm('Limpar cache do servidor? Isso forçará o carregamento de conteúdo atualizado para todos os usuários.')) {
									try {
										const token = localStorage.getItem('admin_token')
										const res = await fetch(`${API_URL}/cache/clear`, {
											method: 'POST',
											headers: {
												'Authorization': `Bearer ${token}`,
											},
										})
										if (res.ok) {
											// Também limpar cache local do Service Worker
											clearServiceWorkerCache()
											alert('Cache do servidor limpo com sucesso! Todos os usuários verão o conteúdo atualizado.')
										} else {
											const data = await res.json()
											alert(`Erro ao limpar cache: ${data.error || 'Erro desconhecido'}`)
										}
									} catch (error) {
										alert('Erro ao conectar com o servidor')
									}
								}
							}}
							className="flex items-center gap-2 px-6 py-2 bg-destructive text-destructive-foreground rounded-lg hover:bg-destructive/90"
						>
							<Trash2 size={16} />
							Limpar Cache
						</button>
					</div>
				</div>

				<div className="mt-8 p-4 bg-muted/50 rounded-lg">
					<h3 className="font-semibold mb-2">💡 Dicas:</h3>
					<ul className="text-sm text-muted-foreground space-y-1">
						<li>• A logo aparecerá no header do site substituindo o nome</li>
						<li>• Use PNG com fundo transparente para melhor resultado</li>
						<li>• A altura da logo é fixa em 40px, a largura se ajusta proporcionalmente</li>
						<li>• O favicon aparece na aba do navegador</li>
						<li>• As cores podem ser alteradas para personalizar o tema do site</li>
					</ul>
				</div>
			</div>
		</div>
	)
}
