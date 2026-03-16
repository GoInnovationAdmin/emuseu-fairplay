/**
 * Send password reset email using Resend API
 */
export async function sendPasswordResetEmail(
	email: string,
	resetToken: string,
	resendApiKey: string,
	baseUrl: string = 'https://play.goinnovation.ai',
	siteName: string = 'GoPlay',
	fromEmail: string = 'noreply@goinnovation.ai',
	fromName?: string
): Promise<{ success: boolean; error?: string }> {
	try {
		const resetLink = `${baseUrl}/#/reset-password?token=${resetToken}`

		const emailHtml = `
<!DOCTYPE html>
<html>
<head>
	<meta charset="utf-8">
	<meta name="viewport" content="width=device-width, initial-scale=1.0">
	<title>Recuperação de Senha - ${siteName}</title>
</head>
<body style="margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; background-color: #0f0f0f;">
	<table width="100%" cellpadding="0" cellspacing="0" style="background-color: #0f0f0f; padding: 40px 20px;">
		<tr>
			<td align="center">
				<table width="600" cellpadding="0" cellspacing="0" style="background: linear-gradient(135deg, #1a1a1a 0%, #2d2d2d 100%); border-radius: 16px; overflow: hidden; box-shadow: 0 10px 40px rgba(0,0,0,0.5);">
					<!-- Header -->
					<tr>
						<td style="padding: 40px 40px 20px; text-align: center; background: linear-gradient(135deg, #e50914 0%, #b20710 100%);">
							<h1 style="margin: 0; color: #ffffff; font-size: 32px; font-weight: 700; text-shadow: 0 2px 4px rgba(0,0,0,0.3);">
								${siteName}
							</h1>
						</td>
					</tr>
					
					<!-- Content -->
					<tr>
						<td style="padding: 40px;">
							<h2 style="margin: 0 0 20px; color: #ffffff; font-size: 24px; font-weight: 600;">
								Recuperação de Senha
							</h2>
							
							<p style="margin: 0 0 20px; color: #b3b3b3; font-size: 16px; line-height: 1.6;">
								Olá,
							</p>
							
							<p style="margin: 0 0 20px; color: #b3b3b3; font-size: 16px; line-height: 1.6;">
								Recebemos uma solicitação para redefinir a senha da sua conta no ${siteName}. 
								Clique no botão abaixo para criar uma nova senha:
							</p>
							
							<!-- Button -->
							<table width="100%" cellpadding="0" cellspacing="0" style="margin: 30px 0;">
								<tr>
									<td align="center">
										<a href="${resetLink}" style="display: inline-block; padding: 16px 40px; background: linear-gradient(135deg, #e50914 0%, #b20710 100%); color: #ffffff; text-decoration: none; font-size: 16px; font-weight: 600; border-radius: 8px; box-shadow: 0 4px 12px rgba(229, 9, 20, 0.4); transition: all 0.3s ease;">
										Redefinir Senha
										</a>
									</td>
								</tr>
							</table>
							
							<p style="margin: 20px 0; color: #b3b3b3; font-size: 14px; line-height: 1.6;">
								Ou copie e cole este link no seu navegador:
							</p>
							
							<p style="margin: 0 0 20px; padding: 12px; background-color: #1a1a1a; border-radius: 6px; color: #e50914; font-size: 13px; word-break: break-all; border: 1px solid #333;">
								${resetLink}
							</p>
							
							<div style="margin: 30px 0; padding: 16px; background-color: rgba(229, 9, 20, 0.1); border-left: 4px solid #e50914; border-radius: 4px;">
								<p style="margin: 0; color: #ffffff; font-size: 14px; font-weight: 600;">
									⏱️ Este link expira em 10 minutos
								</p>
							</div>
							
							<p style="margin: 20px 0 0; color: #808080; font-size: 14px; line-height: 1.6;">
								Se você não solicitou a redefinição de senha, ignore este e-mail. 
								Sua senha permanecerá inalterada.
							</p>
						</td>
					</tr>
					
					<!-- Footer -->
					<tr>
						<td style="padding: 30px 40px; background-color: #0f0f0f; border-top: 1px solid #333;">
							<p style="margin: 0; color: #666; font-size: 12px; text-align: center; line-height: 1.6;">
								© ${new Date().getFullYear()} ${siteName}. Todos os direitos reservados.
							</p>
							<p style="margin: 10px 0 0; color: #666; font-size: 12px; text-align: center;">
								Este é um e-mail automático. Por favor, não responda.
							</p>
						</td>
					</tr>
				</table>
			</td>
		</tr>
	</table>
</body>
</html>
		`

		const emailText = `
Recuperação de Senha - ${siteName}

Olá,

Recebemos uma solicitação para redefinir a senha da sua conta no ${siteName}.

Clique no link abaixo para criar uma nova senha:
${resetLink}

⏱️ Este link expira em 10 minutos.

Se você não solicitou a redefinição de senha, ignore este e-mail. Sua senha permanecerá inalterada.

© ${new Date().getFullYear()} ${siteName}. Todos os direitos reservados.
		`

		const senderName = fromName || siteName
		const response = await fetch('https://api.resend.com/emails', {
			method: 'POST',
			headers: {
				'Authorization': `Bearer ${resendApiKey}`,
				'Content-Type': 'application/json',
			},
			body: JSON.stringify({
				from: `${senderName} <${fromEmail}>`,
				to: [email],
				subject: `Recuperação de Senha - ${siteName}`,
				html: emailHtml,
				text: emailText,
			}),
		})

		if (!response.ok) {
			const error = await response.text()
			console.error('Resend API error:', error)
			return { success: false, error: 'Failed to send email' }
		}

		return { success: true }
	} catch (error) {
		console.error('Email sending error:', error)
		return { success: false, error: error instanceof Error ? error.message : 'Unknown error' }
	}
}

/**
 * Send email verification email using Resend API
 */
export async function sendEmailVerification(
	email: string,
	verificationToken: string,
	resendApiKey: string,
	baseUrl: string = 'https://play.goinnovation.ai',
	siteName: string = 'GoPlay',
	fromEmail: string = 'noreply@goinnovation.ai',
	fromName?: string
): Promise<{ success: boolean; error?: string }> {
	try {
		const verificationLink = `${baseUrl}/#/verify-email?token=${verificationToken}`

		const emailHtml = `
<!DOCTYPE html>
<html>
<head>
	<meta charset="utf-8">
	<meta name="viewport" content="width=device-width, initial-scale=1.0">
	<title>Confirme seu Email - ${siteName}</title>
</head>
<body style="margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; background-color: #0f0f0f;">
	<table width="100%" cellpadding="0" cellspacing="0" style="background-color: #0f0f0f; padding: 40px 20px;">
		<tr>
			<td align="center">
				<table width="600" cellpadding="0" cellspacing="0" style="background: linear-gradient(135deg, #1a1a1a 0%, #2d2d2d 100%); border-radius: 16px; overflow: hidden; box-shadow: 0 10px 40px rgba(0,0,0,0.5);">
					<tr>
						<td style="padding: 40px 40px 20px; text-align: center; background: linear-gradient(135deg, #e50914 0%, #b20710 100%);">
							<h1 style="margin: 0; color: #ffffff; font-size: 32px; font-weight: 700; text-shadow: 0 2px 4px rgba(0,0,0,0.3);">
								${siteName}
							</h1>
						</td>
					</tr>
					<tr>
						<td style="padding: 40px;">
							<h2 style="margin: 0 0 20px; color: #ffffff; font-size: 24px; font-weight: 600;">
								✉️ Confirme seu Email
							</h2>
							<p style="margin: 0 0 20px; color: #b3b3b3; font-size: 16px; line-height: 1.6;">
								Olá!
							</p>
							<p style="margin: 0 0 20px; color: #b3b3b3; font-size: 16px; line-height: 1.6;">
								Obrigado por se cadastrar no ${siteName}! Para completar seu cadastro e ativar sua conta, 
								clique no botão abaixo para confirmar seu endereço de email:
							</p>
							<table width="100%" cellpadding="0" cellspacing="0" style="margin: 30px 0;">
								<tr>
									<td align="center">
										<a href="${verificationLink}" style="display: inline-block; padding: 16px 40px; background: linear-gradient(135deg, #e50914 0%, #b20710 100%); color: #ffffff; text-decoration: none; font-size: 16px; font-weight: 600; border-radius: 8px; box-shadow: 0 4px 12px rgba(229, 9, 20, 0.4);">
										✓ Confirmar Email
										</a>
									</td>
								</tr>
							</table>
							<p style="margin: 20px 0; color: #b3b3b3; font-size: 14px; line-height: 1.6;">
								Ou copie e cole este link no seu navegador:
							</p>
							<p style="margin: 0 0 20px; padding: 12px; background-color: #1a1a1a; border-radius: 6px; color: #e50914; font-size: 13px; word-break: break-all; border: 1px solid #333;">
								${verificationLink}
							</p>
							<div style="margin: 30px 0; padding: 16px; background-color: rgba(229, 9, 20, 0.1); border-left: 4px solid #e50914; border-radius: 4px;">
								<p style="margin: 0; color: #ffffff; font-size: 14px; font-weight: 600;">
									⏱️ Este link expira em 24 horas
								</p>
							</div>
							<p style="margin: 20px 0 0; color: #808080; font-size: 14px; line-height: 1.6;">
								Se você não criou uma conta no ${siteName}, ignore este e-mail.
							</p>
						</td>
					</tr>
					<tr>
						<td style="padding: 30px 40px; background-color: #0f0f0f; border-top: 1px solid #333;">
							<p style="margin: 0; color: #666; font-size: 12px; text-align: center; line-height: 1.6;">
								© ${new Date().getFullYear()} ${siteName}. Todos os direitos reservados.
							</p>
							<p style="margin: 10px 0 0; color: #666; font-size: 12px; text-align: center;">
								Este é um e-mail automático. Por favor, não responda.
							</p>
						</td>
					</tr>
				</table>
			</td>
		</tr>
	</table>
</body>
</html>
		`

		const emailText = `
Confirme seu Email - ${siteName}

Olá!

Obrigado por se cadastrar no ${siteName}! Para completar seu cadastro e ativar sua conta, clique no link abaixo:

${verificationLink}

⏱️ Este link expira em 24 horas.

Se você não criou uma conta no ${siteName}, ignore este e-mail.

© ${new Date().getFullYear()} ${siteName}. Todos os direitos reservados.
		`

		const senderName = fromName || siteName
		const response = await fetch('https://api.resend.com/emails', {
			method: 'POST',
			headers: {
				'Authorization': `Bearer ${resendApiKey}`,
				'Content-Type': 'application/json',
			},
			body: JSON.stringify({
				from: `${senderName} <${fromEmail}>`,
				to: [email],
				subject: `Confirme seu Email - ${siteName}`,
				html: emailHtml,
				text: emailText,
			}),
		})

		if (!response.ok) {
			const error = await response.text()
			console.error('Resend API error:', error)
			return { success: false, error: 'Failed to send email' }
		}

		return { success: true }
	} catch (error) {
		console.error('Email sending error:', error)
		return { success: false, error: error instanceof Error ? error.message : 'Unknown error' }
	}
}
