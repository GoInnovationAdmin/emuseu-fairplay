# Guia Completo de Migração de Domínio - GoPlay

> ⚠️ **IMPORTANTE**: Este projeto foi refatorado para usar variáveis de ambiente.
> URLs não estão mais hardcoded no código. Ver [URL_REFACTORING_GUIDE.md](./URL_REFACTORING_GUIDE.md)

## 📋 Índice
1. [Visão Geral](#visão-geral)
2. [✨ NOVO: Migração Simplificada](#-novo-migração-simplificada)
3. [Infraestrutura Cloudflare](#infraestrutura-cloudflare)
4. [Arquivos de Configuração](#arquivos-de-configuração)
5. [Código Frontend](#código-frontend)
6. [Código Backend](#código-backend)
7. [Scripts e Automação](#scripts-e-automação)
8. [Documentação](#documentação)
9. [Checklist de Migração](#checklist-de-migração)
10. [Ordem de Execução](#ordem-de-execução)

---

## 🎯 Visão Geral

### Domínios Atuais
- **Frontend (R2)**: `https://abotts.goinnovation.ai`
- **API (Worker)**: `https://abottsplay-api.guerra-996.workers.dev`

### Novo Domínio (Exemplo: play.goinnovation.ai)
- **Frontend (R2)**: `https://play.goinnovation.ai`
- **API (Worker)**: `https://api.play.goinnovation.ai`

### Componentes a Migrar
- ✅ Cloudflare Worker (API)
- ✅ Cloudflare R2 Bucket (Frontend estático + mídia)
- ✅ Cloudflare D1 Database (pode ser mantido ou migrado)
- ✅ Custom Domain no R2
- ✅ Variáveis de ambiente
- ✅ ~~Código-fonte (82+ referências hardcoded)~~ **RESOLVIDO**: Agora usa variáveis de ambiente!

---

## ✨ NOVO: Migração Simplificada

### 🎉 URLs Refatoradas para Variáveis de Ambiente

**Antes da refatoração:**
- ❌ 71 URLs hardcoded em 22+ arquivos
- ❌ Migração exigia editar manualmente todos os arquivos
- ❌ Propenso a erros

**Depois da refatoração:**
- ✅ 0 URLs hardcoded no código
- ✅ Todas as URLs vêm de variáveis de ambiente
- ✅ Migração = apenas atualizar 2 arquivos de configuração

### Processo Simplificado de Migração

#### Passo 1: Atualizar Variáveis de Ambiente

**Arquivo: `.env.production`**
```bash
# ANTES
VITE_API_URL=https://abottsplay-api.guerra-996.workers.dev/api
VITE_R2_PUBLIC_URL=https://abotts.goinnovation.ai

# DEPOIS
VITE_API_URL=https://api.play.goinnovation.ai/api
VITE_R2_PUBLIC_URL=https://play.goinnovation.ai
```

**Arquivo: `wrangler.toml`**
```toml
# ANTES
bucket_name = "abotts"

[vars]
ENVIRONMENT = "production"

# DEPOIS
bucket_name = "play"

[vars]
ENVIRONMENT = "production"
R2_PUBLIC_URL = "https://play.goinnovation.ai"
```

#### Passo 2: Build e Deploy
```bash
npm run build
npm run deploy:worker
```

**Pronto!** Não precisa editar 22+ arquivos manualmente. 🎉

### Documentação da Refatoração
- 📖 [URL_REFACTORING_GUIDE.md](./URL_REFACTORING_GUIDE.md) - Guia completo
- 📋 [REFACTORING_SUMMARY.md](./REFACTORING_SUMMARY.md) - Resumo executivo

### Arquivo de Configuração Centralizado

Todas as URLs agora vêm de: `src/config/env.ts`

```typescript
export const config = {
  apiUrl: import.meta.env.VITE_API_URL || 'https://api.play.goinnovation.ai/api',
  r2Url: import.meta.env.VITE_R2_PUBLIC_URL || 'https://play.goinnovation.ai',
  environment: import.meta.env.VITE_ENVIRONMENT || 'production',
}

export const API_URL = config.apiUrl
export const R2_URL = config.r2Url
```

**Uso no código:**
```typescript
import { API_URL, R2_URL } from '@/config/env'

const response = await fetch(`${API_URL}/content`)
const imageUrl = `${R2_URL}/image.jpg`
```

---

## 🏗️ Infraestrutura Cloudflare

### 1. Cloudflare Worker (API Backend)

**Atual:**
- Nome: `abottsplay-api`
- URL: `https://abottsplay-api.guerra-996.workers.dev`
- Account: `guerra-996` (ID: 9968332d64c09b683aa94f2361af9019)

**Ações Necessárias:**

#### Opção A: Migrar para Nova Conta Cloudflare
```bash
# 1. Fazer login na nova conta
wrangler login

# 2. Criar novo worker com novo nome
wrangler deploy --name novo-nome-api

# 3. Configurar custom domain para o worker
# Dashboard > Workers & Pages > [worker] > Settings > Triggers > Custom Domains
# Adicionar: api.novo-dominio.com
```

#### Opção B: Manter Mesma Conta, Mudar Custom Domain
```bash
# 1. No Dashboard Cloudflare
# Workers & Pages > abottsplay-api > Settings > Triggers > Custom Domains
# Adicionar: api.novo-dominio.com

# 2. Atualizar DNS do novo domínio
# Tipo: CNAME
# Nome: api
# Destino: abottsplay-api.guerra-996.workers.dev
# Proxy: Ativado (laranja)
```

**Arquivo Afetado:**
- `wrangler.toml` - linha 1: `name = "abottsplay-api"`

---

### 2. Cloudflare R2 Bucket (Storage)

**Atual:**
- Bucket: `abotts`
- Custom Domain: `https://abotts.goinnovation.ai`
- Uso: Frontend estático + uploads de mídia

**Ações Necessárias:**

#### Opção A: Criar Novo Bucket
```bash
# 1. Criar novo bucket
wrangler r2 bucket create novo-bucket-nome

# 2. Migrar todos os arquivos
wrangler r2 object list abotts > files.txt
# Script para copiar todos os arquivos (ver seção Scripts)

# 3. Configurar custom domain no novo bucket
# Dashboard > R2 > [novo-bucket] > Settings > Public Access > Connect Domain
# Domínio: media.novo-dominio.com ou www.novo-dominio.com
```

#### Opção B: Manter Bucket, Mudar Custom Domain
```bash
# 1. No Dashboard Cloudflare
# R2 > abotts > Settings > Public Access > Custom Domains
# Remover: abotts.goinnovation.ai
# Adicionar: www.novo-dominio.com ou media.novo-dominio.com

# 2. Atualizar DNS do novo domínio
# Tipo: CNAME
# Nome: www (ou media)
# Destino: [fornecido pelo Cloudflare R2]
# Proxy: Ativado (laranja)
```

**Arquivos Afetados:**
- `wrangler.toml` - linha 12: `bucket_name = "abotts"`
- `.env.production` - linha 8: `VITE_R2_PUBLIC_URL`

---

### 3. Cloudflare D1 Database

**Atual:**
- Nome: `abottsplay-db`
- ID: `83073d07-82ec-4572-974f-977519f46da0`

**Ações Necessárias:**

#### Opção A: Manter Database Atual
- ✅ Não requer mudanças
- ✅ Database ID permanece o mesmo
- ⚠️ Permanece vinculado à conta atual

#### Opção B: Migrar para Nova Database

**Passo 1: Criar Backup Completo da Database Atual**
```bash
# Criar diretório de backup
mkdir -p backups/db-migration-$(date +%Y%m%d)
cd backups/db-migration-$(date +%Y%m%d)

# Exportar schema (DDL)
wrangler d1 execute abottsplay-db --remote --command ".schema" > schema.sql

# Exportar dados de cada tabela (baseado nas 20 migrations)
echo "Exportando dados das tabelas..."

# Tabelas principais
wrangler d1 execute abottsplay-db --remote --command "SELECT * FROM content" --json > content.json
wrangler d1 execute abottsplay-db --remote --command "SELECT * FROM content_types" --json > content_types.json
wrangler d1 execute abottsplay-db --remote --command "SELECT * FROM categories" --json > categories.json
wrangler d1 execute abottsplay-db --remote --command "SELECT * FROM content_categories" --json > content_categories.json
wrangler d1 execute abottsplay-db --remote --command "SELECT * FROM seasons" --json > seasons.json
wrangler d1 execute abottsplay-db --remote --command "SELECT * FROM episodes" --json > episodes.json
wrangler d1 execute abottsplay-db --remote --command "SELECT * FROM banners" --json > banners.json
wrangler d1 execute abottsplay-db --remote --command "SELECT * FROM hero_items" --json > hero_items.json
wrangler d1 execute abottsplay-db --remote --command "SELECT * FROM menu_items" --json > menu_items.json
wrangler d1 execute abottsplay-db --remote --command "SELECT * FROM site_settings" --json > site_settings.json
wrangler d1 execute abottsplay-db --remote --command "SELECT * FROM pages" --json > pages.json
wrangler d1 execute abottsplay-db --remote --command "SELECT * FROM page_gallery_items" --json > page_gallery_items.json
wrangler d1 execute abottsplay-db --remote --command "SELECT * FROM page_team_members" --json > page_team_members.json

echo "✅ Backup completo criado em backups/db-migration-$(date +%Y%m%d)"
```

**Passo 2: Criar Nova Database**
```bash
# Criar nova database
wrangler d1 create novo-projeto-db

# Anotar o database_id retornado
# Exemplo: database_id = "xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx"
```

**Passo 3: Aplicar Migrations na Nova Database**
```bash
# Atualizar wrangler.toml temporariamente com novo database_id
# Ou usar flag --database-id

# Aplicar todas as 20 migrations
wrangler d1 migrations apply novo-projeto-db --remote

# Verificar se todas foram aplicadas
wrangler d1 execute novo-projeto-db --remote --command "SELECT name FROM sqlite_master WHERE type='table'"
```

**Passo 4: Importar Dados (Script Recomendado)**
```bash
# Criar script de importação: scripts/import-db-data.sh
#!/bin/bash
set -e

DB_NAME="novo-projeto-db"
BACKUP_DIR="backups/db-migration-YYYYMMDD"  # Ajustar data

echo "🔄 Importando dados para $DB_NAME..."

# Função para importar JSON
import_table() {
  local table=$1
  local file="$BACKUP_DIR/$table.json"
  
  if [ -f "$file" ]; then
    echo "  ↳ Importando $table..."
    # Converter JSON para INSERT statements e executar
    # Nota: Pode precisar de script auxiliar em Node.js/Python
    node scripts/json-to-sql.js "$file" "$table" | \
      wrangler d1 execute $DB_NAME --remote --file=-
  fi
}

# Importar na ordem correta (respeitando foreign keys)
import_table "content_types"
import_table "categories"
import_table "content"
import_table "content_categories"
import_table "seasons"
import_table "episodes"
import_table "banners"
import_table "hero_items"
import_table "menu_items"
import_table "site_settings"
import_table "pages"
import_table "page_gallery_items"
import_table "page_team_members"

echo "✅ Importação concluída!"
```

**Passo 5: Verificar Integridade dos Dados**
```bash
# Contar registros em cada tabela
wrangler d1 execute novo-projeto-db --remote --command "SELECT 'content' as table_name, COUNT(*) as count FROM content
UNION ALL SELECT 'categories', COUNT(*) FROM categories
UNION ALL SELECT 'banners', COUNT(*) FROM banners
UNION ALL SELECT 'hero_items', COUNT(*) FROM hero_items
UNION ALL SELECT 'menu_items', COUNT(*) FROM menu_items
UNION ALL SELECT 'pages', COUNT(*) FROM pages"

# Comparar com database original
wrangler d1 execute abottsplay-db --remote --command "SELECT 'content' as table_name, COUNT(*) as count FROM content
UNION ALL SELECT 'categories', COUNT(*) FROM categories
UNION ALL SELECT 'banners', COUNT(*) FROM banners
UNION ALL SELECT 'hero_items', COUNT(*) FROM hero_items
UNION ALL SELECT 'menu_items', COUNT(*) FROM menu_items
UNION ALL SELECT 'pages', COUNT(*) FROM pages"
```

**Passo 6: Atualizar URLs de Mídia no Banco (Se Necessário)**
```bash
# Se mudou o domínio do R2, atualizar URLs no banco
wrangler d1 execute novo-projeto-db --remote --command "
UPDATE content 
SET thumbnail_url = REPLACE(thumbnail_url, 'https://abotts.goinnovation.ai', 'https://www.novo-dominio.com'),
    banner_url = REPLACE(banner_url, 'https://abotts.goinnovation.ai', 'https://www.novo-dominio.com'),
    video_url = REPLACE(video_url, 'https://abotts.goinnovation.ai', 'https://www.novo-dominio.com'),
    trailer_url = REPLACE(trailer_url, 'https://abotts.goinnovation.ai', 'https://www.novo-dominio.com')
WHERE thumbnail_url LIKE '%abotts.goinnovation.ai%'
   OR banner_url LIKE '%abotts.goinnovation.ai%'
   OR video_url LIKE '%abotts.goinnovation.ai%'
   OR trailer_url LIKE '%abotts.goinnovation.ai%';

UPDATE banners 
SET image_url = REPLACE(image_url, 'https://abotts.goinnovation.ai', 'https://www.novo-dominio.com'),
    mobile_image_url = REPLACE(mobile_image_url, 'https://abotts.goinnovation.ai', 'https://www.novo-dominio.com')
WHERE image_url LIKE '%abotts.goinnovation.ai%'
   OR mobile_image_url LIKE '%abotts.goinnovation.ai%';

UPDATE hero_items 
SET image_url = REPLACE(image_url, 'https://abotts.goinnovation.ai', 'https://www.novo-dominio.com'),
    video_url = REPLACE(video_url, 'https://abotts.goinnovation.ai', 'https://www.novo-dominio.com')
WHERE image_url LIKE '%abotts.goinnovation.ai%'
   OR video_url LIKE '%abotts.goinnovation.ai%';

UPDATE pages 
SET og_image = REPLACE(og_image, 'https://abotts.goinnovation.ai', 'https://www.novo-dominio.com')
WHERE og_image LIKE '%abotts.goinnovation.ai%';

UPDATE page_gallery_items 
SET image_url = REPLACE(image_url, 'https://abotts.goinnovation.ai', 'https://www.novo-dominio.com')
WHERE image_url LIKE '%abotts.goinnovation.ai%';

UPDATE site_settings 
SET logo_url = REPLACE(logo_url, 'https://abotts.goinnovation.ai', 'https://www.novo-dominio.com'),
    favicon_url = REPLACE(favicon_url, 'https://abotts.goinnovation.ai', 'https://www.novo-dominio.com'),
    default_og_image = REPLACE(default_og_image, 'https://abotts.goinnovation.ai', 'https://www.novo-dominio.com')
WHERE logo_url LIKE '%abotts.goinnovation.ai%'
   OR favicon_url LIKE '%abotts.goinnovation.ai%'
   OR default_og_image LIKE '%abotts.goinnovation.ai%';
"

echo "✅ URLs de mídia atualizadas!"
```

**Passo 7: Atualizar wrangler.toml**
```toml
[[d1_databases]]
binding = "DB"
database_name = "novo-projeto-db"
database_id = "[NOVO_DATABASE_ID]"  # ID obtido no Passo 2
```

**Arquivos Afetados:**
- `wrangler.toml` - linhas 7-8: `database_name` e `database_id`
- `package.json` - linha 11-12: scripts de migration

---

## ⚙️ Arquivos de Configuração

### 1. `.env.production`
**Localização:** `/`

**Mudanças Necessárias:**
```bash
# ANTES
VITE_API_URL=https://abottsplay-api.guerra-996.workers.dev/api
VITE_R2_PUBLIC_URL=https://abotts.goinnovation.ai

# DEPOIS
VITE_API_URL=https://api.novo-dominio.com/api
VITE_R2_PUBLIC_URL=https://www.novo-dominio.com
# OU
VITE_R2_PUBLIC_URL=https://media.novo-dominio.com
```

---

### 2. `wrangler.toml`
**Localização:** `/`

**Mudanças Necessárias:**
```toml
# ANTES
name = "abottsplay-api"
[[d1_databases]]
binding = "DB"
database_name = "abottsplay-db"
database_id = "83073d07-82ec-4572-974f-977519f46da0"
[[r2_buckets]]
binding = "MEDIA_BUCKET"
bucket_name = "abotts"

# DEPOIS (exemplo)
name = "novo-projeto-api"
[[d1_databases]]
binding = "DB"
database_name = "novo-projeto-db"
database_id = "[NOVO_DATABASE_ID]"
[[r2_buckets]]
binding = "MEDIA_BUCKET"
bucket_name = "novo-bucket"
```

---

### 3. `package.json`
**Localização:** `/`

**Mudanças Necessárias:**
```json
// ANTES
"name": "abottsplay",
"description": "Plataforma de streaming AbottsPlay - Cloudflare Workers + React",
"scripts": {
  "deploy:static": "wrangler pages deploy dist --project-name abottsplay",
  "db:migrate": "wrangler d1 migrations apply abottsplay-db --remote",
  "db:migrate:local": "wrangler d1 migrations apply abottsplay-db --local"
}

// DEPOIS
"name": "novo-projeto",
"description": "Plataforma de streaming [Nome] - Cloudflare Workers + React",
"scripts": {
  "deploy:static": "wrangler pages deploy dist --project-name novo-projeto",
  "db:migrate": "wrangler d1 migrations apply novo-projeto-db --remote",
  "db:migrate:local": "wrangler d1 migrations apply novo-projeto-db --local"
}
```

---

## 💻 Código Frontend

### ✅ URLs Refatoradas para Variáveis de Ambiente

**Status Atual:**
- ✅ **0 URLs hardcoded** no código-fonte
- ✅ Todas as URLs vêm de `src/config/env.ts`
- ✅ Migração simplificada: apenas atualizar `.env.production`

**Histórico (antes da refatoração):**
- ❌ ~~64 ocorrências de `abottsplay-api.guerra-996.workers.dev` (em 22 arquivos)~~
- ❌ ~~7 ocorrências de `abotts.goinnovation.ai` (em 6 arquivos)~~
- ❌ ~~22+ arquivos afetados no código-fonte~~

### Arquivos Frontend (Agora Usando Variáveis)

#### 1. Páginas Admin (11 arquivos)
**Padrão atual (após refatoração):**
```typescript
import { API_URL, R2_URL } from '@/config/env'

// Chamadas à API
const res = await fetch(`${API_URL}/content`)

// URLs de mídia
const imageUrl = `${R2_URL}/image.jpg`
```

**Arquivos refatorados:**
- `src/pages/admin/ContentList.tsx` (11 ocorrências)
- `src/pages/admin/BulkImport.tsx` (5 ocorrências)
- `src/pages/admin/ContentForm.tsx` (5 ocorrências)
- `src/pages/admin/HeroList.tsx` (5 ocorrências)
- `src/pages/admin/MenuList.tsx` (5 ocorrências)
- `src/pages/admin/PageForm.tsx` (5 ocorrências)
- `src/pages/admin/BannerList.tsx` (4 ocorrências)
- `src/pages/admin/CategoryList.tsx` (4 ocorrências)
- `src/pages/admin/PageList.tsx` (2 ocorrências)
- `src/pages/admin/SettingsPage.tsx` (2 ocorrências)
- `src/pages/AdminPage.tsx` (3 ocorrências)

#### 2. Páginas Públicas (4 arquivos)
**Arquivos:**
- `src/pages/HomePage.tsx` (2 ocorrências)
- `src/pages/CategoryPage.tsx` (1 ocorrência)
- `src/pages/CustomPage.tsx` (1 ocorrência)
- `src/pages/ContentPage.tsx` (verificar)

#### 3. Componentes (5 arquivos)
**Arquivos:**
- `src/components/Header.tsx` (2 ocorrências)
- `src/components/Footer.tsx` (1 ocorrência)
- `src/components/HeroSection.tsx` (1 ocorrência)
- `src/components/SEOHead.tsx` (1 ocorrência)
- `src/components/ContentCard.tsx` (verificar)

#### 4. Hooks e Utils (2 arquivos)
**Arquivos:**
- `src/hooks/useSiteSettings.ts` (1 ocorrência)
- `src/lib/upload.ts` (1 ocorrência)

---

### ✅ Estratégia Implementada: Variáveis de Ambiente

**Arquivo centralizado:** `src/config/env.ts`
```typescript
export const config = {
  apiUrl: import.meta.env.VITE_API_URL || 'https://api.play.goinnovation.ai/api',
  r2Url: import.meta.env.VITE_R2_PUBLIC_URL || 'https://play.goinnovation.ai',
  environment: import.meta.env.VITE_ENVIRONMENT || 'production',
}

export const API_URL = config.apiUrl
export const R2_URL = config.r2Url

// Helpers disponíveis
export const apiEndpoint = (path: string) => `${config.apiUrl}/${path}`
export const mediaUrl = (path: string) => `${config.r2Url}/${path}`
```

**Uso em todos os arquivos:**
```typescript
import { API_URL, R2_URL } from '@/config/env'

const res = await fetch(`${API_URL}/content`)
const imageUrl = `${R2_URL}/image.jpg`
```

**Para migrar para novo domínio:**
1. Atualizar apenas `.env.production`
2. Build e deploy
3. Pronto! 🎉

---

## 🔧 Código Backend

### ✅ Backend Refatorado para Variáveis de Ambiente

#### 1. `src/worker/routes/media.ts`
**Status Atual (após refatoração):**
```typescript
interface Env {
  DB: D1Database
  MEDIA_BUCKET: R2Bucket
  ADMIN_SECRET_KEY?: string
  R2_PUBLIC_URL?: string // Nova variável
}

// Uso na função de upload
const r2BaseUrl = env.R2_PUBLIC_URL || 'https://play.goinnovation.ai'
const publicURL = `${r2BaseUrl}/${filename}`
```

**Configuração em `wrangler.toml`:**
```toml
[vars]
ENVIRONMENT = "production"
R2_PUBLIC_URL = "https://play.goinnovation.ai"
```

**Para migrar:** Apenas atualizar `R2_PUBLIC_URL` em `wrangler.toml`

**Nota**: Esta URL é retornada após upload de mídia e armazenada no banco de dados.

#### 2. CORS Configuration
**Arquivo:** `src/worker/utils/cors.ts` (se existir)

**Verificar:**
```typescript
// Atualizar allowed origins se houver
const allowedOrigins = [
  'https://www.novo-dominio.com',
  'https://novo-dominio.com'
]
```

---

## 📜 Scripts e Automação

### 1. `deploy.sh` (Linhas 15, 80-81)
**Localização:** `/deploy.sh`

**Mudanças Necessárias:**
```bash
# ANTES (linha 15)
BUCKET="abotts"

# ANTES (linhas 80-81)
echo "  Frontend: https://abotts.goinnovation.ai/index.html"
echo "  API:      https://abottsplay-api.guerra-996.workers.dev"

# DEPOIS
BUCKET="novo-bucket"
echo "  Frontend: https://www.novo-dominio.com/index.html"
echo "  API:      https://api.novo-dominio.com"
```

### 2. `scripts/clear-cache.sh` (Linha 16)
**Localização:** `/scripts/clear-cache.sh`

**Mudanças Necessárias:**
```bash
# ANTES (linha 16)
RESPONSE=$(curl -s -X POST "https://abottsplay-api.guerra-996.workers.dev/api/cache/clear" \

# DEPOIS
RESPONSE=$(curl -s -X POST "https://api.novo-dominio.com/api/cache/clear" \
```

**Nota**: Script requer ADMIN_TOKEN do .env.production

### 3. Script de Migração de R2 (Criar Novo)
```bash
#!/bin/bash
# migrate-r2.sh

OLD_BUCKET="abotts"
NEW_BUCKET="novo-bucket"

echo "Listando arquivos do bucket antigo..."
wrangler r2 object list $OLD_BUCKET --remote > files.txt

echo "Copiando arquivos..."
while IFS= read -r file; do
  echo "Copiando: $file"
  # Download
  wrangler r2 object get $OLD_BUCKET/$file --file=/tmp/temp_file --remote
  # Upload
  wrangler r2 object put $NEW_BUCKET/$file --file=/tmp/temp_file --remote
  rm /tmp/temp_file
done < files.txt

echo "Migração concluída!"
```

---

## 📚 Documentação

### Arquivos de Documentação a Atualizar

#### 1. `README.md`
- URLs de produção
- Exemplos de comandos
- Links de acesso

#### 2. `DEPLOYMENT_INFO.md` (7 ocorrências)
- URLs de deploy
- Instruções de configuração

#### 3. `TROUBLESHOOTING.md` (5 ocorrências)
- URLs de exemplo
- Comandos de debug

#### 4. `CACHE_STRATEGY.md` (9 ocorrências)
- URLs de exemplo
- Configurações de cache

#### 5. `SEO_IMPLEMENTATION.md` (5 ocorrências)
- URLs canônicas
- Open Graph URLs

#### 6. `CLOUDFLARE_DOMAIN_SETUP.md` (4 ocorrências)
- Instruções de configuração de domínio

#### 7. `MEDIA_GUIDELINES.md` (4 ocorrências)
- URLs de upload
- Exemplos de mídia

#### 8. `SETUP.md` (3 ocorrências)
- Configuração inicial

#### 9. `CACHE_CLEAR_INSTRUCTIONS.md` (2 ocorrências)
- Scripts de limpeza

#### 10. `CONVEYTHIS_SETUP.md` (2 ocorrências)
- Configuração de tradução

#### 11. `WYSIWYG_IMAGE_RESIZE.md`
- Documentação de editor de imagens

---

## 📄 Funcionalidades Específicas do Projeto

### Páginas Customizadas
O projeto possui sistema de páginas customizadas com:
- **Tipos**: `text` (editor WYSIWYG), `gallery` (galeria de imagens), `team` (membros de equipe)
- **Tabelas**: `pages`, `page_gallery_items`, `page_team_members`
- **Rotas**: `/pages/:slug`
- **Migrations**: 0011, 0013, 0014, 0017
- **Importante**: Páginas customizadas NÃO exibem título (h1) por decisão de design

### Sistema de Cache
- **TTL**: 30 minutos (1800 segundos) - atualizado de 60s
- **Storage**: Cloudflare R2
- **Implementação**: `src/worker/cache.ts` (CacheManager)
- **Estratégia**: Cache-first com invalidação automática em writes
- **Tabelas com cache**: content, menu_items, categories, banners, hero_items, pages

### Sistema de Tradução
- **Provider**: ConveyThis (mencionado na documentação)
- **Implementação**: i18next + react-i18next
- **Pacotes**: `i18next`, `i18next-browser-languagedetector`, `react-i18next`

### SEO
- **Migrations**: 0015 (site settings), 0016 (content), 0017 (pages)
- **Campos**: meta_title, meta_description, meta_keywords, og_image
- **Componente**: `src/components/SEOHead.tsx`

### Migrations Atuais (20 arquivos)
1. 0001_initial_schema.sql
2. 0002_hero_section.sql
3. 0003_menu_items.sql
4. 0004_add_content_type_label.sql
5. 0005_add_display_order.sql
6. 0006_remove_content_type_fk.sql
7. 0007_add_settings_table.sql
8. 0008_add_auto_scroll_menu.sql
9. 0008_add_hide_from_menu.sql
10. 0009_add_thumb_format.sql
11. 0010_add_banner_mobile_image.sql
12. 0011_add_pages_table.sql
13. 0012_add_randomize_order.sql
14. 0013_add_page_type_gallery.sql
15. 0014_add_gallery_groups.sql
16. 0015_add_seo_settings.sql
17. 0016_add_seo_to_content.sql
18. 0017_add_seo_to_pages.sql
19. 0018_add_banner_text_fields.sql
20. 0019_add_footer_text_fields.sql
21. 0020_add_google_analytics.sql

---

## ✅ Checklist de Migração

### Fase 1: Preparação
- [ ] Fazer backup completo do código
- [ ] Fazer backup do banco de dados D1
- [ ] Fazer backup de todos os arquivos do R2
- [ ] Documentar todas as configurações atuais
- [ ] Adquirir/configurar novo domínio
- [ ] Decidir: nova conta Cloudflare ou mesma conta?

### Fase 2: Infraestrutura Cloudflare
- [ ] Criar/configurar novo Worker (se aplicável)
- [ ] Criar/configurar novo R2 Bucket (se aplicável)
- [ ] Criar/configurar novo D1 Database (se aplicável)
- [ ] Configurar custom domain para Worker
- [ ] Configurar custom domain para R2
- [ ] Configurar DNS do novo domínio
- [ ] Testar acesso aos recursos

### Fase 3: Migração de Dados
- [ ] Migrar arquivos do R2 (frontend + mídia)
- [ ] Aplicar migrations no novo D1 (20 arquivos de migration)
- [ ] Importar dados no novo D1
- [ ] Verificar integridade dos dados
- [ ] Verificar URLs de mídia no banco (thumbnail_url, banner_url, video_url, etc)
- [ ] Atualizar URLs de mídia se necessário (buscar/substituir no banco)

### Fase 4: Código - Configuração (✅ SIMPLIFICADO)
- [ ] Atualizar `.env.production` (apenas 2 linhas: VITE_API_URL e VITE_R2_PUBLIC_URL)
- [ ] Atualizar `wrangler.toml` (bucket_name e vars.R2_PUBLIC_URL)
- [ ] Atualizar `package.json` (opcional: nome do projeto)
- [ ] Atualizar `deploy.sh` (opcional: nome do bucket)
- [ ] Atualizar `scripts/clear-cache.sh` (opcional: URL da API)

### Fase 5: Código - Frontend (✅ JÁ REFATORADO)
- [✅] ~~Atualizar páginas admin (11 arquivos)~~ **JÁ USA VARIÁVEIS DE AMBIENTE**
- [✅] ~~Atualizar páginas públicas (4 arquivos)~~ **JÁ USA VARIÁVEIS DE AMBIENTE**
- [✅] ~~Atualizar componentes (6 arquivos)~~ **JÁ USA VARIÁVEIS DE AMBIENTE**
- [✅] ~~Atualizar hooks e utils (2 arquivos)~~ **JÁ USA VARIÁVEIS DE AMBIENTE**
- [✅] ~~Criar arquivo de configuração centralizado~~ **JÁ EXISTE: `src/config/env.ts`**

**Nota**: Se ainda não executou a refatoração, execute:
```bash
python3 scripts/refactor-urls.py
```

### Fase 6: Código - Backend (✅ JÁ REFATORADO)
- [✅] ~~Atualizar `src/worker/routes/media.ts`~~ **JÁ USA env.R2_PUBLIC_URL**
- [ ] Verificar configurações de CORS (se houver allowed origins)
- [ ] Verificar rotas de páginas customizadas (pages.ts)
- [ ] Verificar sistema de cache (cache.ts)

### Fase 7: Documentação (10+ arquivos)
- [ ] Atualizar README.md
- [ ] Atualizar DEPLOYMENT_INFO.md
- [ ] Atualizar TROUBLESHOOTING.md
- [ ] Atualizar CACHE_STRATEGY.md
- [ ] Atualizar SEO_IMPLEMENTATION.md
- [ ] Atualizar CLOUDFLARE_DOMAIN_SETUP.md
- [ ] Atualizar MEDIA_GUIDELINES.md
- [ ] Atualizar SETUP.md
- [ ] Atualizar CACHE_CLEAR_INSTRUCTIONS.md
- [ ] Atualizar CONVEYTHIS_SETUP.md

### Fase 8: Deploy e Testes
- [ ] Build do frontend (`npm run build`)
- [ ] Deploy do Worker (`wrangler deploy`)
- [ ] Deploy do frontend para R2 (`./deploy.sh`)
- [ ] Testar acesso ao frontend
- [ ] Testar chamadas à API
- [ ] Testar upload de mídia (verifica URL retornada)
- [ ] Testar admin panel
  - [ ] Login
  - [ ] CRUD de conteúdos
  - [ ] CRUD de categorias
  - [ ] CRUD de banners
  - [ ] CRUD de hero items
  - [ ] CRUD de menu items
  - [ ] CRUD de páginas customizadas
  - [ ] Configurações do site
  - [ ] Bulk import
- [ ] Testar páginas públicas
  - [ ] Home (carrosséis, hero)
  - [ ] Páginas de categoria
  - [ ] Páginas de conteúdo
  - [ ] Páginas customizadas (text, gallery, team)
- [ ] Verificar SEO (meta tags, og:image)
- [ ] Testar sistema de cache (TTL 30 min)
- [ ] Testar tradução (se implementado)
- [ ] Testar em diferentes navegadores
- [ ] Testar em mobile (hero, carrosséis, thumbnails)

### Fase 9: Configurações Finais
- [ ] Configurar SSL/TLS (automático no Cloudflare)
- [ ] Configurar cache headers (já implementado no código)
- [ ] Configurar redirects (se necessário)
- [ ] Atualizar secrets do Worker
  - [ ] ADMIN_SECRET_KEY (obrigatório)
  - [ ] Outros secrets se houver
- [ ] Configurar monitoring/alerts
- [ ] Atualizar Google Search Console (se aplicável)
- [ ] Atualizar Google Analytics (migration 0020)
- [ ] Configurar ConveyThis (se usar tradução)
- [ ] Limpar cache após migração (`./scripts/clear-cache.sh`)

### Fase 10: Transição
- [ ] Configurar redirects do domínio antigo para novo
- [ ] Manter domínio antigo ativo por período de transição
- [ ] Monitorar logs e erros
- [ ] Comunicar mudança aos usuários
- [ ] Atualizar links externos

---

## 🔄 Ordem de Execução Recomendada

### 1. Preparação (1-2 dias)
```bash
# 1. Backup do código
git commit -am "Backup antes da migração de domínio"
git tag pre-migration-backup
git push origin --tags

# 2. Backup da Database D1 (ver seção detalhada acima)
mkdir -p backups/db-migration-$(date +%Y%m%d)
cd backups/db-migration-$(date +%Y%m%d)

# Exportar schema
wrangler d1 execute abottsplay-db --remote --command ".schema" > schema.sql

# Exportar todas as tabelas (13 tabelas principais)
for table in content content_types categories content_categories seasons episodes banners hero_items menu_items site_settings pages page_gallery_items page_team_members; do
  echo "Exportando $table..."
  wrangler d1 execute abottsplay-db --remote --command "SELECT * FROM $table" --json > "$table.json"
done

cd ../..

# 3. Backup do R2 (listar todos os arquivos)
wrangler r2 object list abotts --remote > backups/r2-backup-list-$(date +%Y%m%d).txt

# 4. Documentar configurações atuais
echo "# Configurações Atuais" > backups/current-config.md
echo "## Cloudflare" >> backups/current-config.md
echo "- Account ID: 9968332d64c09b683aa94f2361af9019" >> backups/current-config.md
echo "- Worker: abottsplay-api" >> backups/current-config.md
echo "- Database: abottsplay-db (83073d07-82ec-4572-974f-977519f46da0)" >> backups/current-config.md
echo "- Bucket: abotts" >> backups/current-config.md
echo "- Frontend: https://abotts.goinnovation.ai" >> backups/current-config.md
echo "- API: https://abottsplay-api.guerra-996.workers.dev" >> backups/current-config.md

echo "✅ Backups completos criados em backups/"
```

### 2. Infraestrutura (1 dia)
```bash
# Criar recursos no Cloudflare
wrangler r2 bucket create novo-bucket
wrangler d1 create novo-projeto-db
wrangler deploy --name novo-projeto-api

# Configurar custom domains no Dashboard Cloudflare
# - Worker: api.novo-dominio.com
# - R2: www.novo-dominio.com
```

### 3. Migração de Dados (2-4 horas)
```bash
# 1. Migrar R2 (frontend + mídia)
./migrate-r2.sh
# OU upload manual dos arquivos críticos

# 2. Migrar D1 (seguir passos detalhados da seção "Opção B: Migrar para Nova Database")
# Passo 2.1: Criar nova database
wrangler d1 create novo-projeto-db
# Anotar database_id retornado

# Passo 2.2: Aplicar migrations (20 arquivos)
wrangler d1 migrations apply novo-projeto-db --remote

# Passo 2.3: Importar dados
# Usar script de importação ou importar manualmente cada tabela
./scripts/import-db-data.sh

# Passo 2.4: Verificar contagem de registros
wrangler d1 execute novo-projeto-db --remote --command "
SELECT 'content' as table_name, COUNT(*) as count FROM content
UNION ALL SELECT 'categories', COUNT(*) FROM categories
UNION ALL SELECT 'banners', COUNT(*) FROM banners
UNION ALL SELECT 'hero_items', COUNT(*) FROM hero_items
UNION ALL SELECT 'menu_items', COUNT(*) FROM menu_items
UNION ALL SELECT 'pages', COUNT(*) FROM pages"

# Passo 2.5: Atualizar URLs de mídia no banco (se mudou domínio do R2)
# Ver comandos UPDATE na seção "Passo 6" acima
```

### 4. Atualizar Código (✅ SIMPLIFICADO - 5-10 minutos)
```bash
# ✅ Código já refatorado para usar variáveis de ambiente!
# Apenas atualizar arquivos de configuração:

# 1. Editar .env.production
VITE_API_URL=https://api.play.goinnovation.ai/api
VITE_R2_PUBLIC_URL=https://play.goinnovation.ai

# 2. Editar wrangler.toml
bucket_name = "play"
[vars]
R2_PUBLIC_URL = "https://play.goinnovation.ai"

# 3. (Opcional) Editar deploy.sh e scripts/clear-cache.sh
```

**Se ainda não executou a refatoração de URLs:**
```bash
python3 scripts/refactor-urls.py
```

### 5. Atualizar Documentação (1-2 horas)
```bash
# Substituição global em arquivos .md
find . -name "*.md" -not -path "./node_modules/*" -exec sed -i '' 's|https://abottsplay-api.guerra-996.workers.dev|https://api.novo-dominio.com|g' {} +
find . -name "*.md" -not -path "./node_modules/*" -exec sed -i '' 's|https://abotts.goinnovation.ai|https://www.novo-dominio.com|g' {} +
```

### 6. Build e Deploy (30 minutos)
```bash
# Build
npm run build

# Deploy Worker
wrangler deploy

# Deploy Frontend
./deploy.sh
# OU
wrangler r2 object put novo-bucket/index.html --file=dist/index.html --remote
# ... (todos os assets)
```

### 7. Testes (2-4 horas)
```bash
# Testes automatizados (se houver)
npm test

# Testes manuais
# - Acessar https://www.novo-dominio.com
# - Testar login admin
# - Testar CRUD de conteúdo
# - Testar upload de mídia
# - Verificar páginas públicas
```

### 8. Transição (1-2 semanas)
```bash
# Configurar redirects no domínio antigo
# Cloudflare > Rules > Redirect Rules
# abotts.goinnovation.ai/* -> www.novo-dominio.com/*
# abottsplay-api.guerra-996.workers.dev/* -> api.novo-dominio.com/*
```

---

## 🚨 Pontos de Atenção

### Críticos
1. **URLs Hardcoded**: 64 ocorrências de API + 7 de R2 no código-fonte
2. **Custom Domains**: Configurar DNS corretamente (Worker + R2)
3. **Secrets**: Reconfigurar ADMIN_SECRET_KEY no novo Worker
4. **Cache**: Sistema com TTL de 30 minutos - limpar após migração
5. **SEO**: Configurar redirects 301 do domínio antigo
6. **Mídia no Banco**: URLs de mídia armazenadas no D1 precisam ser atualizadas
7. **Páginas Customizadas**: Garantir que rotas /pages/:slug funcionem

### Importantes
1. **Mídia**: Garantir que todas as imagens/vídeos sejam migrados do R2
2. **URLs de Mídia**: Atualizar URLs no banco de dados (thumbnail_url, banner_url, video_url, og_image, etc)
3. **Database**: Verificar integridade dos dados após migração (20 migrations)
4. **CORS**: Atualizar allowed origins (se configurado)
5. **SSL**: Certificados configurados automaticamente pelo Cloudflare
6. **Thumbnails**: Verificar formatos 16:9, 9:16, mini-16:9
7. **Menu Items**: Verificar campos especiais (hide_from_menu, auto_scroll, randomize_order, thumb_format)

### Opcionais
1. **Analytics**: Atualizar Google Analytics ID (migration 0020)
2. **Search Console**: Adicionar novo domínio
3. **Sitemap**: Atualizar e reenviar
4. **Social Media**: Atualizar links em redes sociais
5. **ConveyThis**: Reconfigurar tradução (se usado)
6. **Backups**: Manter backups em `/olds/` (regra do projeto)

---

## 💡 Recomendações Finais

### ✅ JÁ Implementado: Configurações Centralizadas

1. **✅ Configurações Centralizadas** - JÁ EXISTE: `src/config/env.ts`
```typescript
export const config = {
  apiUrl: import.meta.env.VITE_API_URL || 'https://api.play.goinnovation.ai/api',
  r2Url: import.meta.env.VITE_R2_PUBLIC_URL || 'https://play.goinnovation.ai',
  environment: import.meta.env.VITE_ENVIRONMENT || 'production',
}

export const API_URL = config.apiUrl
export const R2_URL = config.r2Url
```

2. **✅ URLs Não Hardcoded** - JÁ IMPLEMENTADO
- ✅ Todas as URLs vêm de variáveis de ambiente
- ✅ Constantes centralizadas em `src/config/env.ts`
- ✅ 0 URLs hardcoded no código

3. **Documentar Dependências**
- Manter lista atualizada de recursos Cloudflare
- Documentar IDs de recursos
- Manter backups regulares

4. **Automatizar Deploy**
- Scripts de deploy completos
- CI/CD pipeline (GitHub Actions, etc)
- Testes automatizados

### 🎉 Benefícios da Refatoração

**Antes:**
- ❌ 71 URLs hardcoded em 22+ arquivos
- ❌ Migração = editar 22+ arquivos manualmente
- ❌ Alto risco de erros

**Depois:**
- ✅ 0 URLs hardcoded
- ✅ Migração = atualizar 2 arquivos de configuração
- ✅ Processo rápido e seguro

---

## 📞 Suporte

Em caso de dúvidas durante a migração:
1. Consultar documentação oficial do Cloudflare
2. Verificar logs do Worker: `wrangler tail`
3. Testar em ambiente local primeiro
4. Manter backup do sistema antigo funcionando durante transição

---

---

## 📊 Estatísticas do Projeto

### Estrutura de Código
- **Migrations**: 20 arquivos SQL
- **Páginas Admin**: 11 arquivos
- **Páginas Públicas**: 4 arquivos
- **Componentes**: 14 items
- **Hooks**: 1 item
- **Lib/Utils**: 5 items
- **Worker Routes**: 16 items

### Dependências Principais
- React 18 + TypeScript
- Vite 5.0.8
- Wrangler 4.50.0
- TailwindCSS 3.3.6
- React Router DOM 6.20.0
- React Query 5.12.0
- i18next 25.6.3
- Quill 2.0.3 (editor WYSIWYG)

### Recursos Cloudflare
- **Account ID**: 9968332d64c09b683aa94f2361af9019
- **Worker**: abottsplay-api
- **Database**: abottsplay-db (ID: 83073d07-82ec-4572-974f-977519f46da0)
- **Bucket R2**: abotts

---

---

## 🎉 Resumo da Refatoração de URLs

### O Que Mudou

**Arquivos Criados:**
- ✅ `src/config/env.ts` - Configuração centralizada
- ✅ `scripts/refactor-urls.py` - Script de refatoração automática
- ✅ `URL_REFACTORING_GUIDE.md` - Documentação completa
- ✅ `REFACTORING_SUMMARY.md` - Resumo executivo

**Arquivos Atualizados:**
- ✅ `.env.production` - URLs do novo domínio
- ✅ `wrangler.toml` - Variável R2_PUBLIC_URL
- ✅ `src/worker/routes/media.ts` - Usa env.R2_PUBLIC_URL

**Código Refatorado:**
- ✅ 22+ arquivos TypeScript/TSX
- ✅ 71 URLs hardcoded removidas
- ✅ Todos os arquivos agora usam `import { API_URL, R2_URL } from '@/config/env'`

### Como Migrar Agora

1. **Atualizar `.env.production`** (2 linhas)
2. **Atualizar `wrangler.toml`** (2 linhas)
3. **Build e deploy**
4. **Pronto!** 🎉

### Documentação
- 📖 [URL_REFACTORING_GUIDE.md](./URL_REFACTORING_GUIDE.md)
- 📋 [REFACTORING_SUMMARY.md](./REFACTORING_SUMMARY.md)

---

**Última Atualização:** 25/11/2024
**Versão:** 3.0 - Refatorado para Variáveis de Ambiente
**Status:** ✅ Migração Simplificada - Pronto para Execução
