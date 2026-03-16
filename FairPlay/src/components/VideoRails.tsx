import type { Country, VideoProject } from '../domain'

type Props = {
	country: Country
	projects: VideoProject[]
	onPlay: (video: VideoProject) => void
	onBack: () => void
}

export default function VideoRails({ country, projects, onPlay, onBack }: Props) {
	return (
		<section className='Panel'>
			<header className='PanelHeader'>
				<h1 className='H1'>Videos de Fair Play</h1>
				<p className='Lead'>
					{country.flag} {country.name}: momentos de respeito e esportividade.
				</p>
			</header>

			<div className='Row' style={{ gridTemplateColumns: '1fr' }}>
				<div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
					<button className='Button' onClick={onBack}>
						Voltar
					</button>
					<div className='Muted'>Clique em um card para assistir.</div>
				</div>

				<div style={{ display: 'grid', gap: 16 }}>
					<Rail
						title='Destaques'
						items={projects}
						onPlay={onPlay}
					/>
					<Rail
						title='Momentos Emocionantes'
						items={[...projects].reverse()}
						onPlay={onPlay}
					/>
					<Rail
						title='Respeito no Esporte'
						items={projects.slice(0, 2).concat(projects.slice(2))}
						onPlay={onPlay}
					/>
				</div>
			</div>
		</section>
	)
}

function Rail({
	title,
	items,
	onPlay,
}: {
	title: string
	items: VideoProject[]
	onPlay: (video: VideoProject) => void
}) {
	return (
		<section>
			<div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between' }}>
				<h2 style={{ margin: 0, fontSize: 16, letterSpacing: '-0.2px' }}>{title}</h2>
				<div className='Muted' style={{ fontSize: 12 }}>
					Arraste horizontalmente
				</div>
			</div>

			<div
				style={{
					marginTop: 10,
					display: 'grid',
					gridAutoFlow: 'column',
					gridAutoColumns: 'minmax(260px, 1fr)',
					gap: 12,
					overflowX: 'auto',
					paddingBottom: 10,
					scrollSnapType: 'x mandatory',
				}}
			>
				{items.map((video) => (
					<button
						key={video.id}
						onClick={() => onPlay(video)}
						style={{
							textAlign: 'left',
							padding: 0,
							border: 0,
							background: 'transparent',
							cursor: 'pointer',
							scrollSnapAlign: 'start',
						}}
					>
						<div
							style={{
								borderRadius: 18,
								overflow: 'hidden',
								border: '1px solid rgba(255,255,255,0.12)',
								background: 'rgba(255,255,255,0.04)',
								transition: 'transform 160ms ease, border-color 160ms ease',
							}}
							className='VideoCard'
						>
							<div
								style={{
									aspectRatio: '16 / 9',
									backgroundImage: `url(${video.thumbnailURL})`,
									backgroundSize: 'cover',
									backgroundPosition: 'center',
									position: 'relative',
								}}
							>
								<div
									style={{
										position: 'absolute',
										inset: 0,
										background:
											'linear-gradient(180deg, rgba(0,0,0,0.2), rgba(0,0,0,0.6))',
									}}
								/>
								<div
									style={{
										position: 'absolute',
										left: 12,
										top: 12,
										display: 'inline-flex',
										alignItems: 'center',
										gap: 8,
										padding: '8px 10px',
										borderRadius: 999,
										border: '1px solid rgba(255,255,255,0.18)',
										background: 'rgba(10,14,30,0.45)',
										backdropFilter: 'blur(10px)',
									}}
								>
									<span aria-hidden='true'>▶</span>
									<span style={{ fontSize: 12, color: 'rgba(255,255,255,0.85)' }}>
										Assistir
									</span>
								</div>
							</div>

							<div style={{ padding: 12 }}>
								<div style={{ fontWeight: 700, letterSpacing: '-0.2px' }}>
									{video.title}
								</div>
								<div className='Muted' style={{ marginTop: 4, fontSize: 12 }}>
									{video.org}
								</div>
								<div className='Muted' style={{ marginTop: 8, fontSize: 13, lineHeight: 1.5 }}>
									{video.summary}
								</div>

								<div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 10 }}>
									{video.tags.map((t) => (
										<span
											key={t}
											style={{
												fontSize: 12,
												color: 'rgba(255,255,255,0.72)',
												border: '1px solid rgba(255,255,255,0.12)',
												background: 'rgba(255,255,255,0.04)',
												borderRadius: 999,
												padding: '6px 10px',
											}}
										>
											{t}
										</span>
									))}
								</div>
							</div>
						</div>
					</button>
				))}
			</div>

			<style>
				{`
					.VideoCard:hover {
						transform: translateY(-2px);
						border-color: rgba(255, 255, 255, 0.22);
					}
				`}
			</style>
		</section>
	)
}
