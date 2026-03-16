import { useParams, useNavigate } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import Header from '../components/Header'
import Footer from '../components/Footer'
import VideoPlayer from '../components/VideoPlayer'

export default function VideoPlayerPage() {
	const { videoUrl } = useParams<{ videoUrl: string }>()
	const navigate = useNavigate()

	// Decodificar a URL do vídeo (vem como base64 para evitar problemas com caracteres especiais)
	const decodedVideoUrl = videoUrl ? atob(decodeURIComponent(videoUrl)) : ''

	return (
		<div className="min-h-screen flex flex-col" style={{ background: 'hsl(var(--background))' }}>
			<Header />
			
			<main className="flex-1 container mx-auto px-4 py-8 pt-24">
				<button
					onClick={() => navigate(-1)}
					className="flex items-center gap-2 mb-6 text-muted-foreground hover:text-foreground transition"
				>
					<ArrowLeft size={20} />
					Voltar
				</button>

				<div className="max-w-6xl mx-auto">
					{decodedVideoUrl ? (
						<VideoPlayer 
							url={decodedVideoUrl} 
							title="Vídeo"
							className="rounded-lg overflow-hidden shadow-2xl"
						/>
					) : (
						<div className="aspect-video bg-black rounded-lg flex items-center justify-center text-white">
							<p>URL do vídeo não fornecida</p>
						</div>
					)}
				</div>
			</main>

			<Footer />
		</div>
	)
}
