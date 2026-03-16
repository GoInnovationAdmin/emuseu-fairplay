import { API_URL } from '../config/env'
import { compressImage, isImageFile, formatFileSize } from './imageCompression'

export interface UploadOptions {
	compress?: boolean           // Comprimir imagens automaticamente (default: true)
	maxWidth?: number            // Largura máxima para compressão
	maxHeight?: number           // Altura máxima para compressão
	quality?: number             // Qualidade JPEG (0-1)
	maxSizeKB?: number           // Tamanho máximo em KB
	onProgress?: (status: string) => void  // Callback de progresso
}

export async function uploadFile(file: File, options: UploadOptions = {}): Promise<string> {
	const {
		compress = true,
		maxWidth = 1920,
		maxHeight = 1080,
		quality = 0.85,
		maxSizeKB = 500,
		onProgress,
	} = options

	const token = localStorage.getItem('admin_token')
	if (!token) {
		throw new Error('Token de autenticação não encontrado')
	}

	let fileToUpload = file

	// Comprimir imagem se necessário
	if (compress && isImageFile(file)) {
		onProgress?.(`Comprimindo ${file.name}...`)
		console.log(`[Upload] Tamanho original: ${formatFileSize(file.size)}`)
		
		fileToUpload = await compressImage(file, {
			maxWidth,
			maxHeight,
			quality,
			maxSizeKB,
		})
		
		if (fileToUpload !== file) {
			console.log(`[Upload] Tamanho após compressão: ${formatFileSize(fileToUpload.size)}`)
		}
	}

	onProgress?.(`Enviando ${fileToUpload.name}...`)

	const formData = new FormData()
	formData.append('file', fileToUpload)

	const response = await fetch(`${API_URL}/media/upload`, {
		method: 'POST',
		headers: {
			'Authorization': `Bearer ${token}`,
		},
		body: formData,
	})

	if (!response.ok) {
		const error = await response.json().catch(() => ({ message: 'Erro ao fazer upload' }))
		throw new Error(error.message || 'Erro ao fazer upload')
	}

	const data = await response.json()
	onProgress?.('Upload concluído!')
	return data.data.url
}

/**
 * Upload sem compressão (para arquivos que não devem ser alterados)
 */
export async function uploadFileRaw(file: File): Promise<string> {
	return uploadFile(file, { compress: false })
}
