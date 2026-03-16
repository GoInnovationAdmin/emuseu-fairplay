declare module 'react-globe.gl' {
	import { Component } from 'react'

	interface GlobeProps {
		ref?: React.Ref<unknown>
		width?: number
		height?: number
		globeImageUrl?: string
		bumpImageUrl?: string
		backgroundImageUrl?: string
		atmosphereColor?: string
		atmosphereAltitude?: number
		pointsData?: object[]
		pointLat?: string | ((d: object) => number)
		pointLng?: string | ((d: object) => number)
		pointColor?: string | ((d: object) => string)
		pointAltitude?: number | ((d: object) => number)
		pointRadius?: number | ((d: object) => number)
		pointLabel?: string | ((d: object) => string)
		onPointClick?: (point: object, event: MouseEvent) => void
		enablePointerInteraction?: boolean
		animateIn?: boolean
		labelsData?: object[]
		labelLat?: string | ((d: object) => number)
		labelLng?: string | ((d: object) => number)
		labelText?: string | ((d: object) => string)
		labelSize?: number | ((d: object) => number)
		labelColor?: string | ((d: object) => string)
		labelDotRadius?: number | ((d: object) => number)
		labelAltitude?: number | ((d: object) => number)
		labelResolution?: number
		onLabelClick?: (label: object, event: MouseEvent) => void
	}

	export default class Globe extends Component<GlobeProps> {
		controls(): { autoRotate: boolean; autoRotateSpeed: number; enableZoom: boolean }
		pointOfView(pov: { lat?: number; lng?: number; altitude?: number }, transitionMs?: number): void
	}
}
