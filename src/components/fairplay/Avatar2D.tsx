import './Avatar2D.css'

type Avatar2DProps = {
	isSpeaking: boolean
	isThinking: boolean
	isWaving: boolean
}

export default function Avatar2D({ isSpeaking, isThinking, isWaving }: Avatar2DProps) {
	const state = isWaving ? 'waving' : isThinking ? 'thinking' : isSpeaking ? 'speaking' : 'idle'

	return (
		<div className={`avatar2d-container avatar2d--${state}`}>
			{/* Modern robot/AI assistant avatar */}
			<div className="avatar2d-character">
				{/* Glow effect */}
				<div className="avatar2d-glow"></div>

				{/* Head/Face circle */}
				<div className="avatar2d-face">
					{/* Eyes */}
					<div className="avatar2d-eyes">
						<div className="avatar2d-eye avatar2d-eye-left">
							<div className="avatar2d-pupil"></div>
						</div>
						<div className="avatar2d-eye avatar2d-eye-right">
							<div className="avatar2d-pupil"></div>
						</div>
					</div>

					{/* Mouth */}
					<div className="avatar2d-mouth"></div>

					{/* Antenna */}
					<div className="avatar2d-antenna">
						<div className="avatar2d-antenna-ball"></div>
					</div>
				</div>

				{/* Body */}
				<div className="avatar2d-body-wrap">
					<div className="avatar2d-body"></div>

					{/* Arms */}
					<div className="avatar2d-arm avatar2d-arm-left">
						<div className="avatar2d-hand"></div>
					</div>
					<div className="avatar2d-arm avatar2d-arm-right">
						<div className="avatar2d-hand"></div>
					</div>
				</div>
			</div>

			{isThinking && (
				<div className="avatar2d-thinking-dots">
					<span></span>
					<span></span>
					<span></span>
				</div>
			)}
		</div>
	)
}
