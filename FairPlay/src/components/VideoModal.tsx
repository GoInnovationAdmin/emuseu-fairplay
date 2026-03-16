import { useEffect } from 'react'
import type { VideoProject } from '../domain'

type Props = {
	video: VideoProject | null
	onClose: () => void
}

export default function VideoModal({ video, onClose }: Props) {
	useEffect(() => {
		if (!video) return
		const onKeyDown = (e: KeyboardEvent) => {
			if (e.key === 'Escape') onClose()
		}
		window.addEventListener('keydown', onKeyDown)
		return () => window.removeEventListener('keydown', onKeyDown)
	}, [video, onClose])

	if (!video) return null

	return (
		<div
			className='Overlay'
			role='dialog'
			aria-modal='true'
			aria-label={`Assistindo: ${video.title}`}
			onMouseDown={(e) => {
				if (e.target === e.currentTarget) onClose()
			}}
		>
			<div className='Modal'>
				<div className='ModalHeader'>
					<div>
						<div className='ModalTitle'>{video.title}</div>
						<div className='Muted' style={{ fontSize: 12, marginTop: 2 }}>
							{video.org}
						</div>
					</div>
					<button className='Button ButtonPrimary' onClick={onClose}>
						Fechar
					</button>
				</div>

				<div className='IframeWrap'>
					{video.source.kind === 'youtube' ? (
						<iframe
							src={video.source.embedURL}
							title={video.title}
							allow='accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture'
							allowFullScreen
						/>
					) : (
						<video src={video.source.url} controls autoPlay />
					)}
				</div>
			</div>
		</div>
	)
}
