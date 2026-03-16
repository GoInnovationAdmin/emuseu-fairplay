# Configuração de Domínio Personalizado - Cloudflare R2

Este guia explica como configurar o domínio `goinnovation.ai` para acessar o bucket R2 "Abotts".

## Opção 1: Usando Cloudflare R2 Custom Domains (Recomendado)

### Passo 1: Acessar o Dashboard do R2

1. Acesse o [Cloudflare Dashboard](https://dash.cloudflare.com)
2. Selecione sua conta
3. Vá para **R2** no menu lateral
4. Clique no bucket **Abotts**

### Passo 2: Configurar Custom Domain

1. Na página do bucket, clique na aba **Settings**
2. Role até a seção **Public Access**
3. Clique em **Connect Domain**
4. Digite: `goinnovation.ai` ou `media.goinnovation.ai`
5. Clique em **Continue**
6. Siga as instruções para adicionar os registros DNS necessários

### Passo 3: Adicionar Registros DNS

No Cloudflare DNS (se o domínio estiver no Cloudflare):

1. Vá para **DNS** > **Records**
2. Adicione um registro CNAME:
   - **Type**: CNAME
   - **Name**: `@` (ou `media` se usar subdomínio)
   - **Target**: O valor fornecido pelo Cloudflare R2
   - **Proxy status**: Proxied (laranja)

### Passo 4: Configurar Path no Worker

✅ **Configuração Atual**: O bucket está conectado em `https://abotts.goinnovation.ai`

Arquivos são acessíveis diretamente:
- `https://abotts.goinnovation.ai/index.html`
- `https://abotts.goinnovation.ai/assets/[arquivo]`
- `https://abotts.goinnovation.ai/[qualquer-caminho]`

## Opção 2: Usando Cloudflare Worker como Proxy

Se você preferir ter mais controle sobre as URLs, pode usar um Worker como proxy:

### Criar Worker de Proxy

```typescript
export default {
	async fetch(request: Request, env: any): Promise<Response> {
		const url = new URL(request.url)
		
		// Redirecionar /Abotts/* para o bucket R2
		if (url.pathname.startsWith('/Abotts/')) {
			const key = url.pathname.replace('/Abotts/', '')
			const object = await env.MEDIA_BUCKET.get(key)
			
			if (!object) {
				return new Response('Not Found', { status: 404 })
			}
			
			const headers = new Headers()
			object.writeHttpMetadata(headers)
			headers.set('etag', object.httpEtag)
			headers.set('cache-control', 'public, max-age=31536000')
			
			return new Response(object.body, { headers })
		}
		
		return new Response('Not Found', { status: 404 })
	}
}
```

### Configurar Route no Cloudflare

1. Vá para **Workers & Pages** > **Overview**
2. Selecione seu worker
3. Clique em **Triggers** > **Add route**
4. Configure:
   - **Route**: `goinnovation.ai/Abotts/*`
   - **Zone**: Selecione `goinnovation.ai`

## Opção 3: Usando Cloudflare Pages com Redirects

Se você estiver usando Cloudflare Pages para o frontend:

### Criar arquivo _redirects

```
/Abotts/* https://[bucket-url].r2.cloudflarestorage.com/:splat 200
```

## Verificação

Após configurar, teste o acesso:

```bash
# Fazer upload de um arquivo de teste
wrangler r2 object put Abotts/test.txt --file=test.txt

# Testar acesso via URL
curl https://goinnovation.ai/Abotts/test.txt
```

## Configuração de CORS (Opcional)

Se precisar acessar os arquivos via JavaScript do frontend:

1. No dashboard do R2, vá para o bucket **Abotts**
2. Clique em **Settings** > **CORS Policy**
3. Adicione:

```json
[
  {
    "AllowedOrigins": ["https://goinnovation.ai"],
    "AllowedMethods": ["GET", "HEAD"],
    "AllowedHeaders": ["*"],
    "ExposeHeaders": ["ETag"],
    "MaxAgeSeconds": 3600
  }
]
```

## Comandos Úteis

```bash
# Criar o bucket
wrangler r2 bucket create Abotts

# Listar arquivos no bucket
wrangler r2 object list Abotts

# Fazer upload de arquivo
wrangler r2 object put Abotts/path/to/file.jpg --file=local-file.jpg

# Fazer upload com flag --remote (recomendado)
wrangler r2 object put Abotts/path/to/file.jpg --file=local-file.jpg --remote

# Baixar arquivo
wrangler r2 object get Abotts/path/to/file.jpg --file=downloaded-file.jpg

# Deletar arquivo
wrangler r2 object delete Abotts/path/to/file.jpg
```

## Notas Importantes

1. **Custos**: R2 não cobra por egress (saída de dados), apenas por armazenamento e operações
2. **Cache**: Use o Cloudflare CDN para melhor performance
3. **Segurança**: Configure políticas de acesso apropriadas no bucket
4. **Backup**: Considere fazer backup regular dos arquivos importantes

## Troubleshooting

### Erro: "Bucket not found"
- Verifique se o bucket foi criado: `wrangler r2 bucket list`
- Confirme o nome exato do bucket no `wrangler.toml`

### Erro: "Access denied"
- Verifique se o bucket tem acesso público habilitado (se necessário)
- Confirme as permissões do token de API

### Domínio não resolve
- Aguarde a propagação DNS (pode levar até 24h)
- Verifique os registros DNS no Cloudflare
- Use `dig` ou `nslookup` para verificar: `dig goinnovation.ai`
