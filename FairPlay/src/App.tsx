import { useMemo, useState } from 'react'
import type { CountryID, VideoProject } from './domain'
import { countriesWithVideos, projectsByCountryID } from './mockData'
import GlobeHero from './components/GlobeHero'
import VideoRails from './components/VideoRails'
import VideoModal from './components/VideoModal'
import ChatWidget from './components/ChatWidget'

const steps = {
	globe: 'globe',
	projects: 'projects',
} as const

type Step = (typeof steps)[keyof typeof steps]

export default function App() {
	const [step, setStep] = useState<Step>(steps.globe)
	const [selectedCountryID, setSelectedCountryID] = useState<CountryID | null>(null)
	const [activeVideo, setActiveVideo] = useState<VideoProject | null>(null)

	const selectedCountry = useMemo(() => {
		if (!selectedCountryID) return null
		return countriesWithVideos.find((c) => c.id === selectedCountryID) ?? null
	}, [selectedCountryID])

	const projects = useMemo(() => {
		if (!selectedCountryID) return []
		return projectsByCountryID[selectedCountryID] ?? []
	}, [selectedCountryID])

	return (
		<div className='AppRoot'>
		<div className='TopBar'>
				<div className='Brand'>
					<div className='BrandMark' aria-hidden='true' />
					<div className='BrandText'>
						<div className='BrandTitle'>Comitê Fair Play</div>
						<div className='BrandSubtitle'>Fairplay no esporte pelo mundo</div>
					</div>
				</div>
			</div>

			<main className='Main'>
				<GlobeHero
					countries={countriesWithVideos}
					onPick={(countryID: CountryID) => {
						setSelectedCountryID(countryID)
						setStep(steps.projects)
					}}
				/>

				{step === steps.projects && selectedCountry && (
					<div className='OverlayPanel'>
						<VideoRails
							country={selectedCountry}
							projects={projects}
							onBack={() => {
								setStep(steps.globe)
								setSelectedCountryID(null)
							}}
							onPlay={(video: VideoProject) => setActiveVideo(video)}
						/>
					</div>
				)}
			</main>

			<VideoModal video={activeVideo} onClose={() => setActiveVideo(null)} />
			<ChatWidget onPlay={(video: VideoProject) => setActiveVideo(video)} />
		</div>
	)
}
