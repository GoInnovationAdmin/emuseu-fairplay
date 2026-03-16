import { useState } from 'react'
import { Upload, X, Loader2 } from 'lucide-react'

interface FileUploadProps {
	label: string
	accept?: string
	onUpload: (file: File) => Promise<string>
	value?: string
	onChange: (url: string) => void
	preview?: boolean
	recommendedSize?: string
	aspectRatio?: string
}

export default function FileUpload({ label, accept = 'image/*', onUpload, value, onChange, preview = true, recommendedSize, aspectRatio }: FileUploadProps) {
	const [uploading, setUploading] = useState(false)
	const [error, setError] = useState('')
	const [isDragging, setIsDragging] = useState(false)

	const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
		const file = e.target.files?.[0]
		if (!file) return

		setUploading(true)
		setError('')

		try {
			const url = await onUpload(file)
			onChange(url)
		} catch (err) {
			setError(err instanceof Error ? err.message : 'Erro ao fazer upload')
		} finally {
			setUploading(false)
		}
	}

	const handleRemove = () => {
		onChange('')
		setError('')
	}

	const handleDrop = async (e: React.DragEvent) => {
		e.preventDefault()
		e.stopPropagation()
		setIsDragging(false)

		const file = e.dataTransfer.files?.[0]
		if (!file) return

		// Verificar se o tipo de arquivo é aceito
		if (accept && accept !== '*') {
			const acceptedTypes = accept.split(',').map(t => t.trim())
			const isAccepted = acceptedTypes.some(type => {
				if (type.endsWith('/*')) {
					return file.type.startsWith(type.replace('/*', '/'))
				}
				return file.type === type || file.name.endsWith(type.replace('*', ''))
			})
			if (!isAccepted) {
				setError(`Tipo de arquivo não aceito. Aceitos: ${accept}`)
				return
			}
		}

		setUploading(true)
		setError('')

		try {
			const url = await onUpload(file)
			onChange(url)
		} catch (err) {
			setError(err instanceof Error ? err.message : 'Erro ao fazer upload')
		} finally {
			setUploading(false)
		}
	}

	const handleDragOver = (e: React.DragEvent) => {
		e.preventDefault()
		e.stopPropagation()
		setIsDragging(true)
	}

	const handleDragLeave = (e: React.DragEvent) => {
		e.preventDefault()
		e.stopPropagation()
		setIsDragging(false)
	}

	return (
		<div className="space-y-2">
			<div className="flex items-center justify-between">
				<label className="block text-sm font-medium">{label}</label>
				{(recommendedSize || aspectRatio) && (
					<span className="text-xs text-muted-foreground">
						{recommendedSize && `Recomendado: ${recommendedSize}`}
						{recommendedSize && aspectRatio && ' • '}
						{aspectRatio && `Proporção: ${aspectRatio}`}
					</span>
				)}
			</div>
			
			{value && preview ? (
				<div className="relative inline-block">
					<img 
						src={value} 
						alt="Preview" 
						className="max-w-xs max-h-48 rounded-lg border border-border"
						onError={(e) => {
							e.currentTarget.style.display = 'none'
						}}
					/>
					<button
						type="button"
						onClick={handleRemove}
						className="absolute -top-2 -right-2 bg-destructive text-destructive-foreground rounded-full p-1 hover:bg-destructive/90"
					>
						<X size={16} />
					</button>
				</div>
			) : value ? (
				<div className="flex items-center gap-2">
					<input
						type="text"
						value={value}
						onChange={(e) => onChange(e.target.value)}
						className="flex-1 px-3 py-2 bg-background border border-border rounded-lg"
						placeholder="URL da mídia"
					/>
					<button
						type="button"
						onClick={handleRemove}
						className="px-3 py-2 bg-destructive text-destructive-foreground rounded-lg hover:bg-destructive/90"
					>
						<X size={16} />
					</button>
				</div>
			) : (
				<div 
					className="relative"
					onDrop={handleDrop}
					onDragOver={handleDragOver}
					onDragLeave={handleDragLeave}
				>
					<input
						type="file"
						accept={accept}
						onChange={handleFileChange}
						disabled={uploading}
						className="hidden"
						id={`file-${label}`}
					/>
					<label
						htmlFor={`file-${label}`}
						className={`flex items-center justify-center gap-2 px-4 py-8 border-2 border-dashed rounded-lg cursor-pointer transition ${
							uploading ? 'opacity-50 cursor-not-allowed border-border' : ''
						} ${
							isDragging ? 'border-primary bg-primary/10' : 'border-border hover:border-primary'
						}`}
					>
						{uploading ? (
							<>
								<Loader2 size={20} className="animate-spin" />
								<span>Fazendo upload...</span>
							</>
						) : isDragging ? (
							<>
								<Upload size={20} className="text-primary" />
								<span className="text-primary">Solte o arquivo aqui</span>
							</>
						) : (
							<>
								<Upload size={20} />
								<span>Clique para fazer upload ou arraste o arquivo</span>
							</>
						)}
					</label>
				</div>
			)}

			{error && (
				<p className="text-sm text-destructive">{error}</p>
			)}

			{!value && !uploading && (
				<p className="text-xs text-muted-foreground">
					Ou cole a URL diretamente:
				</p>
			)}
			
			{!value && !uploading && (
				<input
					type="text"
					value={value || ''}
					onChange={(e) => onChange(e.target.value)}
					className="w-full px-3 py-2 bg-background border border-border rounded-lg text-sm"
					placeholder="https://..."
				/>
			)}
		</div>
	)
}
