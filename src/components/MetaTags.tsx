import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { useSiteSettings } from '../hooks/useSiteSettings'

export default function MetaTags() {
	const { settings } = useSiteSettings()
	const location = useLocation()

	useEffect(() => {
		if (!settings) return

		// Atualizar meta description
		const metaDescription = document.querySelector('meta[name="description"]')
		if (metaDescription && settings.site_description) {
			metaDescription.setAttribute('content', settings.site_description)
		}

		// Atualizar Open Graph title
		const ogTitle = document.querySelector('meta[property="og:title"]')
		if (ogTitle && settings.site_name) {
			ogTitle.setAttribute('content', settings.site_name)
		}

		// Atualizar Open Graph description
		const ogDescription = document.querySelector('meta[property="og:description"]')
		if (ogDescription && settings.site_description) {
			ogDescription.setAttribute('content', settings.site_description)
		}

		// Atualizar Open Graph site name
		const ogSiteName = document.querySelector('meta[property="og:site_name"]')
		if (ogSiteName && settings.site_name) {
			ogSiteName.setAttribute('content', settings.site_name)
		}

		// Atualizar Open Graph image (se configurado)
		if (settings.og_image_url) {
			let ogImage = document.querySelector('meta[property="og:image"]')
			if (!ogImage) {
				ogImage = document.createElement('meta')
				ogImage.setAttribute('property', 'og:image')
				document.head.appendChild(ogImage)
			}
			ogImage.setAttribute('content', settings.og_image_url)
		}

		// Atualizar Twitter title
		const twitterTitle = document.querySelector('meta[name="twitter:title"]')
		if (twitterTitle && settings.site_name) {
			twitterTitle.setAttribute('content', settings.site_name)
		}

		// Atualizar Twitter description
		const twitterDescription = document.querySelector('meta[name="twitter:description"]')
		if (twitterDescription && settings.site_description) {
			twitterDescription.setAttribute('content', settings.site_description)
		}

		// Atualizar Twitter image (se configurado)
		if (settings.og_image_url) {
			let twitterImage = document.querySelector('meta[name="twitter:image"]')
			if (!twitterImage) {
				twitterImage = document.createElement('meta')
				twitterImage.setAttribute('name', 'twitter:image')
				document.head.appendChild(twitterImage)
			}
			twitterImage.setAttribute('content', settings.og_image_url)
		}

		// Atualizar keywords (se configurado)
		if (settings.site_keywords) {
			let metaKeywords = document.querySelector('meta[name="keywords"]')
			if (!metaKeywords) {
				metaKeywords = document.createElement('meta')
				metaKeywords.setAttribute('name', 'keywords')
				document.head.appendChild(metaKeywords)
			}
			metaKeywords.setAttribute('content', settings.site_keywords)
		}

		// Atualizar URL canônica
		let canonical = document.querySelector('link[rel="canonical"]')
		if (!canonical) {
			canonical = document.createElement('link')
			canonical.setAttribute('rel', 'canonical')
			document.head.appendChild(canonical)
		}
		canonical.setAttribute('href', window.location.href)

		// Atualizar Open Graph URL
		let ogUrl = document.querySelector('meta[property="og:url"]')
		if (!ogUrl) {
			ogUrl = document.createElement('meta')
			ogUrl.setAttribute('property', 'og:url')
			document.head.appendChild(ogUrl)
		}
		ogUrl.setAttribute('content', window.location.href)

		// Atualizar título da página
		if (settings.site_name) {
			document.title = settings.site_name
		}

		// Atualizar favicon (se configurado)
		if (settings.favicon_url) {
			// Remover favicons antigos
			const oldFavicons = document.querySelectorAll('link[rel="icon"], link[rel="shortcut icon"]')
			oldFavicons.forEach(favicon => favicon.remove())

			// Adicionar novo favicon
			const favicon = document.createElement('link')
			favicon.setAttribute('rel', 'icon')
			favicon.setAttribute('type', 'image/x-icon')
			favicon.setAttribute('href', settings.favicon_url)
			document.head.appendChild(favicon)

			// Adicionar também como shortcut icon para compatibilidade
			const shortcutIcon = document.createElement('link')
			shortcutIcon.setAttribute('rel', 'shortcut icon')
			shortcutIcon.setAttribute('type', 'image/x-icon')
			shortcutIcon.setAttribute('href', settings.favicon_url)
			document.head.appendChild(shortcutIcon)
		}

	}, [settings, location])

	return null
}
