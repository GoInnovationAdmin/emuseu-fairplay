# 🔒 Implementação de Segurança - GoPlay

**Data**: 25/11/2024
**Status**: ✅ Implementado e Deployado

---

## 🛡️ Proteções Implementadas

### 1. Validação de Origem (CORS Restrito)

#### Worker API (`src/worker/utils/cors.ts`)

**Domínios Permitidos:**
```typescript
const ALLOWED_ORIGINS = [
  'https://play.goinnovation.ai',  // Produção
  'http://localhost:5173',         // Dev local (Vite)
  'http://localhost:3000',         // Dev alternativo
]
```

**Funcionalidades:**
- ✅ CORS dinâmico baseado na origem da requisição
- ✅ Validação de `Origin` header
- ✅ Fallback para validação de `Referer`
- ✅ Permite requisições GET sem origem (curl, Postman)
- ✅ Bloqueia POST/PUT/DELETE de origens não autorizadas

**Função de Validação:**
```typescript
export function validateRequest(request: Request): { valid: boolean; error?: string }
```

**Comportamento:**
- ✅ GET requests: Permitidas de qualquer origem
- ✅ POST/PUT/DELETE: Apenas de domínios autorizados
- ✅ OPTIONS (preflight): Sempre permitido com CORS correto

---

### 2. Proteção Contra Hotlinking

#### Worker Frontend (`src/worker/frontend.ts`)

**Domínios Permitidos:**
```typescript
const ALLOWED_DOMAINS = [
  'play.goinnovation.ai',
  'localhost',
]
```

**Funcionalidades:**
- ✅ Valida `Referer` header para arquivos de mídia
- ✅ Bloqueia acesso de sites externos
- ✅ Permite acesso direto (navegação normal)
- ✅ Log de tentativas de hotlinking bloqueadas

**Arquivos Protegidos:**
- Imagens: `.jpg`, `.jpeg`, `.png`, `.gif`, `.webp`, `.avif`, `.svg`
- Vídeos: `.mp4`, `.webm`, `.mov`

**Resposta ao Bloqueio:**
```
HTTP 403 Forbidden
"Forbidden: Hotlinking not allowed"
```

---

### 3. Logging de Segurança

**Worker API:**
```typescript
console.log('🚫 Request blocked:', {
  origin,
  referer,
  method,
  path
})
```

**Worker Frontend:**
```typescript
console.log('🚫 Hotlinking blocked:', {
  path,
  referer,
  ip: request.headers.get('CF-Connecting-IP')
})
```

**Como Ver Logs:**
```bash
# Worker API
wrangler tail abottsplay-api

# Worker Frontend
wrangler tail --config wrangler-frontend.toml
```

---

## 🔍 Testes de Segurança

### Teste 1: Requisição Autorizada (OK)
```bash
curl -X POST https://api.play.goinnovation.ai/api/content \
  -H "Origin: https://play.goinnovation.ai" \
  -H "Authorization: Bearer TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"title":"Test"}'

# Resultado esperado: 200 OK (se autenticado)
```

### Teste 2: Requisição Não Autorizada (Bloqueada)
```bash
curl -X POST https://api.play.goinnovation.ai/api/content \
  -H "Origin: https://site-malicioso.com" \
  -H "Content-Type: application/json" \
  -d '{"title":"Test"}'

# Resultado esperado: 403 Forbidden
# "Origin not allowed. This API only accepts requests from authorized domains."
```

### Teste 3: GET Público (Permitido)
```bash
curl https://api.play.goinnovation.ai/api/content

# Resultado esperado: 200 OK (dados públicos)
```

### Teste 4: Hotlinking (Bloqueado)
```bash
curl https://play.goinnovation.ai/imagem.jpg \
  -H "Referer: https://site-externo.com"

# Resultado esperado: 403 Forbidden
# "Forbidden: Hotlinking not allowed"
```

### Teste 5: Acesso Direto a Mídia (Permitido)
```bash
curl https://play.goinnovation.ai/imagem.jpg

# Resultado esperado: 200 OK (imagem)
```

---

## 📊 Matriz de Permissões

### Worker API

| Método | Origem Autorizada | Origem Não Autorizada | Sem Origem |
|--------|-------------------|----------------------|------------|
| GET    | ✅ Permitido      | ✅ Permitido         | ✅ Permitido |
| POST   | ✅ Permitido*     | ❌ Bloqueado (403)   | ❌ Bloqueado (403) |
| PUT    | ✅ Permitido*     | ❌ Bloqueado (403)   | ❌ Bloqueado (403) |
| DELETE | ✅ Permitido*     | ❌ Bloqueado (403)   | ❌ Bloqueado (403) |
| OPTIONS| ✅ Permitido      | ✅ Permitido         | ✅ Permitido |

*Requer token de autenticação válido

### Worker Frontend

| Tipo de Arquivo | Referer Autorizado | Referer Não Autorizado | Sem Referer |
|-----------------|-------------------|----------------------|-------------|
| HTML/CSS/JS     | ✅ Permitido      | ✅ Permitido         | ✅ Permitido |
| Imagens         | ✅ Permitido      | ❌ Bloqueado (403)   | ✅ Permitido |
| Vídeos          | ✅ Permitido      | ❌ Bloqueado (403)   | ✅ Permitido |

---

## 🔐 Camadas de Segurança

### Camada 1: Cloudflare
- ✅ DDoS Protection
- ✅ WAF (Web Application Firewall)
- ✅ Bot Management
- ✅ Rate Limiting (Cloudflare)
- ✅ SSL/TLS

### Camada 2: Worker (Implementado)
- ✅ Validação de Origem (CORS)
- ✅ Proteção contra Hotlinking
- ✅ Logging de Segurança

### Camada 3: Aplicação
- ✅ Autenticação Bearer Token
- ✅ Validação de Entrada
- ✅ Sanitização de Dados

---

## ⚙️ Configuração

### Adicionar Novo Domínio Autorizado

**Worker API (`src/worker/utils/cors.ts`):**
```typescript
const ALLOWED_ORIGINS = [
  'https://play.goinnovation.ai',
  'https://novo-dominio.com',  // Adicionar aqui
  'http://localhost:5173',
]
```

**Worker Frontend (`src/worker/frontend.ts`):**
```typescript
const ALLOWED_DOMAINS = [
  'play.goinnovation.ai',
  'novo-dominio.com',  // Adicionar aqui
  'localhost',
]
```

**Após modificar:**
```bash
npm run deploy:worker
wrangler deploy --config wrangler-frontend.toml
```

---

## 🚨 Monitoramento

### Ver Tentativas de Acesso Bloqueadas

```bash
# Worker API
wrangler tail abottsplay-api | grep "🚫"

# Worker Frontend
wrangler tail --config wrangler-frontend.toml | grep "🚫"
```

### Métricas no Dashboard Cloudflare

1. Acessar: https://dash.cloudflare.com
2. Workers & Pages → `abottsplay-api` ou `goplay-frontend`
3. Metrics → Ver:
   - Requests por segundo
   - Erros (403, 500)
   - Latência
   - Bandwidth

---

## 📝 Boas Práticas

### ✅ Implementado
- ✅ CORS restrito a domínios específicos
- ✅ Validação de origem em requisições mutáveis
- ✅ Proteção contra hotlinking
- ✅ Logging de tentativas bloqueadas
- ✅ Headers de segurança (Cache-Control, CORS)

### 🔄 Recomendações Futuras
- [ ] Rate Limiting por IP (Cloudflare Workers KV)
- [ ] Captcha para endpoints sensíveis
- [ ] IP Whitelist para admin
- [ ] Signed URLs para mídia privada
- [ ] Content Security Policy (CSP) headers
- [ ] Subresource Integrity (SRI) para assets

---

## 🛠️ Troubleshooting

### Problema: "Origin not allowed"
**Causa**: Origem não está na lista ALLOWED_ORIGINS
**Solução**: Adicionar domínio em `src/worker/utils/cors.ts`

### Problema: "Hotlinking not allowed"
**Causa**: Referer não autorizado
**Solução**: 
1. Verificar se está acessando do domínio correto
2. Adicionar domínio em `src/worker/frontend.ts`

### Problema: CORS error no browser
**Causa**: Preflight OPTIONS não está retornando headers corretos
**Solução**: Verificar se `getCorsHeaders()` está sendo usado

---

## 📚 Referências

- [Cloudflare Workers Security](https://developers.cloudflare.com/workers/platform/security/)
- [CORS Best Practices](https://developer.mozilla.org/en-US/docs/Web/HTTP/CORS)
- [OWASP Security Guidelines](https://owasp.org/www-project-web-security-testing-guide/)

---

## ✅ Status de Deploy

- ✅ Worker API: Version `3bf6ed34-e07d-4c80-81ca-0489ec1f08e6`
- ✅ Worker Frontend: Version `f728285f-6894-416f-ab78-c70e205cc0d9`
- ✅ Proteções ativas e funcionando
- ✅ Logs habilitados

**Última Atualização**: 25/11/2024 09:59 AM
**Status**: 🔒 Seguro e Protegido
