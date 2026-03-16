import { useState, useRef, useEffect, Suspense } from 'react'
import type { VideoProject } from '../domain'
import Avatar3D from './Avatar3D'

type Message = {
	id: string
	role: 'user' | 'assistant'
	content: string
	videos?: VideoProject[]
}

const mockVideos: VideoProject[] = [
	{
		id: 'search-01',
		title: 'Fair Play na Maratona de Boston',
		org: 'Comite Fair Play',
		summary: 'Corredores ajudam competidor exausto a cruzar a linha de chegada.',
		tags: ['corrida', 'maratona', 'fairplay'],
		thumbnailURL: 'https://img.youtube.com/vi/helXtzTVGiQ/hqdefault.jpg',
		source: {
			kind: 'youtube',
			embedURL: 'https://www.youtube-nocookie.com/embed/helXtzTVGiQ',
		},
	},
	{
		id: 'search-02',
		title: 'Respeito entre Rivais',
		org: 'Comite Fair Play',
		summary: 'Atleta para de correr para ajudar adversario que caiu.',
		tags: ['atletismo', 'respeito', 'fairplay'],
		thumbnailURL: 'https://img.youtube.com/vi/8ohw7lOm9Sw/hqdefault.jpg',
		source: {
			kind: 'youtube',
			embedURL: 'https://www.youtube-nocookie.com/embed/8ohw7lOm9Sw',
		},
	},
]

type Props = {
	onPlay: (video: VideoProject) => void
}

export default function ChatWidget({ onPlay }: Props) {
	const [isOpen, setIsOpen] = useState(false)
	const [messages, setMessages] = useState<Message[]>([
		{
			id: 'welcome',
			role: 'assistant',
			content: 'Ola! Sou o assistente do Comite Fair Play. Pergunte sobre casos de fairplay no esporte!',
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

	const handleSubmit = (e: React.FormEvent) => {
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

		setTimeout(() => {
			const responseText = `Encontrei ${mockVideos.length} videos sobre "${input}":`
			const assistantMessage: Message = {
				id: `assistant-${Date.now()}`,
				role: 'assistant',
				content: responseText,
				videos: mockVideos,
			}
			setMessages((prev) => [...prev, assistantMessage])
			setIsLoading(false)
			setIsSpeaking(true)
			setTimeout(() => setIsSpeaking(false), 3000)
		}, 1500)
	}

	return (
		<>
			{!isOpen && (
				<button
					className='ChatWidgetButton'
					onClick={() => setIsOpen(true)}
					aria-label='Abrir chat'
				>
					<svg width='24' height='24' viewBox='0 0 24 24' fill='none' stroke='currentColor' strokeWidth='2'>
						<path d='M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z' />
					</svg>
					<span>Pergunte a IA</span>
				</button>
			)}

			{isOpen && (
				<div className='ChatWidgetPanel'>
					<div className='ChatWidgetHeader'>
						<div className='ChatWidgetHeaderTitle'>
							<svg width='18' height='18' viewBox='0 0 24 24' fill='none' stroke='currentColor' strokeWidth='2'>
								<path d='M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z' />
							</svg>
							<span>Assistente Fair Play</span>
						</div>
						<button
							className='ChatWidgetClose'
							onClick={() => setIsOpen(false)}
							aria-label='Fechar chat'
						>
							×
						</button>
					</div>

					<div className='ChatWidgetAvatar'>
						<Suspense fallback={
							<div style={{ height: 140, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(0,0,0,0.2)', borderRadius: 12 }}>
								<span style={{ color: 'rgba(255,255,255,0.6)' }}>Carregando avatar...</span>
							</div>
						}>
							<Avatar3D isSpeaking={isSpeaking} isThinking={isLoading} isWaving={isWaving} />
						</Suspense>
					</div>

					<div className='ChatWidgetMessages'>
						{messages.map((msg) => (
							<div key={msg.id} className={`ChatMessage ChatMessage--${msg.role}`}>
								<div className='ChatMessageContent'>{msg.content}</div>
								{msg.videos && (
									<div className='ChatVideoResults'>
										{msg.videos.map((video) => (
											<button
												key={video.id}
												type='button'
												onClick={() => onPlay(video)}
												className='ChatVideoCard'
											>
												<img
													src={video.thumbnailURL}
													alt={video.title}
													className='ChatVideoThumb'
												/>
												<div className='ChatVideoInfo'>
													<div className='ChatVideoTitle'>{video.title}</div>
													<div className='ChatVideoSummary'>{video.summary}</div>
												</div>
											</button>
										))}
									</div>
								)}
							</div>
						))}
						{isLoading && (
							<div className='ChatMessage ChatMessage--assistant'>
								<div className='ChatMessageContent ChatMessageLoading'>
									<span></span>
									<span></span>
									<span></span>
								</div>
							</div>
						)}
						<div ref={messagesEndRef} />
					</div>

					<form className='ChatWidgetInput' onSubmit={handleSubmit}>
						<input
							type='text'
							value={input}
							onChange={(e) => setInput(e.target.value)}
							placeholder='Ex: fairplay em corrida de rua...'
							disabled={isLoading}
						/>
						<button type='submit' disabled={isLoading || !input.trim()}>
							<svg width='18' height='18' viewBox='0 0 24 24' fill='none' stroke='currentColor' strokeWidth='2'>
								<line x1='22' y1='2' x2='11' y2='13' />
								<polygon points='22 2 15 22 11 13 2 9 22 2' />
							</svg>
						</button>
					</form>
				</div>
			)}
		</>
	)
}
