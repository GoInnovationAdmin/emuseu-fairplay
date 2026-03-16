/**
 * Protege palavras específicas de serem traduzidas pelo Google Translate
 * Envolve a palavra em um span com classe notranslate
 */
export function protectAbotts(text: string): string {
	if (!text) return text
	
	// Protege "Abotts" (case insensitive) mas mantém a capitalização original
	const spanOpen = '<span class="notranslate">'
	const spanClose = '</span>'
	return text.replace(/(Abotts|ABOTTS|abotts)/gi, `${spanOpen}$1${spanClose}`)
}

export interface ProtectedTextProps {
	text: string
}

/**
 * Componente React que renderiza texto com proteção para Abotts
 */
export function ProtectedText({ text }: ProtectedTextProps) {
	const html = { __html: protectAbotts(text) }
	return <span dangerouslySetInnerHTML={html} />
}
