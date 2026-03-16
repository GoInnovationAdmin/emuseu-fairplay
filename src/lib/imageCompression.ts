/**
 * Utilitário para compressão de imagens no browser usando Canvas API
 * Converte PNG/outros formatos para JPEG comprimido antes do upload
 */

export interface CompressionOptions {
	maxWidth?: number      // Largura máxima (default: 1920)
	maxHeight?: number     // Altura máxima (default: 1080)
	quality?: number       // Qualidade JPEG 0-1 (default: 0.85)
	maxSizeKB?: number     // Tamanho máximo em KB (default: 500)
}

const DEFAULT_OPTIONS: Required<CompressionOptions> = {
	maxWidth: 1920,
	maxHeight: 1080,
	quality: 0.85,
	maxSizeKB: 500,
}

/**
 * Verifica se o arquivo é uma imagem
 */
export function isImageFile(file: File): boolean {
	return file.type.startsWith('image/')
}

/**
 * Verifica se a imagem precisa de compressão
 */
export function needsCompression(file: File, maxSizeKB: number = 500): boolean {
	// Comprimir se for maior que maxSizeKB ou se for PNG (geralmente maior)
	return file.size > maxSizeKB * 1024 || file.type === 'image/png'
}

/**
 * Comprime uma imagem usando Canvas API
 * Retorna um novo File com a imagem comprimida
 */
export async function compressImage(
	file: File,
	options: CompressionOptions = {}
): Promise<File> {
	const opts = { ...DEFAULT_OPTIONS, ...options }

	// Se não for imagem, retornar original
	if (!isImageFile(file)) {
		return file
	}

	// Se já for pequena e não for PNG, retornar original
	if (!needsCompression(file, opts.maxSizeKB) && file.type !== 'image/png') {
		console.log(`[ImageCompression] Arquivo já otimizado: ${(file.size / 1024).toFixed(1)}KB`)
		return file
	}

	console.log(`[ImageCompression] Comprimindo: ${file.name} (${(file.size / 1024).toFixed(1)}KB)`)

	try {
		// Criar imagem a partir do arquivo
		const img = await createImageFromFile(file)
		
		// Calcular novas dimensões mantendo aspect ratio
		const { width, height } = calculateDimensions(
			img.width,
			img.height,
			opts.maxWidth,
			opts.maxHeight
		)

		// Criar canvas e desenhar imagem redimensionada
		const canvas = document.createElement('canvas')
		canvas.width = width
		canvas.height = height

		const ctx = canvas.getContext('2d')
		if (!ctx) {
			throw new Error('Não foi possível criar contexto 2D')
		}

		// Usar melhor qualidade de interpolação
		ctx.imageSmoothingEnabled = true
		ctx.imageSmoothingQuality = 'high'
		ctx.drawImage(img, 0, 0, width, height)

		// Converter para JPEG com qualidade especificada
		let quality = opts.quality
		let blob = await canvasToBlob(canvas, 'image/jpeg', quality)

		// Se ainda estiver grande, reduzir qualidade progressivamente
		while (blob.size > opts.maxSizeKB * 1024 && quality > 0.5) {
			quality -= 0.1
			blob = await canvasToBlob(canvas, 'image/jpeg', quality)
			console.log(`[ImageCompression] Reduzindo qualidade para ${(quality * 100).toFixed(0)}%: ${(blob.size / 1024).toFixed(1)}KB`)
		}

		// Criar novo File com nome sanitizado (sem acentos e caracteres especiais)
		const sanitizedName = file.name
			.normalize('NFD')
			.replace(/[\u0300-\u036f]/g, '') // Remove acentos
			.replace(/[^a-zA-Z0-9._-]/g, '_') // Substitui caracteres especiais por _
			.replace(/\.[^.]+$/, '.jpg') // Troca extensão para .jpg
		const compressedFile = new File([blob], sanitizedName, {
			type: 'image/jpeg',
			lastModified: Date.now(),
		})

		const compressionRatio = ((1 - compressedFile.size / file.size) * 100).toFixed(1)
		console.log(
			`[ImageCompression] Concluído: ${(file.size / 1024).toFixed(1)}KB → ${(compressedFile.size / 1024).toFixed(1)}KB (${compressionRatio}% redução)`
		)

		return compressedFile
	} catch (error) {
		console.error('[ImageCompression] Erro ao comprimir:', error)
		// Em caso de erro, retornar arquivo original
		return file
	}
}

/**
 * Cria um elemento Image a partir de um File
 */
function createImageFromFile(file: File): Promise<HTMLImageElement> {
	return new Promise((resolve, reject) => {
		const img = new Image()
		img.onload = () => {
			URL.revokeObjectURL(img.src)
			resolve(img)
		}
		img.onerror = () => {
			URL.revokeObjectURL(img.src)
			reject(new Error('Erro ao carregar imagem'))
		}
		img.src = URL.createObjectURL(file)
	})
}

/**
 * Calcula novas dimensões mantendo aspect ratio
 */
function calculateDimensions(
	originalWidth: number,
	originalHeight: number,
	maxWidth: number,
	maxHeight: number
): { width: number; height: number } {
	let width = originalWidth
	let height = originalHeight

	// Reduzir se exceder largura máxima
	if (width > maxWidth) {
		height = Math.round((height * maxWidth) / width)
		width = maxWidth
	}

	// Reduzir se ainda exceder altura máxima
	if (height > maxHeight) {
		width = Math.round((width * maxHeight) / height)
		height = maxHeight
	}

	return { width, height }
}

/**
 * Converte canvas para Blob
 */
function canvasToBlob(
	canvas: HTMLCanvasElement,
	type: string,
	quality: number
): Promise<Blob> {
	return new Promise((resolve, reject) => {
		canvas.toBlob(
			(blob) => {
				if (blob) {
					resolve(blob)
				} else {
					reject(new Error('Erro ao converter canvas para blob'))
				}
			},
			type,
			quality
		)
	})
}

/**
 * Formata tamanho de arquivo para exibição
 */
export function formatFileSize(bytes: number): string {
	if (bytes < 1024) return `${bytes} B`
	if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
	return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}
