import type {
	Continent,
	ContinentID,
	Country,
	CountryID,
	VideoProject,
} from './domain'

export const continents: Continent[] = [
	{
		id: 'south-america',
		name: 'America do Sul',
		description: 'Futebol, respeito e paixao',
		accent: '#70f0ff',
	},
	{
		id: 'central-america',
		name: 'America Central',
		description: 'Espirito esportivo e uniao',
		accent: '#38bdf8',
	},
	{
		id: 'north-america',
		name: 'America do Norte',
		description: 'Competicao justa e integridade',
		accent: '#06b6d4',
	},
	{
		id: 'europe',
		name: 'Europa',
		description: 'Tradicao e esportividade',
		accent: '#a78bfa',
	},
	{
		id: 'africa',
		name: 'Africa',
		description: 'Superacao e fair play',
		accent: '#fbbf24',
	},
	{
		id: 'asia',
		name: 'Asia',
		description: 'Disciplina e respeito ao adversario',
		accent: '#fb7185',
	},
	{
		id: 'oceania',
		name: 'Oceania',
		description: 'Esporte e valores',
		accent: '#34d399',
	},
]

export const countriesWithVideos: Country[] = [
	{ id: 'br', name: 'Brasil', flag: '🇧🇷', continentID: 'south-america' },
	{ id: 'ar', name: 'Argentina', flag: '🇦🇷', continentID: 'south-america' },
	{ id: 'cl', name: 'Chile', flag: '🇨🇱', continentID: 'south-america' },
	{ id: 'mx', name: 'Mexico', flag: '🇲🇽', continentID: 'central-america' },
	{ id: 'us', name: 'Estados Unidos', flag: '🇺🇸', continentID: 'north-america' },
	{ id: 'ca', name: 'Canada', flag: '🇨🇦', continentID: 'north-america' },
	{ id: 'pt', name: 'Portugal', flag: '🇵🇹', continentID: 'europe' },
	{ id: 'es', name: 'Espanha', flag: '🇪🇸', continentID: 'europe' },
	{ id: 'fr', name: 'Franca', flag: '🇫🇷', continentID: 'europe' },
	{ id: 'de', name: 'Alemanha', flag: '🇩🇪', continentID: 'europe' },
	{ id: 'ng', name: 'Nigeria', flag: '🇳🇬', continentID: 'africa' },
	{ id: 'za', name: 'Africa do Sul', flag: '🇿🇦', continentID: 'africa' },
	{ id: 'eg', name: 'Egito', flag: '🇪🇬', continentID: 'africa' },
	{ id: 'in', name: 'India', flag: '🇮🇳', continentID: 'asia' },
	{ id: 'jp', name: 'Japao', flag: '🇯🇵', continentID: 'asia' },
	{ id: 'id', name: 'Indonesia', flag: '🇮🇩', continentID: 'asia' },
	{ id: 'au', name: 'Australia', flag: '🇦🇺', continentID: 'oceania' },
	{ id: 'nz', name: 'Nova Zelandia', flag: '🇳🇿', continentID: 'oceania' },
]

export const countriesByContinentID: Record<ContinentID, Country[]> = {
	africa: countriesWithVideos.filter((c) => c.continentID === 'africa'),
	'south-america': countriesWithVideos.filter((c) => c.continentID === 'south-america'),
	'central-america': countriesWithVideos.filter((c) => c.continentID === 'central-america'),
	'north-america': countriesWithVideos.filter((c) => c.continentID === 'north-america'),
	asia: countriesWithVideos.filter((c) => c.continentID === 'asia'),
	europe: countriesWithVideos.filter((c) => c.continentID === 'europe'),
	oceania: countriesWithVideos.filter((c) => c.continentID === 'oceania'),
}

const baseProjects: VideoProject[] = [
	{
		id: 'fp-01',
		title: 'Momentos Lendarios de Respeito',
		org: 'Comite Fair Play',
		summary: 'Compilacao dos momentos mais emocionantes de fair play e respeito no esporte mundial.',
		tags: ['futebol', 'respeito', 'fairplay'],
		thumbnailURL: 'https://img.youtube.com/vi/helXtzTVGiQ/maxresdefault.jpg',
		source: {
			kind: 'youtube',
			embedURL: 'https://www.youtube-nocookie.com/embed/helXtzTVGiQ',
		},
	},
	{
		id: 'fp-02',
		title: 'Top 10 Fair Play - Bundesliga',
		org: 'Bundesliga',
		summary: 'Os 10 melhores momentos de fair play da decada 2010-2019 no futebol alemao.',
		tags: ['bundesliga', 'top10', 'fairplay'],
		thumbnailURL: 'https://img.youtube.com/vi/8ohw7lOm9Sw/maxresdefault.jpg',
		source: {
			kind: 'youtube',
			embedURL: 'https://www.youtube-nocookie.com/embed/8ohw7lOm9Sw',
		},
	},
	{
		id: 'fp-03',
		title: 'Momentos Mais Bonitos de Fair Play',
		org: 'Comite Fair Play',
		summary: 'Os gestos mais bonitos de respeito e esportividade em diversas modalidades.',
		tags: ['esporte', 'respeito', 'emocao'],
		thumbnailURL: 'https://img.youtube.com/vi/-mp-ttAXW4w/maxresdefault.jpg',
		source: {
			kind: 'youtube',
			embedURL: 'https://www.youtube-nocookie.com/embed/-mp-ttAXW4w',
		},
	},
]

const forCountry = (countryID: CountryID): VideoProject[] =>
	baseProjects.map((p) => ({
		...p,
		id: `${countryID}-${p.id}`,
		title: `${p.title} (${countryID.toUpperCase()})`,
	}))

export const projectsByCountryID: Record<CountryID, VideoProject[]> = {
	br: forCountry('br'),
	ar: forCountry('ar'),
	cl: forCountry('cl'),
	mx: forCountry('mx'),
	us: forCountry('us'),
	ca: forCountry('ca'),
	pt: forCountry('pt'),
	es: forCountry('es'),
	fr: forCountry('fr'),
	de: forCountry('de'),
	ng: forCountry('ng'),
	za: forCountry('za'),
	eg: forCountry('eg'),
	in: forCountry('in'),
	jp: forCountry('jp'),
	id: forCountry('id'),
	au: forCountry('au'),
	nz: forCountry('nz'),
}
