export type ContinentID =
	| 'africa'
	| 'south-america'
	| 'central-america'
	| 'north-america'
	| 'asia'
	| 'europe'
	| 'oceania'

export type CountryID =
	| 'br'
	| 'ar'
	| 'cl'
	| 'mx'
	| 'us'
	| 'ca'
	| 'pt'
	| 'es'
	| 'fr'
	| 'de'
	| 'ng'
	| 'za'
	| 'eg'
	| 'in'
	| 'jp'
	| 'id'
	| 'au'
	| 'nz'

export type Continent = {
	id: ContinentID
	name: string
	description: string
	accent: string
}

export type Country = {
	id: CountryID
	name: string
	flag: string
	continentID: ContinentID
}

export type VideoSource =
	| {
			kind: 'youtube'
			embedURL: string
		}
	| {
			kind: 'mp4'
			url: string
		}

export type VideoProject = {
	id: string
	title: string
	org: string
	summary: string
	tags: string[]
	thumbnailURL: string
	source: VideoSource
}
