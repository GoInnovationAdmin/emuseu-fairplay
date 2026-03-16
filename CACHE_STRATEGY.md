# Estratégia de Cache - AbottsPlay

## Arquitetura de Entrega de Mídia

Todas as imagens e vídeos do projeto são servidos através do **Cloudflare Worker Frontend** (`abottsplay-frontend`), que atua como proxy inteligente entre o usuário e o bucket R2.

### Fluxo de Requisição

```
Usuário → https://abotts.goinnovation.ai/[arquivo] → Worker Frontend → R2 Bucket → Cache CDN Cloudflare → Usuário
```

### Vantagens

1. **Cache Agressivo**: Imagens são cacheadas por 1 ano (31536000 segundos)
2. **CDN Global**: Cloudflare distribui automaticamente para edge locations
3. **Headers Otimizados**: ETag, Cache-Control, CORS configurados automaticamente
4. **Sem Acesso Direto ao R2**: Bucket privado, acesso apenas via worker

## Configuração de Cache por Tipo de Arquivo

### Imagens (1 ano de cache)
- Extensões: `.jpg`, `.jpeg`, `.png`, `.gif`, `.webp`, `.avif`, `.svg`, `.ico`, `.bmp`, `.tiff`
- Cache-Control: `public, max-age=31536000`
- Exemplo: `https://abotts.goinnovation.ai/1763751289873-wv247i.avif`

### Vídeos (1 ano de cache)
- Extensões: `.mp4`, `.webm`, `.mov`, `.avi`, `.mkv`
- Cache-Control: `public, max-age=31536000`

### Assets JS/CSS (1 ano de cache + immutable)
- Padrão: `assets/*.js`, `assets/*.css`
- Cache-Control: `public, max-age=31536000, immutable`
- Exemplo: `https://abotts.goinnovation.ai/assets/index-fXnyB1DE.js`

### HTML e outros (1 hora de cache)
- Arquivos: `index.html`, etc
- Cache-Control: `public, max-age=3600`

## Worker Frontend

**Arquivo**: `src/worker/frontend.ts`
**Config**: `wrangler-frontend.toml`
**Deploy**: `wrangler deploy --config wrangler-frontend.toml`

### Funcionalidades

1. **Servir arquivos do R2**: Busca arquivos no bucket `abotts`
2. **SPA Fallback**: Retorna `index.html` para rotas React Router
3. **Cache Headers**: Adiciona headers de cache apropriados
4. **CORS**: Permite acesso cross-origin
5. **ETag**: Suporte para validação de cache

## URLs de Mídia

### ✅ Correto (via Worker)
```
https://abotts.goinnovation.ai/foto.jpg
https://abotts.goinnovation.ai/1763751289873-wv247i.avif
https://abotts.goinnovation.ai/assets/index-fXnyB1DE.js
```

### ❌ Incorreto (acesso direto ao R2)
```
https://pub-xxxxx.r2.dev/foto.jpg  # NÃO USAR!
```

## Upload de Mídia

Quando uma imagem é enviada via admin:

1. **POST** `/api/media/upload` → Worker API
2. Worker salva no R2 bucket `abotts`
3. Retorna URL: `https://abotts.goinnovation.ai/[filename]`
4. Frontend usa essa URL
5. Primeira requisição: Worker busca do R2 e cacheia
6. Próximas requisições: Servidas do cache CDN (instantâneo)

## Verificação de Cache

### No Browser DevTools (Network tab)

1. **Primeira requisição**:
   - Status: `200 OK`
   - `cf-cache-status: MISS` ou `DYNAMIC`
   - Tempo: ~100-300ms

2. **Segunda requisição** (após cache):
   - Status: `200 OK` ou `304 Not Modified`
   - `cf-cache-status: HIT`
   - Tempo: ~10-50ms (servido do edge)

### Headers Esperados

```
cache-control: public, max-age=31536000
cf-cache-status: HIT
etag: "xxxxx"
access-control-allow-origin: *
```

## Invalidação de Cache

### Método 1: Novo Upload (Recomendado)
- Cada upload gera um nome único com timestamp
- Exemplo: `1763751289873-wv247i.avif`
- Novo arquivo = nova URL = sem cache antigo

### Método 2: Purge Manual (se necessário)
```bash
# Via Cloudflare Dashboard
# Cache → Purge Everything
# ou
# Purge by URL
```

### Método 3: Versioning de Assets
- Assets JS/CSS já usam hash no nome
- Exemplo: `index-fXnyB1DE.js`
- Build novo = hash novo = cache busted automaticamente

## Monitoramento

### Logs do Worker
```bash
wrangler tail --config wrangler-frontend.toml
```

### Métricas Cloudflare Dashboard
- Requests por segundo
- Cache hit ratio
- Bandwidth savings
- Edge response time

## Troubleshooting

### Imagem não carrega
1. Verificar se arquivo existe no R2: `wrangler r2 object get abotts/[filename]`
2. Verificar logs do worker: `wrangler tail --config wrangler-frontend.toml`
3. Testar URL diretamente: `curl -I https://abotts.goinnovation.ai/[filename]`

### Cache não funciona
1. Verificar header `cache-control` na resposta
2. Verificar `cf-cache-status` (deve ser `HIT` após primeira requisição)
3. Limpar cache do browser (Ctrl+Shift+R)
4. Verificar se extensão do arquivo está na regex do worker

### Performance lenta
1. Verificar `cf-cache-status: HIT` (se `MISS`, cache não está funcionando)
2. Verificar tamanho do arquivo (comprimir se necessário)
3. Considerar usar formato mais eficiente (WebP, AVIF)

## Boas Práticas

1. ✅ **Sempre usar URLs via worker** (`abotts.goinnovation.ai`)
2. ✅ **Comprimir imagens** antes do upload
3. ✅ **Usar formatos modernos** (WebP, AVIF)
4. ✅ **Deixar o worker gerenciar cache** (não adicionar query strings desnecessárias)
5. ❌ **Nunca usar URLs diretas do R2**
6. ❌ **Não adicionar `?v=` ou cache busting manual** (upload novo já gera nome único)

## Resumo

**Todas as imagens e vídeos são servidos via Cloudflare Worker Frontend com cache agressivo de 1 ano, distribuídos globalmente pela CDN do Cloudflare, garantindo performance máxima e custos mínimos de bandwidth.**
