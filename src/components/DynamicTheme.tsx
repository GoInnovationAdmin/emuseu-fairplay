import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { API_URL } from '../config/env'

// Função para converter HEX para HSL
function hexToHSL(hex: string): string {
	// Remove o # se existir
	hex = hex.replace(/^#/, '')
	
	// Converte para RGB
	const r = parseInt(hex.substring(0, 2), 16) / 255
	const g = parseInt(hex.substring(2, 4), 16) / 255
	const b = parseInt(hex.substring(4, 6), 16) / 255
	
	const max = Math.max(r, g, b)
	const min = Math.min(r, g, b)
	let h = 0
	let s = 0
	const l = (max + min) / 2
	
	if (max !== min) {
		const d = max - min
		s = l > 0.5 ? d / (2 - max - min) : d / (max + min)
		
		switch (max) {
			case r:
				h = ((g - b) / d + (g < b ? 6 : 0)) / 6
				break
			case g:
				h = ((b - r) / d + 2) / 6
				break
			case b:
				h = ((r - g) / d + 4) / 6
				break
		}
	}
	
	h = Math.round(h * 360)
	s = Math.round(s * 100)
	const lValue = Math.round(l * 100)
	
	return `${h} ${s}% ${lValue}%`
}

export default function DynamicTheme() {
	const location = useLocation()
	const isAdmin = location.pathname.startsWith('/admin')

	const { data: settings } = useQuery({
		queryKey: ['site-settings'],
		queryFn: async () => {
			const res = await fetch(`${API_URL}/settings`)
			const json = await res.json()
			return json.data
		},
	})

	useEffect(() => {
		// Não aplicar cores dinâmicas no admin - manter cores padrão
		if (!settings || isAdmin) return

		const root = document.documentElement

		// Aplicar cor primária
		if (settings.primary_color) {
			const primaryHSL = hexToHSL(settings.primary_color)
			root.style.setProperty('--primary', primaryHSL)
			root.style.setProperty('--accent', primaryHSL)
			root.style.setProperty('--ring', primaryHSL)
		}

		// Aplicar cor secundária (fundo geral)
		if (settings.secondary_color) {
			const secondaryHSL = hexToHSL(settings.secondary_color)
			root.style.setProperty('--background', secondaryHSL)
		}

		// Aplicar cor de fundo do header
		if (settings.header_bg_color) {
			const headerHSL = hexToHSL(settings.header_bg_color)
			root.style.setProperty('--header-bg', headerHSL)
		}

		// Aplicar cor de fundo do footer
		if (settings.footer_bg_color) {
			const footerHSL = hexToHSL(settings.footer_bg_color)
			root.style.setProperty('--footer-bg', footerHSL)
		}

		// Aplicar cor de fundo do hero
		if (settings.hero_bg_color) {
			const heroHSL = hexToHSL(settings.hero_bg_color)
			root.style.setProperty('--hero-bg', heroHSL)
		}

		// Aplicar cor de texto do header
		if (settings.header_text_color) {
			const headerTextHSL = hexToHSL(settings.header_text_color)
			root.style.setProperty('--header-text', headerTextHSL)
		}

		// Aplicar cor de texto do footer
		if (settings.footer_text_color) {
			const footerTextHSL = hexToHSL(settings.footer_text_color)
			root.style.setProperty('--footer-text', footerTextHSL)
		}

		// Aplicar cor de texto geral (body)
		if (settings.body_text_color) {
			const bodyTextHSL = hexToHSL(settings.body_text_color)
			root.style.setProperty('--body-text', bodyTextHSL)
			root.style.setProperty('--foreground', bodyTextHSL)
		}
	}, [settings, isAdmin])

	// Resetar cores para padrão quando entrar no admin
	useEffect(() => {
		if (!isAdmin) return

		const root = document.documentElement
		// Resetar para cores padrão do admin (cinza escuro)
		root.style.removeProperty('--primary')
		root.style.removeProperty('--accent')
		root.style.removeProperty('--ring')
		root.style.removeProperty('--background')
		root.style.removeProperty('--header-bg')
		root.style.removeProperty('--footer-bg')
		root.style.removeProperty('--hero-bg')
		root.style.removeProperty('--header-text')
		root.style.removeProperty('--footer-text')
		root.style.removeProperty('--body-text')
		root.style.removeProperty('--foreground')
	}, [isAdmin])

	return null
}
