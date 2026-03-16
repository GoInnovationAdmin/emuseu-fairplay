import { useRef, useEffect } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import ContentCard from './ContentCard'
import type { Content } from '../types'

interface ContentCarouselProps {
	title: string
	content: Content[]
	cardSize?: 'normal' | 'large'
	thumbFormat?: '16:9' | '9:16' | 'mini-16:9'
	autoScroll?: boolean
	isFeatured?: boolean
	categorySlug?: string
}

export default function ContentCarousel({ title, content, cardSize = 'normal', thumbFormat = '16:9', autoScroll = false, isFeatured = false, categorySlug }: ContentCarouselProps) {
	const scrollRef = useRef<HTMLDivElement>(null)
	const carouselRef = useRef<HTMLDivElement>(null)
	const autoScrollIntervalRef = useRef<NodeJS.Timeout | null>(null)

	// Auto-scroll effect
	useEffect(() => {
		if (!autoScroll || !scrollRef.current) return

		const scrollContainer = scrollRef.current
		const scrollAmount = 300 // pixels por scroll
		const scrollInterval = 3000 // ms entre scrolls

		autoScrollIntervalRef.current = setInterval(() => {
			if (!scrollContainer) return

			const maxScroll = scrollContainer.scrollWidth - scrollContainer.clientWidth
			const currentScroll = scrollContainer.scrollLeft

			// Se chegou ao final, volta para o início
			if (currentScroll >= maxScroll - 10) {
				scrollContainer.scrollTo({ left: 0, behavior: 'smooth' })
			} else {
				// Continua rolando para a direita
				scrollContainer.scrollBy({ left: scrollAmount, behavior: 'smooth' })
			}
		}, scrollInterval)

		return () => {
			if (autoScrollIntervalRef.current) {
				clearInterval(autoScrollIntervalRef.current)
			}
		}
	}, [autoScroll])

	const scroll = (direction: 'left' | 'right') => {
		if (scrollRef.current) {
			const scrollAmount = 400
			const newScrollLeft = scrollRef.current.scrollLeft + (direction === 'left' ? -scrollAmount : scrollAmount)
			scrollRef.current.scrollTo({ left: newScrollLeft, behavior: 'smooth' })
		}
	}

	if (!content || content.length === 0) {
		return null
	}

	return (
		<div ref={carouselRef} className="mb-8">
			{categorySlug ? (
				<Link to={`/category/${categorySlug}`} className="inline-block">
					<h2 className="text-2xl font-bold mb-4 px-4 hover:text-primary transition-colors">{title}</h2>
				</Link>
			) : (
				<h2 className="text-2xl font-bold mb-4 px-4">{title}</h2>
			)}
		
			<div className="relative group">
				<button
					onClick={() => scroll('left')}
					className="absolute left-0 top-1/2 -translate-y-1/2 z-20 bg-black/70 hover:bg-black/90 text-white p-3 rounded-r-lg opacity-80 hover:opacity-100 transition-all shadow-lg"
					aria-label="Scroll left"
				>
					<ChevronLeft size={28} />
				</button>

				<div 
					ref={scrollRef}
					className="flex gap-4 overflow-x-auto hide-scrollbar px-4 pb-2"
				>
					{content.map((item) => {
						// Usar thumbFormat do menu item para determinar o tamanho
						const isWideFormat = thumbFormat === '16:9' || thumbFormat === 'mini-16:9'
						const isMini = thumbFormat === 'mini-16:9'
				
						// Tamanho base: 200px portrait (9:16), 280px landscape (16:9), 140px mini (50% de 280px)
						// Se cardSize='large', aumenta 50%: 300px portrait, 420px landscape, 210px mini
						// Se isFeatured, reduz 20% no mobile: 240px portrait, 336px landscape, 168px mini
						let cardWidth = 'w-[200px]'
						if (isMini) {
							if (cardSize === 'large' && isFeatured) {
								cardWidth = 'w-[168px] md:w-[210px]'
							} else {
								cardWidth = cardSize === 'large' ? 'w-[210px]' : 'w-[140px]'
							}
						} else if (cardSize === 'large') {
							if (isFeatured) {
								cardWidth = isWideFormat ? 'w-[336px] md:w-[420px]' : 'w-[240px] md:w-[300px]'
							} else {
								cardWidth = isWideFormat ? 'w-[420px]' : 'w-[300px]'
							}
						} else {
							cardWidth = isWideFormat ? 'w-[280px]' : 'w-[200px]'
						}
					
						return (
							<div key={item.id} className={`flex-none ${cardWidth}`}>
								<ContentCard 
									content={item}
									thumbFormat={thumbFormat}
									carouselName={title}
								/>
							</div>
						)
					})}
				</div>

				<button
					onClick={() => scroll('right')}
					className="absolute right-0 top-1/2 -translate-y-1/2 z-20 bg-black/70 hover:bg-black/90 text-white p-3 rounded-l-lg opacity-80 hover:opacity-100 transition-all shadow-lg"
					aria-label="Scroll right"
				>
					<ChevronRight size={28} />
				</button>
			</div>
		</div>
	)
}
