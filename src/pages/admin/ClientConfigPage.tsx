import { useState, useEffect } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Save, Mail } from 'lucide-react'
import { API_URL } from '../../config/env'

export default function ClientConfigPage() {
	const queryClient = useQueryClient()
	const [formData, setFormData] = useState({
		conveythis_enabled: 'false',
		conveythis_api_key: '',
		gotranslator_enabled: 'false',
		gotranslator_api_key: '',
		allow_direct_upload: 'true',
		// Google OAuth
		google_oauth_enabled: 'false',
		google_client_id: '',
		google_client_secret: '',
		google_project_id: '',
		google_redirect_uri: '',
		google_js_origin: '',
		// Resend Email
		resend_api_key: '',
		resend_from_email: '',
		resend_from_name: '',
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
				conveythis_enabled: data.conveythis_enabled || 'false',
				conveythis_api_key: data.conveythis_api_key || '',
				gotranslator_enabled: data.gotranslator_enabled || 'false',
				gotranslator_api_key: data.gotranslator_api_key || '',
				allow_direct_upload: data.allow_direct_upload || 'true',
				// Google OAuth
				google_oauth_enabled: data.google_oauth_enabled || 'false',
				google_client_id: data.google_client_id || '',
				google_client_secret: data.google_client_secret || '',
				google_project_id: data.google_project_id || '',
				google_redirect_uri: data.google_redirect_uri || '',
				google_js_origin: data.google_js_origin || '',
				// Resend Email
				resend_api_key: data.resend_api_key || '',
				resend_from_email: data.resend_from_email || '',
				resend_from_name: data.resend_from_name || '',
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
					</div>
				</div>
			</div>
		)
	}

	return (
		<div className="p-8">
			<div className="max-w-4xl">
				<h1 className="text-3xl font-bold mb-2">Client Config</h1>
				<p className="text-muted-foreground mb-8">
					Configurações de integração e plugins do cliente (acesso restrito ao token master)
				</p>

				<div className="bg-card border border-border rounded-lg p-6 space-y-6">
					{/* Upload Settings */}
					<div>
						<h2 className="text-xl font-bold mb-4">Configurações de Upload</h2>
						
						<div className="space-y-4">
							<div className="p-4 bg-muted/30 rounded-lg">
								<div className="flex items-center gap-3 mb-3">
									<input
										type="checkbox"
										id="allow_direct_upload"
										checked={formData.allow_direct_upload === 'true'}
										onChange={(e) => setFormData(prev => ({ ...prev, allow_direct_upload: e.target.checked ? 'true' : 'false' }))}
										className="w-5 h-5 rounded border-border bg-background"
									/>
									<label htmlFor="allow_direct_upload" className="font-medium cursor-pointer">
										Permitir Upload de vídeo direto
									</label>
								</div>
								<p className="text-sm text-muted-foreground">
									Quando desativado, remove a opção de upload direto de vídeo nas seções de Conteúdo e Destaques Hero.
									Apenas vídeos do YouTube e Vimeo poderão ser adicionados.
								</p>
							</div>
						</div>
					</div>

					{/* Google OAuth Section */}
					<div className="pt-6 border-t border-border">
						<h2 className="text-xl font-bold mb-4">Login com Google</h2>
						
						<div className="space-y-4">
							<div className="p-4 bg-muted/30 rounded-lg">
								<div className="flex items-center gap-3 mb-3">
									<input
										type="checkbox"
										id="google_oauth_enabled"
										checked={formData.google_oauth_enabled === 'true'}
										onChange={(e) => setFormData(prev => ({ ...prev, google_oauth_enabled: e.target.checked ? 'true' : 'false' }))}
										className="w-5 h-5 rounded border-border bg-background"
									/>
									<label htmlFor="google_oauth_enabled" className="font-medium cursor-pointer">
										Usar login com Google
									</label>
								</div>
								<p className="text-sm text-muted-foreground mb-3">
									Permite que usuários façam login usando suas contas Google. Configure as credenciais em{' '}
									<a href="https://console.cloud.google.com/apis/credentials" target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">
										Google Cloud Console
									</a>
								</p>
								
								{formData.google_oauth_enabled === 'true' && (
									<div className="space-y-4 mt-4 pt-4 border-t border-border/50">
										{/* Client ID */}
										<div>
											<label className="block text-sm font-medium mb-2">Client ID *</label>
											<input
												type="text"
												value={formData.google_client_id}
												onChange={(e) => setFormData(prev => ({ ...prev, google_client_id: e.target.value }))}
												className="w-full px-3 py-2 bg-background border border-border rounded-lg font-mono text-sm"
												placeholder="123456789-xxxxx.apps.googleusercontent.com"
											/>
										</div>

										{/* Client Secret */}
										<div>
											<label className="block text-sm font-medium mb-2">Client Secret *</label>
											<input
												type="password"
												value={formData.google_client_secret}
												onChange={(e) => setFormData(prev => ({ ...prev, google_client_secret: e.target.value }))}
												className="w-full px-3 py-2 bg-background border border-border rounded-lg font-mono text-sm"
												placeholder="GOCSPX-xxxxx"
											/>
											<p className="text-xs text-muted-foreground mt-1">
												⚠️ Mantenha este valor em segredo
											</p>
										</div>

										{/* Project ID */}
										<div>
											<label className="block text-sm font-medium mb-2">Project ID</label>
											<input
												type="text"
												value={formData.google_project_id}
												onChange={(e) => setFormData(prev => ({ ...prev, google_project_id: e.target.value }))}
												className="w-full px-3 py-2 bg-background border border-border rounded-lg font-mono text-sm"
												placeholder="my-project-123456"
											/>
										</div>

										{/* JavaScript Origin */}
										<div>
											<label className="block text-sm font-medium mb-2">JavaScript Origin *</label>
											<input
												type="text"
												value={formData.google_js_origin}
												onChange={(e) => setFormData(prev => ({ ...prev, google_js_origin: e.target.value }))}
												className="w-full px-3 py-2 bg-background border border-border rounded-lg font-mono text-sm"
												placeholder="https://play.seudominio.com.br"
											/>
											<p className="text-xs text-muted-foreground mt-1">
												URL do seu site (sem barra no final)
											</p>
										</div>

										{/* Redirect URI */}
										<div>
											<label className="block text-sm font-medium mb-2">Redirect URI *</label>
											<input
												type="text"
												value={formData.google_redirect_uri}
												onChange={(e) => setFormData(prev => ({ ...prev, google_redirect_uri: e.target.value }))}
												className="w-full px-3 py-2 bg-background border border-border rounded-lg font-mono text-sm"
												placeholder="https://api.play.seudominio.com.br/api/auth/google/callback"
											/>
											<p className="text-xs text-muted-foreground mt-1">
												URL de callback da API (deve estar configurada no Google Console)
											</p>
										</div>

										<div className="p-3 bg-blue-500/10 border border-blue-500/30 rounded-lg">
											<p className="text-sm text-blue-400">
												<strong>Dica:</strong> No Google Cloud Console, adicione as mesmas URLs em "Origens JavaScript autorizadas" e "URIs de redirecionamento autorizados".
											</p>
										</div>
									</div>
								)}
							</div>
						</div>
					</div>

					{/* Resend Email Section */}
					<div className="pt-6 border-t border-border">
						<h2 className="text-xl font-bold mb-4 flex items-center gap-2">
							<Mail size={20} />
							Configuração de Email (Resend)
						</h2>
						
						<div className="space-y-4">
							<div className="p-4 bg-muted/30 rounded-lg">
								<p className="text-sm text-muted-foreground mb-4">
									Configure a API do Resend para envio de emails de verificação e recuperação de senha.
									Crie uma conta gratuita em{' '}
									<a href="https://resend.com" target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">
										resend.com
									</a>
								</p>
								
								<div className="space-y-4">
									{/* API Key */}
									<div>
										<label className="block text-sm font-medium mb-2">API Key do Resend *</label>
										<input
											type="password"
											value={formData.resend_api_key}
											onChange={(e) => setFormData(prev => ({ ...prev, resend_api_key: e.target.value }))}
											className="w-full px-3 py-2 bg-background border border-border rounded-lg font-mono text-sm"
											placeholder="re_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"
										/>
										<p className="text-xs text-muted-foreground mt-1">
											Encontre sua API Key em{' '}
											<a href="https://resend.com/api-keys" target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">
												resend.com/api-keys
											</a>
										</p>
									</div>

									{/* From Email */}
									<div>
										<label className="block text-sm font-medium mb-2">Email Remetente *</label>
										<input
											type="email"
											value={formData.resend_from_email}
											onChange={(e) => setFormData(prev => ({ ...prev, resend_from_email: e.target.value }))}
											className="w-full px-3 py-2 bg-background border border-border rounded-lg font-mono text-sm"
											placeholder="noreply@seudominio.com"
										/>
										<p className="text-xs text-muted-foreground mt-1">
											O domínio deve estar verificado no Resend. Use onboarding@resend.dev para testes.
										</p>
									</div>

									{/* From Name */}
									<div>
										<label className="block text-sm font-medium mb-2">Nome do Remetente</label>
										<input
											type="text"
											value={formData.resend_from_name}
											onChange={(e) => setFormData(prev => ({ ...prev, resend_from_name: e.target.value }))}
											className="w-full px-3 py-2 bg-background border border-border rounded-lg text-sm"
											placeholder="Nome do Site (deixe vazio para usar o nome do site)"
										/>
										<p className="text-xs text-muted-foreground mt-1">
											Nome que aparecerá como remetente dos emails. Se vazio, usará o nome do site.
										</p>
									</div>

									<div className="p-3 bg-amber-500/10 border border-amber-500/30 rounded-lg">
										<p className="text-sm text-amber-400">
											<strong>⚠️ Importante:</strong> Sem configurar o Resend, os emails de verificação e recuperação de senha não serão enviados.
										</p>
									</div>
								</div>
							</div>
						</div>
					</div>

					{/* Traduções Section */}
					<div className="pt-6 border-t border-border">
						<h2 className="text-xl font-bold mb-4">Traduções</h2>
						
						<p className="text-sm text-muted-foreground mb-4">
							Escolha um serviço de tradução automática para o site. Apenas um pode estar ativo por vez.
						</p>
						
						<div className="space-y-4">
							{/* ConveyThis */}
							<div className={`p-4 rounded-lg ${formData.conveythis_enabled === 'true' ? 'bg-primary/10 border border-primary/30' : 'bg-muted/30'}`}>
								<div className="flex items-center gap-3 mb-3">
									<input
										type="checkbox"
										id="conveythis_enabled"
										checked={formData.conveythis_enabled === 'true'}
										onChange={(e) => {
											if (e.target.checked) {
												setFormData(prev => ({ 
													...prev, 
													conveythis_enabled: 'true',
													gotranslator_enabled: 'false'
												}))
											} else {
												setFormData(prev => ({ ...prev, conveythis_enabled: 'false' }))
											}
										}}
										className="w-5 h-5 rounded border-border bg-background"
									/>
									<label htmlFor="conveythis_enabled" className="font-medium cursor-pointer">
										ConveyThis
									</label>
								</div>
								<p className="text-sm text-muted-foreground mb-3">
									Plugin de tradução automática. Necessário ter uma conta em{' '}
									<a href="https://www.conveythis.com" target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">
										conveythis.com
									</a>
								</p>
								
								{formData.conveythis_enabled === 'true' && (
									<div>
										<label className="block text-sm font-medium mb-2">API Key do ConveyThis *</label>
										<input
											type="text"
											value={formData.conveythis_api_key}
											onChange={(e) => setFormData(prev => ({ ...prev, conveythis_api_key: e.target.value }))}
											className="w-full px-3 py-2 bg-background border border-border rounded-lg font-mono text-sm"
											placeholder="pub_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"
										/>
										<p className="text-xs text-muted-foreground mt-1">
											Encontre sua API Key no painel do ConveyThis em Settings → API Key
										</p>
									</div>
								)}
							</div>

							{/* Go Translator */}
							<div className={`p-4 rounded-lg ${formData.gotranslator_enabled === 'true' ? 'bg-primary/10 border border-primary/30' : 'bg-muted/30'}`}>
								<div className="flex items-center gap-3 mb-3">
									<input
										type="checkbox"
										id="gotranslator_enabled"
										checked={formData.gotranslator_enabled === 'true'}
										onChange={(e) => {
											if (e.target.checked) {
												setFormData(prev => ({ 
													...prev, 
													gotranslator_enabled: 'true',
													conveythis_enabled: 'false'
												}))
											} else {
												setFormData(prev => ({ ...prev, gotranslator_enabled: 'false' }))
											}
										}}
										className="w-5 h-5 rounded border-border bg-background"
									/>
									<label htmlFor="gotranslator_enabled" className="font-medium cursor-pointer">
										Tradução nativa Go Translator
									</label>
								</div>
								<p className="text-sm text-muted-foreground mb-3">
									Serviço de tradução nativo da Go Innovation.
								</p>
								
								{formData.gotranslator_enabled === 'true' && (
									<div>
										<label className="block text-sm font-medium mb-2">API Key do Go Translator *</label>
										<input
											type="text"
											value={formData.gotranslator_api_key}
											onChange={(e) => setFormData(prev => ({ ...prev, gotranslator_api_key: e.target.value }))}
											className="w-full px-3 py-2 bg-background border border-border rounded-lg font-mono text-sm"
											placeholder="sua-api-key-aqui"
										/>
										<p className="text-xs text-muted-foreground mt-1">
											Entre em contato com a Go Innovation para obter sua API Key
										</p>
									</div>
								)}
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
					</div>
				</div>

				<div className="mt-8 p-4 bg-muted/50 rounded-lg">
					<h3 className="font-semibold mb-2">ℹ️ Sobre esta seção:</h3>
					<ul className="text-sm text-muted-foreground space-y-1">
						<li>• Esta seção é visível apenas para usuários com acesso via token master</li>
						<li>• Configure integrações de terceiros e plugins do cliente aqui</li>
						<li>• Alterações afetam diretamente o comportamento do site no frontend</li>
					</ul>
				</div>
			</div>
		</div>
	)
}
