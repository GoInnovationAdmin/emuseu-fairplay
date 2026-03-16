import { useEffect } from 'react'
import { API_URL } from '../config/env'


interface SEOHeadProps {
	title?: string
	description?: string
	keywords?: string
	ogImage?: string
	ogType?: 'website' | 'article' | 'video.other'
	canonicalUrl?: string
	structuredData?: object
	noindex?: boolean
}

interface SiteSettings {
	site_name?: string
	site_description?: string
	site_keywords?: string
	og_image_url?: string
	twitter_handle?: string
	organization_name?: string
	organization_url?: string
	organization_logo?: string
}

export default function SEOHead({
	title,
	description,
	keywords,
	ogImage,
	ogType = 'website',
	canonicalUrl,
	structuredData,
	noindex = false,
}: SEOHeadProps) {
	useEffect(() => {
		// Fetch site settings for defaults
		fetch(`${API_URL}/settings`)
			.then(res => res.json())
			.then(data => {
				const settings: SiteSettings = data.data || {}
				
				// Title
				const finalTitle = title 
					? `${title} | ${settings.site_name || 'GoPlay'}` 
					: settings.site_name || 'GoPlay - Plataforma de Streaming'
				document.title = finalTitle
				
				// Meta tags
				updateMetaTag('description', description || settings.site_description || '')
				updateMetaTag('keywords', keywords || settings.site_keywords || '')
				
				// Open Graph
				updateMetaTag('og:title', finalTitle, 'property')
				updateMetaTag('og:description', description || settings.site_description || '', 'property')
				updateMetaTag('og:type', ogType, 'property')
				updateMetaTag('og:url', canonicalUrl || window.location.href, 'property')
				updateMetaTag('og:image', ogImage || settings.og_image_url || '', 'property')
				updateMetaTag('og:site_name', settings.site_name || 'GoPlay', 'property')
				
				// Twitter Card
				updateMetaTag('twitter:card', 'summary_large_image', 'name')
				updateMetaTag('twitter:title', finalTitle, 'name')
				updateMetaTag('twitter:description', description || settings.site_description || '', 'name')
				updateMetaTag('twitter:image', ogImage || settings.og_image_url || '', 'name')
				if (settings.twitter_handle) {
					updateMetaTag('twitter:site', settings.twitter_handle, 'name')
				}
				
				// Canonical URL
				if (canonicalUrl) {
					updateLinkTag('canonical', canonicalUrl)
				}
				
				// Robots
				if (noindex) {
					updateMetaTag('robots', 'noindex, nofollow')
				} else {
					updateMetaTag('robots', 'index, follow')
				}
				
				// Structured Data
				if (structuredData) {
					updateStructuredData(structuredData)
				} else if (settings.organization_name) {
					// Default Organization schema
					updateStructuredData({
						'@context': 'https://schema.org',
						'@type': 'Organization',
						name: settings.organization_name,
						url: settings.organization_url || window.location.origin,
						logo: settings.organization_logo,
					})
				}
			})
			.catch(err => {
				console.error('Error loading SEO settings:', err)
				// Fallback to basic title
				if (title) document.title = title
			})
	}, [title, description, keywords, ogImage, ogType, canonicalUrl, structuredData, noindex])
	
	return null
}

function updateMetaTag(name: string, content: string, attribute: 'name' | 'property' = 'name') {
	if (!content) return
	
	let element = document.querySelector(`meta[${attribute}="${name}"]`)
	if (!element) {
		element = document.createElement('meta')
		element.setAttribute(attribute, name)
		document.head.appendChild(element)
	}
	element.setAttribute('content', content)
}

function updateLinkTag(rel: string, href: string) {
	if (!href) return
	
	let element = document.querySelector(`link[rel="${rel}"]`)
	if (!element) {
		element = document.createElement('link')
		element.setAttribute('rel', rel)
		document.head.appendChild(element)
	}
	element.setAttribute('href', href)
}

function updateStructuredData(data: object) {
	// Remove existing structured data
	const existing = document.querySelector('script[type="application/ld+json"]')
	if (existing) {
		existing.remove()
	}
	
	// Add new structured data
	const script = document.createElement('script')
	script.type = 'application/ld+json'
	script.text = JSON.stringify(data)
	document.head.appendChild(script)
}
