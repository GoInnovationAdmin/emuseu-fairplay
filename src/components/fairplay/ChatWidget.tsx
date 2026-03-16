import { useState, useRef, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import Avatar2D from './Avatar2D'
import { API_URL } from '../../config/env'
import './ChatWidget.css'

type ContentResult = {
	id: number
	title: string
	slug: string
	description?: string
	thumbnail_url?: string
	country?: string
}

type Message = {
	id: string
	role: 'user' | 'assistant'
	content: string
	results?: ContentResult[]
}

// ============ NLP SIMPLES + MAPEAMENTO DE ALIASES ============

// Stopwords em português para remover
const STOPWORDS = new Set([
	'me', 'moste', 'mostre', 'mostrar', 'quero', 'ver', 'videos', 'video', 'vídeos', 'vídeo',
	'de', 'do', 'da', 'dos', 'das', 'no', 'na', 'nos', 'nas', 'em', 'um', 'uma', 'uns', 'umas',
	'o', 'a', 'os', 'as', 'e', 'ou', 'que', 'para', 'por', 'com', 'sobre', 'como',
	'eu', 'voce', 'você', 'ele', 'ela', 'nos', 'eles', 'elas',
	'meu', 'minha', 'seu', 'sua', 'nosso', 'nossa',
	'esse', 'essa', 'este', 'esta', 'isso', 'isto', 'aquele', 'aquela',
	'tem', 'ter', 'tenho', 'tinha', 'temos', 'têm',
	'ser', 'sou', 'é', 'são', 'foi', 'eram', 'será',
	'estar', 'estou', 'está', 'estão', 'estava',
	'fazer', 'faz', 'fez', 'faça',
	'ir', 'vou', 'vai', 'vamos', 'foram',
	'algum', 'alguma', 'alguns', 'algumas', 'todo', 'toda', 'todos', 'todas',
	'muito', 'muita', 'muitos', 'muitas', 'pouco', 'poucos',
	'mais', 'menos', 'bem', 'mal', 'já', 'ainda', 'sempre', 'nunca',
	'aqui', 'ali', 'lá', 'onde', 'quando', 'porque', 'porquê',
	'sim', 'não', 'nao', 'talvez', 'ok', 'okay',
	'oi', 'olá', 'ola', 'obrigado', 'obrigada', 'por favor', 'pfv',
	'buscar', 'busque', 'encontrar', 'encontre', 'procurar', 'procure', 'pesquisar', 'pesquise',
	'gostaria', 'queria', 'preciso', 'pode', 'poderia', 'consegue',
])

// Mapeamento de aliases para países (normalizado para o valor no banco)
const COUNTRY_ALIASES: Record<string, string> = {
	// Estados Unidos
	'estados unidos': 'USA',
	'estadosunidos': 'USA',
	'eua': 'USA',
	'usa': 'USA',
	'america': 'USA',
	'américas': 'USA',
	'americano': 'USA',
	'americanos': 'USA',
	'united states': 'USA',
	
	// Brasil
	'brasil': 'Brasil',
	'brazil': 'Brasil',
	'brasileiro': 'Brasil',
	'brasileiros': 'Brasil',
	'br': 'Brasil',
	
	// Argentina
	'argentina': 'Argentina',
	'argentino': 'Argentina',
	'argentinos': 'Argentina',
	
	// Portugal
	'portugal': 'Portugal',
	'portugues': 'Portugal',
	'português': 'Portugal',
	'portugueses': 'Portugal',
	
	// Espanha
	'espanha': 'Espanha',
	'spain': 'Espanha',
	'espanhol': 'Espanha',
	'espanhois': 'Espanha',
	
	// Alemanha
	'alemanha': 'Alemanha',
	'germany': 'Alemanha',
	'alemao': 'Alemanha',
	'alemão': 'Alemanha',
	'alemaes': 'Alemanha',
	'alemães': 'Alemanha',
	
	// França
	'franca': 'Franca',
	'frança': 'Franca',
	'france': 'Franca',
	'frances': 'Franca',
	'francês': 'Franca',
	'franceses': 'Franca',
	
	// Itália
	'italia': 'Italia',
	'itália': 'Italia',
	'italy': 'Italia',
	'italiano': 'Italia',
	'italianos': 'Italia',
	
	// Inglaterra/UK
	'inglaterra': 'Inglaterra',
	'england': 'Inglaterra',
	'uk': 'Inglaterra',
	'reino unido': 'Inglaterra',
	'reinounido': 'Inglaterra',
	'ingles': 'Inglaterra',
	'inglês': 'Inglaterra',
	'ingleses': 'Inglaterra',
	'british': 'Inglaterra',
	'britanico': 'Inglaterra',
	'britânico': 'Inglaterra',
	
	// Japão
	'japao': 'Japao',
	'japão': 'Japao',
	'japan': 'Japao',
	'japones': 'Japao',
	'japonês': 'Japao',
	'japoneses': 'Japao',
	
	// China
	'china': 'China',
	'chines': 'China',
	'chinês': 'China',
	'chineses': 'China',
	
	// Coreia do Sul
	'coreia': 'Coreia do Sul',
	'coreia do sul': 'Coreia do Sul',
	'coreiadosul': 'Coreia do Sul',
	'south korea': 'Coreia do Sul',
	'korea': 'Coreia do Sul',
	'coreano': 'Coreia do Sul',
	'coreanos': 'Coreia do Sul',
	
	// Austrália
	'australia': 'Australia',
	'austrália': 'Australia',
	'australiano': 'Australia',
	'australianos': 'Australia',
	
	// México
	'mexico': 'Mexico',
	'méxico': 'Mexico',
	'mexicano': 'Mexico',
	'mexicanos': 'Mexico',
	
	// Chile
	'chile': 'Chile',
	'chileno': 'Chile',
	'chilenos': 'Chile',
	
	// Canadá
	'canada': 'Canada',
	'canadá': 'Canada',
	'canadense': 'Canada',
	'canadenses': 'Canada',
	
	// Índia
	'india': 'India',
	'índia': 'India',
	'indiano': 'India',
	'indianos': 'India',
	
	// Nigéria
	'nigeria': 'Nigeria',
	'nigéria': 'Nigeria',
	'nigeriano': 'Nigeria',
	'nigerianos': 'Nigeria',
	
	// África do Sul
	'africa do sul': 'Africa do Sul',
	'áfricadosul': 'Africa do Sul',
	'south africa': 'Africa do Sul',
	'sul africano': 'Africa do Sul',
	
	// Egito
	'egito': 'Egito',
	'egypt': 'Egito',
	'egipcio': 'Egito',
	'egípcio': 'Egito',
	
	// Nova Zelândia
	'nova zelandia': 'Nova Zelandia',
	'novazelandia': 'Nova Zelandia',
	'new zealand': 'Nova Zelandia',
	'neozelandês': 'Nova Zelandia',
	
	// Indonésia
	'indonesia': 'Indonesia',
	'indonésia': 'Indonesia',
	'indonesio': 'Indonesia',
}

// Termos relacionados a esporte/fairplay para busca
const SPORT_TERMS = new Set([
	'fairplay', 'fair play', 'fair-play', 'esporte', 'esportes', 'sport', 'sports',
	'futebol', 'football', 'soccer', 'basquete', 'basketball', 'volei', 'vôlei', 'volleyball',
	'tenis', 'tênis', 'tennis', 'natacao', 'natação', 'swimming', 'atletismo', 'athletics',
	'olimpiadas', 'olimpíadas', 'olympics', 'copa', 'mundial', 'world cup',
	'jogador', 'jogadores', 'atleta', 'atletas', 'time', 'equipe', 'selecao', 'seleção',
	'gol', 'vitoria', 'vitória', 'derrota', 'empate', 'campeonato', 'torneio',
	'respeito', 'honestidade', 'ética', 'etica', 'esportividade', 'competicao', 'competição',
])

type ParsedQuery = {
	country: string | null
	searchTerms: string[]
	originalInput: string
}

function parseUserInput(input: string): ParsedQuery {
	const originalInput = input
	const normalized = input.toLowerCase().trim()
	
	// Remover acentos para comparação
	const removeAccents = (str: string) => str.normalize('NFD').replace(/[\u0300-\u036f]/g, '')
	const normalizedNoAccents = removeAccents(normalized)
	
	let detectedCountry: string | null = null
	let remainingText = normalized
	
	// 1. Tentar encontrar país por aliases (do maior para o menor para pegar "estados unidos" antes de "unidos")
	const sortedAliases = Object.keys(COUNTRY_ALIASES).sort((a, b) => b.length - a.length)
	
	for (const alias of sortedAliases) {
		const aliasNoAccents = removeAccents(alias)
		if (normalizedNoAccents.includes(aliasNoAccents) || normalized.includes(alias)) {
			detectedCountry = COUNTRY_ALIASES[alias]
			// Remover o alias do texto para não duplicar na busca
			remainingText = normalized.replace(new RegExp(alias, 'gi'), ' ')
			break
		}
	}
	
	// 2. Tokenizar e remover stopwords
	const tokens = remainingText
		.split(/\s+/)
		.map(t => t.replace(/[.,!?;:'"()[\]{}]/g, '').trim())
		.filter(t => t.length > 1 && !STOPWORDS.has(t.toLowerCase()))
	
	// 3. Filtrar termos relevantes (esporte/fairplay)
	const relevantTerms = tokens.filter(t => {
		const tLower = t.toLowerCase()
		const tNoAccents = removeAccents(tLower)
		return SPORT_TERMS.has(tLower) || SPORT_TERMS.has(tNoAccents) || t.length > 3
	})
	
	return {
		country: detectedCountry,
		searchTerms: relevantTerms,
		originalInput,
	}
}

export function ChatButton({ onClick }: { onClick: () => void }) {
	return (
		<button
			className="fairplay-chat-button-inline"
			onClick={onClick}
			aria-label="Abrir chat"
		>
			<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
				<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
			</svg>
			<span>Pergunte à IA</span>
		</button>
	)
}

type ChatWidgetProps = {
	isOpen?: boolean
	onClose?: () => void
}

export default function ChatWidget({ isOpen: externalIsOpen, onClose }: ChatWidgetProps = {}) {
	const navigate = useNavigate()
	const [internalIsOpen, setInternalIsOpen] = useState(false)
	const isOpen = externalIsOpen !== undefined ? externalIsOpen : internalIsOpen
	const setIsOpen = onClose ? (open: boolean) => { if (!open) onClose() } : setInternalIsOpen
	const [messages, setMessages] = useState<Message[]>([
		{
			id: 'welcome',
			role: 'assistant',
			content: 'Olá! Sou o assistente do Fair Play. Pergunte sobre vídeos de fairplay no esporte ou digite o nome de um país!',
		},
	])
	const [input, setInput] = useState('')
	const [isLoading, setIsLoading] = useState(false)
	const [isSpeaking, setIsSpeaking] = useState(false)
	const [isWaving, setIsWaving] = useState(false)
	const messagesEndRef = useRef<HTMLDivElement>(null)
	const waveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

	useEffect(() => {
		if (!isOpen) return
		setIsWaving(true)
		if (waveTimerRef.current) clearTimeout(waveTimerRef.current)
		waveTimerRef.current = setTimeout(() => {
			setIsWaving(false)
			waveTimerRef.current = null
		}, 2500)
		return () => {
			if (waveTimerRef.current) clearTimeout(waveTimerRef.current)
			waveTimerRef.current = null
		}
	}, [isOpen])

	const scrollToBottom = () => {
		messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
	}

	useEffect(() => {
		scrollToBottom()
	}, [messages])

	const handleSubmit = async (e: React.FormEvent) => {
		e.preventDefault()
		if (!input.trim() || isLoading) return

		const userMessage: Message = {
			id: `user-${Date.now()}`,
			role: 'user',
			content: input,
		}

		setMessages((prev) => [...prev, userMessage])
		setInput('')
		setIsLoading(true)

		try {
			// Processar input com NLP simples
			const parsed = parseUserInput(input)
			
			// Construir URL de busca baseada no parsing
			const params = new URLSearchParams()
			params.set('limit', '5')
			
			if (parsed.country) {
				params.set('country', parsed.country)
			}
			
			if (parsed.searchTerms.length > 0) {
				params.set('q', parsed.searchTerms.join(' '))
			} else if (!parsed.country) {
				// Se não encontrou país nem termos, usar input original
				params.set('q', input)
			}
			
			// Buscar no endpoint de search do eMuseu
			const res = await fetch(`${API_URL}/content/search?${params.toString()}`)
			const json = await res.json()
			
			const results = json.data || []
			
			// Gerar resposta mais inteligente
			let responseText = ''
			if (results.length > 0) {
				if (parsed.country && parsed.searchTerms.length > 0) {
					responseText = `Encontrei ${results.length} vídeo${results.length > 1 ? 's' : ''} sobre "${parsed.searchTerms.join(' ')}" de ${parsed.country}:`
				} else if (parsed.country) {
					responseText = `Encontrei ${results.length} vídeo${results.length > 1 ? 's' : ''} de ${parsed.country}:`
				} else if (parsed.searchTerms.length > 0) {
					responseText = `Encontrei ${results.length} vídeo${results.length > 1 ? 's' : ''} sobre "${parsed.searchTerms.join(' ')}":`
				} else {
					responseText = `Encontrei ${results.length} vídeo${results.length > 1 ? 's' : ''}:`
				}
			} else {
				if (parsed.country) {
					responseText = `Não encontrei vídeos de ${parsed.country}${parsed.searchTerms.length > 0 ? ` sobre "${parsed.searchTerms.join(' ')}"` : ''}. Tente outro país ou termo.`
				} else {
					responseText = `Não encontrei vídeos sobre sua busca. Tente buscar por um país (Brasil, Argentina, USA) ou termos como "fairplay", "futebol".`
				}
			}

			const assistantMessage: Message = {
				id: `assistant-${Date.now()}`,
				role: 'assistant',
				content: responseText,
				results: results.length > 0 ? results : undefined,
			}
			setMessages((prev) => [...prev, assistantMessage])
			setIsSpeaking(true)
			setTimeout(() => setIsSpeaking(false), 3000)
		} catch (error) {
			const errorMessage: Message = {
				id: `assistant-${Date.now()}`,
				role: 'assistant',
				content: 'Desculpe, ocorreu um erro ao buscar. Tente novamente.',
			}
			setMessages((prev) => [...prev, errorMessage])
		} finally {
			setIsLoading(false)
		}
	}

	const handleVideoClick = (content: ContentResult) => {
		navigate(`/watch/${content.slug}`)
		setIsOpen(false)
	}

	return (
		<>
			{isOpen && (
				<div className="fairplay-chat-panel">
					<div className="fairplay-chat-header">
						<div className="fairplay-chat-header-title">
							<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
								<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
							</svg>
							<span>Assistente Fair Play</span>
						</div>
						<button
							className="fairplay-chat-close"
							onClick={() => setIsOpen(false)}
							aria-label="Fechar chat"
						>
							×
						</button>
					</div>

					<div className="fairplay-chat-avatar">
						<Avatar2D isSpeaking={isSpeaking} isThinking={isLoading} isWaving={isWaving} />
					</div>

					<div className="fairplay-chat-messages">
						{messages.map((msg) => (
							<div key={msg.id} className={`fairplay-chat-message fairplay-chat-message--${msg.role}`}>
								<div className="fairplay-chat-message-content">{msg.content}</div>
								{msg.results && (
									<div className="fairplay-chat-results">
										{msg.results.map((content) => (
											<button
												key={content.id}
												type="button"
												onClick={() => handleVideoClick(content)}
												className="fairplay-chat-video-card"
											>
												{content.thumbnail_url && (
													<img
														src={content.thumbnail_url}
														alt={content.title}
														className="fairplay-chat-video-thumb"
													/>
												)}
												<div className="fairplay-chat-video-info">
													<div className="fairplay-chat-video-title">{content.title}</div>
													{content.country && (
														<div className="fairplay-chat-video-country">📍 {content.country}</div>
													)}
													{content.description && (
														<div className="fairplay-chat-video-desc">{content.description}</div>
													)}
												</div>
											</button>
										))}
									</div>
								)}
							</div>
						))}
						{isLoading && (
							<div className="fairplay-chat-message fairplay-chat-message--assistant">
								<div className="fairplay-chat-message-content fairplay-chat-loading">
									<span></span>
									<span></span>
									<span></span>
								</div>
							</div>
						)}
						<div ref={messagesEndRef} />
					</div>

					<form className="fairplay-chat-input" onSubmit={handleSubmit}>
						<input
							type="text"
							value={input}
							onChange={(e) => setInput(e.target.value)}
							placeholder="Ex: fairplay no Brasil..."
							disabled={isLoading}
						/>
						<button type="submit" disabled={isLoading || !input.trim()}>
							<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
								<line x1="22" y1="2" x2="11" y2="13" />
								<polygon points="22 2 15 22 11 13 2 9 22 2" />
							</svg>
						</button>
					</form>
				</div>
			)}
		</>
	)
}
