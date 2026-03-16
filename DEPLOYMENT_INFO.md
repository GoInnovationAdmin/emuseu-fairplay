# Informações de Deploy - AbottsPlay

## ✅ Status do Deploy

**Data do Deploy**: 20 de Novembro de 2025

### 🌐 URLs de Produção

- **API Backend**: `https://abottsplay-api.guerra-996.workers.dev`
- **Bucket R2**: `https://abotts.goinnovation.ai`
- **Frontend**: `https://abotts.goinnovation.ai/index.html`

### 📦 Recursos Cloudflare

#### Worker API
- **Nome**: `abottsplay-api`
- **URL**: `https://abottsplay-api.guerra-996.workers.dev`
- **Version ID**: `f4b2d6f7-ce31-4c1f-b499-adfe5c78a9af`
- **Account ID**: `9968332d64c09b683aa94f2361af9019`

#### Banco de Dados D1
- **Nome**: `abottsplay-db`
- **Database ID**: `83073d07-82ec-4572-974f-977519f46da0`
- **Região**: ENAM (Eastern North America)
- **Tabelas**: 7 (categories, content_types, content, seasons, episodes, banners, settings)
- **Registros Iniciais**: 58 rows

#### Bucket R2
- **Nome**: `abotts`
- **Domínio Personalizado**: `abotts.goinnovation.ai`
- **Storage Class**: Standard
- **Arquivos Deployed**:
  - `index.html` (0.56 kB)
  - `assets/index-BbIbIFbL.js` (234.46 kB)
  - `assets/index-DoqRkxlz.css` (16.33 kB)

## 🔗 Endpoints da API

Base URL: `https://abottsplay-api.guerra-996.workers.dev`

### Públicos (GET)
- `GET /api/content` - Listar conteúdos
- `GET /api/content/:slug` - Detalhes de conteúdo
- `GET /api/categories` - Listar categorias
- `GET /api/categories/:slug` - Detalhes de categoria
- `GET /api/banners` - Listar banners
- `GET /api/settings` - Configurações públicas

### Protegidos (Requer Admin Token)
- `POST /api/content` - Criar conteúdo
- `PUT /api/content/:id` - Atualizar conteúdo
- `DELETE /api/content/:id` - Deletar conteúdo
- `POST /api/categories` - Criar categoria
- `PUT /api/categories/:id` - Atualizar categoria
- `DELETE /api/categories/:id` - Deletar categoria
- `POST /api/banners` - Criar banner
- `PUT /api/banners/:id` - Atualizar banner
- `DELETE /api/banners/:id` - Deletar banner
- `POST /api/media/upload` - Upload de mídia
- `DELETE /api/media/:key` - Deletar mídia

## 🔐 Autenticação Admin

Para acessar endpoints protegidos, adicione o header:
```
Authorization: Bearer [ADMIN_SECRET_KEY]
```

**Nota**: Configure o `ADMIN_SECRET_KEY` como secret no Worker:
```bash
wrangler secret put ADMIN_SECRET_KEY
```

## 📊 Estrutura do Banco de Dados

### Tabelas Criadas

1. **content_types** - Tipos de conteúdo (movie, series, documentary)
2. **categories** - Categorias de conteúdo
3. **content** - Conteúdos principais
4. **seasons** - Temporadas (para séries)
5. **episodes** - Episódios (para séries)
6. **banners** - Banners do hero/carousel
7. **settings** - Configurações do site

### Dados Iniciais

- 3 tipos de conteúdo (Filme, Série, Documentário)
- 2 configurações padrão (site_name, site_description)

## 🚀 Como Atualizar

### Atualizar Worker API
```bash
wrangler deploy
```

### Atualizar Frontend
```bash
# Build
npm run build

# Upload para R2
wrangler r2 object put abotts/index.html --file=dist/index.html --content-type="text/html" --remote
wrangler r2 object put abotts/assets/[arquivo].js --file=dist/assets/[arquivo].js --content-type="application/javascript" --remote
wrangler r2 object put abotts/assets/[arquivo].css --file=dist/assets/[arquivo].css --content-type="text/css" --remote
```

### Executar Nova Migration
```bash
wrangler d1 execute abottsplay-db --remote --file=./migrations/[arquivo].sql
```

## 📝 Variáveis de Ambiente

### Produção (.env.production)
```env
VITE_API_URL=https://abottsplay-api.guerra-996.workers.dev/api
VITE_R2_PUBLIC_URL=https://abotts.goinnovation.ai
```

### Worker Secrets
```bash
# Configurar secret do admin
wrangler secret put ADMIN_SECRET_KEY
```

## 🧪 Testes

### Testar API
```bash
# Listar categorias
curl https://abottsplay-api.guerra-996.workers.dev/api/categories

# Listar conteúdos
curl https://abottsplay-api.guerra-996.workers.dev/api/content

# Criar conteúdo (com auth)
curl -X POST https://abottsplay-api.guerra-996.workers.dev/api/content \
  -H "Authorization: Bearer [TOKEN]" \
  -H "Content-Type: application/json" \
  -d '{"title":"Teste","slug":"teste",...}'
```

### Testar Frontend
```bash
# Acessar no navegador
open https://abotts.goinnovation.ai/index.html
```

## 📈 Monitoramento

### Ver Logs do Worker
```bash
wrangler tail abottsplay-api
```

### Verificar Uso do D1
```bash
# Ver dados
wrangler d1 execute abottsplay-db --remote --command "SELECT COUNT(*) FROM content"

# Ver estrutura
wrangler d1 execute abottsplay-db --remote --command "SELECT name FROM sqlite_master WHERE type='table'"
```

### Verificar Arquivos no R2
```bash
# Listar arquivos (via API ou dashboard)
# Dashboard: https://dash.cloudflare.com > R2 > abotts
```

## 🔧 Troubleshooting

### Worker não responde
1. Verificar logs: `wrangler tail abottsplay-api`
2. Verificar bindings no dashboard
3. Re-deploy: `wrangler deploy`

### Banco de dados vazio
1. Verificar migrations: `wrangler d1 execute abottsplay-db --remote --command "SELECT * FROM content_types"`
2. Re-executar migrations se necessário

### Arquivos R2 não acessíveis
1. Verificar configuração do domínio personalizado no dashboard
2. Verificar CORS se necessário
3. Verificar se os arquivos foram enviados corretamente

## 📞 Suporte

- **Cloudflare Dashboard**: https://dash.cloudflare.com
- **Account**: guerra@goinnovation.ai
- **Documentação**: Ver README.md e SETUP.md
