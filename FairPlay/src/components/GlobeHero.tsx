import type { Country, CountryID } from '../domain'
import { useEffect, useRef, useCallback, useState } from 'react'
import Globe from 'react-globe.gl'

type Props = {
	countries: Country[]
	onPick: (countryID: CountryID) => void
}

type GlobePoint = {
	id: CountryID
	name: string
	flag: string
	lat: number
	lng: number
	color: string
}

const countryCoords: Record<CountryID, { lat: number; lng: number }> = {
	br: { lat: -14.235, lng: -51.9253 },
	ar: { lat: -38.4161, lng: -63.6167 },
	cl: { lat: -35.6751, lng: -71.543 },
	mx: { lat: 23.6345, lng: -102.5528 },
	us: { lat: 37.0902, lng: -95.7129 },
	ca: { lat: 56.1304, lng: -106.3468 },
	pt: { lat: 39.3999, lng: -8.2245 },
	es: { lat: 40.4637, lng: -3.7492 },
	fr: { lat: 46.2276, lng: 2.2137 },
	de: { lat: 51.1657, lng: 10.4515 },
	ng: { lat: 9.082, lng: 8.6753 },
	za: { lat: -30.5595, lng: 22.9375 },
	eg: { lat: 26.8206, lng: 30.8025 },
	in: { lat: 20.5937, lng: 78.9629 },
	jp: { lat: 36.2048, lng: 138.2529 },
	id: { lat: -0.7893, lng: 113.9213 },
	au: { lat: -25.2744, lng: 133.7751 },
	nz: { lat: -40.9006, lng: 174.886 },
}

export default function GlobeHero({ countries, onPick }: Props) {
	return (
		<div className='HeroFullscreen'>
			<section className='GlobeHeroSection'>
				<div className='GlobeHeroOverlay'>
					<h1 className='GlobeHeroTitle'>Fairplay pelo Mundo</h1>
					<p className='GlobeHeroSubtitle'>
						Descubra historias inspiradoras de fairplay no esporte
					</p>
				</div>

				<div className='GlobeFullscreen'>
					<InteractiveGlobe countries={countries} onPick={onPick} />
				</div>

				<div className='GlobeInstructions'>
					Mova o planeta e selecione um país para ver os vídeos
				</div>
			</section>
		</div>
	)
}

const countryColors: Record<string, string> = {
	'south-america': '#70f0ff',
	'central-america': '#38bdf8',
	'north-america': '#06b6d4',
	europe: '#a78bfa',
	africa: '#fbbf24',
	asia: '#fb7185',
	oceania: '#34d399',
}

function InteractiveGlobe({
	countries,
	onPick,
}: {
	countries: Country[]
	onPick: (countryID: CountryID) => void
}) {
	const globeRef = useRef<InstanceType<typeof Globe> | null>(null)
	const containerRef = useRef<HTMLDivElement>(null)
	const [dimensions, setDimensions] = useState({ width: 0, height: 0 })
	const pauseTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)

	const points: GlobePoint[] = countries.map((c) => ({
		id: c.id,
		name: c.name,
		flag: c.flag,
		lat: countryCoords[c.id].lat,
		lng: countryCoords[c.id].lng,
		color: countryColors[c.continentID] || '#70f0ff',
	}))

	const handlePointClick = useCallback(
		(point: object) => {
			const p = point as GlobePoint
			onPick(p.id)
		},
		[onPick],
	)

	const pauseAutoRotate = useCallback(() => {
		const globe = globeRef.current
		if (!globe) return

		globe.controls().autoRotate = false

		if (pauseTimeoutRef.current) {
			clearTimeout(pauseTimeoutRef.current)
		}

		pauseTimeoutRef.current = setTimeout(() => {
			if (globeRef.current) {
				globeRef.current.controls().autoRotate = true
			}
		}, 5000)
	}, [])

	useEffect(() => {
		const updateDimensions = () => {
			if (containerRef.current) {
				setDimensions({
					width: containerRef.current.clientWidth,
					height: containerRef.current.clientHeight,
				})
			}
		}

		updateDimensions()
		window.addEventListener('resize', updateDimensions)
		return () => window.removeEventListener('resize', updateDimensions)
	}, [])

	useEffect(() => {
		const globe = globeRef.current
		if (globe) {
			const controls = globe.controls()
			controls.autoRotate = true
			controls.autoRotateSpeed = 0.5
			controls.enableZoom = false
			const isMobile = window.innerWidth < 768
			const altitude = isMobile ? 3.0 : 2.2
			globe.pointOfView({ lat: 20, lng: 0, altitude })
		}
	}, [dimensions])

	useEffect(() => {
		const container = containerRef.current
		if (!container) return

		const handleInteraction = () => pauseAutoRotate()

		container.addEventListener('mousedown', handleInteraction)
		container.addEventListener('touchstart', handleInteraction)
		container.addEventListener('wheel', handleInteraction)

		return () => {
			container.removeEventListener('mousedown', handleInteraction)
			container.removeEventListener('touchstart', handleInteraction)
			container.removeEventListener('wheel', handleInteraction)
			if (pauseTimeoutRef.current) {
				clearTimeout(pauseTimeoutRef.current)
			}
		}
	}, [pauseAutoRotate])

	return (
		<div
			ref={containerRef}
			style={{
				position: 'absolute',
				inset: 0,
				width: '100%',
				height: '100%',
			}}
		>
			{dimensions.width > 0 && dimensions.height > 0 && (
				<Globe
					ref={globeRef}
					width={dimensions.width}
					height={dimensions.height}
					globeImageUrl='https://unpkg.com/three-globe/example/img/earth-blue-marble.jpg'
					bumpImageUrl='https://unpkg.com/three-globe/example/img/earth-topology.png'
					backgroundImageUrl='https://unpkg.com/three-globe/example/img/night-sky.png'
					atmosphereColor='#70f0ff'
					atmosphereAltitude={0.2}
					pointsData={points}
					pointLat='lat'
					pointLng='lng'
					pointColor='color'
					pointAltitude={0.01}
					pointRadius={0.8}
					pointLabel={() => ''}
					labelsData={points}
					labelLat='lat'
					labelLng='lng'
					labelText='name'
					labelSize={1.5}
					labelColor={() => 'rgba(255, 255, 255, 0.9)'}
					labelDotRadius={0.4}
					labelAltitude={0.02}
					onLabelClick={handlePointClick}
					onPointClick={handlePointClick}
					enablePointerInteraction={true}
				/>
			)}

		</div>
	)
}
