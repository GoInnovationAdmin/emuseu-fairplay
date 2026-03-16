import type { Continent, Country, CountryID } from '../domain'

type Props = {
	continent: Continent
	countries: Country[]
	onPick: (countryID: CountryID) => void
	onBack: () => void
}

export default function CountryPicker({ continent, countries, onPick, onBack }: Props) {
	return (
		<section className='Panel'>
			<header className='PanelHeader'>
				<h1 className='H1'>Escolha um país</h1>
				<p className='Lead'>
					{continent.name}: {continent.description}
				</p>
			</header>

			<div className='Row' style={{ gridTemplateColumns: '1fr' }}>
				<div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
					<button className='Button' onClick={onBack}>
						Voltar
					</button>
					<div className='Muted'>Selecione um pais para ver os videos de Fair Play.</div>
				</div>

				<div
					style={{
						display: 'grid',
						gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
						gap: 12,
					}}
				>
					{countries.map((country) => (
						<button
							key={country.id}
							className='Chip'
							onClick={() => onPick(country.id)}
							style={{
								justifyContent: 'space-between',
								padding: '12px 14px',
							}}
						>
							<span style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}>
								<span aria-hidden='true' style={{ fontSize: 18 }}>
									{country.flag}
								</span>
								<span>
									<div className='ChipTitle'>{country.name}</div>
									<div className='Muted' style={{ fontSize: 12, marginTop: 2 }}>
										Ver videos de Fair Play
									</div>
								</span>
							</span>
							<span aria-hidden='true' style={{ color: 'rgba(255,255,255,0.55)' }}>
								→
							</span>
						</button>
					))}
				</div>
			</div>
		</section>
	)
}
