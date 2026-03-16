import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Play, Info, ChevronLeft, ChevronRight } from 'lucide-react'
import SmartLink from './SmartLink'
import type { Banner } from '../types'

interface HeroBannerProps {
	banners: Banner[]
}

export default function HeroBanner({ banners }: HeroBannerProps) {
	const [currentIndex, setCurrentIndex] = useState(0)

	useEffect(() => {
		if (banners.length <= 1) return

		const interval = setInterval(() => {
			setCurrentIndex((prev) => (prev + 1) % banners.length)
		}, 5000)

		return () => clearInterval(interval)
	}, [banners.length])

	const goToSlide = (index: number) => {
		setCurrentIndex(index)
	}

	const goToPrevious = () => {
		setCurrentIndex((prev) => (prev - 1 + banners.length) % banners.length)
	}

	const goToNext = () => {
		setCurrentIndex((prev) => (prev + 1) % banners.length)
	}

	if (!banners || banners.length === 0) {
		return (
			<div className="relative h-[70vh] flex items-center justify-center" style={{ background: 'linear-gradient(to right, hsl(var(--hero-bg)), hsl(var(--hero-bg)))' }}>
				<div className="text-center">
					<h1 className="text-5xl md:text-7xl font-bold mb-4">Carregando...</h1>
				</div>
			</div>
		)
	}

	const currentBanner = banners[currentIndex]

	return (
		<div className="relative h-[70vh] overflow-hidden">
			{/* Banner Image */}
			<div className="absolute inset-0">
				{currentBanner.image_url ? (
					<img 
						src={currentBanner.image_url} 
						alt={currentBanner.title}
						loading="eager"
						decoding="async"
						className="w-full h-full object-cover transition-all duration-500"
						style={{ filter: 'blur(20px)' }}
						onLoad={(e) => {
							e.currentTarget.style.filter = 'blur(0)'
						}}
					/>
				) : (
					<div className="w-full h-full" style={{ background: 'hsl(var(--hero-bg))' }} />
				)}
				<div className="absolute inset-0" style={{ background: 'linear-gradient(to top, hsl(var(--background)), hsl(var(--background) / 0.5), transparent)' }} />
				<div className="absolute inset-0" style={{ background: 'linear-gradient(to right, hsl(var(--background) / 0.8), transparent, transparent)' }} />
			</div>

			{/* Content */}
			<div className="relative h-full container mx-auto px-4 flex items-center">
				<div className="max-w-2xl">
					<h1 className="text-4xl md:text-6xl font-bold mb-4">
						{currentBanner.title}
					</h1>
					{currentBanner.subtitle && (
						<p className="text-lg md:text-xl text-foreground/80 mb-8">
							{currentBanner.subtitle}
						</p>
					)}
					
					<div className="flex gap-4">
						{currentBanner.link_type === 'content' && currentBanner.link_id && (
							<Link
								to={`/watch/${currentBanner.link_id}`}
								className="flex items-center gap-2 bg-primary hover:bg-primary/90 text-primary-foreground px-8 py-3 rounded-lg font-semibold transition"
							>
								<Play size={20} fill="currentColor" />
								Assistir
							</Link>
						)}
						{currentBanner.link_type === 'external' && currentBanner.link_url && (
							<SmartLink
								href={currentBanner.link_url}
								className="flex items-center gap-2 bg-primary hover:bg-primary/90 text-primary-foreground px-8 py-3 rounded-lg font-semibold transition"
							>
								<Play size={20} fill="currentColor" />
								Assistir
							</SmartLink>
						)}
						<button className="flex items-center gap-2 bg-secondary hover:bg-secondary/80 text-secondary-foreground px-8 py-3 rounded-lg font-semibold transition">
							<Info size={20} />
							Mais Informações
						</button>
					</div>
				</div>
			</div>

			{/* Navigation */}
			{banners.length > 1 && (
				<>
					<button
						onClick={goToPrevious}
						className="absolute left-4 top-1/2 -translate-y-1/2 bg-black/50 hover:bg-black/70 text-white p-2 rounded-full transition"
						aria-label="Previous banner"
					>
						<ChevronLeft size={24} />
					</button>
					<button
						onClick={goToNext}
						className="absolute right-4 top-1/2 -translate-y-1/2 bg-black/50 hover:bg-black/70 text-white p-2 rounded-full transition"
						aria-label="Next banner"
					>
						<ChevronRight size={24} />
					</button>

					{/* Dots */}
					<div className="absolute bottom-8 left-1/2 -translate-x-1/2 flex gap-2">
						{banners.map((_, index) => (
							<button
								key={index}
								onClick={() => goToSlide(index)}
								className={`w-2 h-2 rounded-full transition ${
									index === currentIndex ? 'bg-primary w-8' : 'bg-white/50'
								}`}
								aria-label={`Go to slide ${index + 1}`}
							/>
						))}
					</div>
				</>
			)}
		</div>
	)
}
