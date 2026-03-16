# Guia de Refatoração de URLs

## 📋 Visão Geral

Este guia documenta a refatoração de URLs hardcoded para uso de variáveis de ambiente, tornando o projeto mais flexível e fácil de migrar entre domínios.

## 🎯 Objetivo

**Antes**: URLs hardcoded espalhadas por 22+ arquivos
```typescript
fetch('https://abottsplay-api.guerra-996.workers.dev/api/content')
const imageUrl = 'https://abotts.goinnovation.ai/image.jpg'
```

**Depois**: URLs centralizadas em variáveis de ambiente
```typescript
import { API_URL, R2_URL } from '@/config/env'
fetch(`${API_URL}/content`)
const imageUrl = `${R2_URL}/image.jpg`
```

## 📁 Arquivos Criados

### 1. `src/config/env.ts`
Arquivo central de configuração que lê variáveis de ambiente:

```typescript
export const config = {
  apiUrl: import.meta.env.VITE_API_URL || 'https://api.play.goinnovation.ai/api',
  r2Url: import.meta.env.VITE_R2_PUBLIC_URL || 'https://play.goinnovation.ai',
  environment: import.meta.env.VITE_ENVIRONMENT || 'production',
}

export const API_URL = config.apiUrl
export const R2_URL = config.r2Url
```

**Helpers disponíveis:**
- `apiEndpoint(path)` - Constrói URL completa da API
- `mediaUrl(path)` - Constrói URL completa de mídia

### 2. Scripts de Refatoração

#### `scripts/refactor-urls.py` (Recomendado)
Script Python que automatiza a refatoração:
- Substitui URLs hardcoded por variáveis
- Adiciona imports automaticamente
- Calcula caminhos relativos corretos

**Uso:**
```bash
python3 scripts/refactor-urls.py
```

#### `scripts/refactor-urls.sh` (Alternativo)
Script Bash para substituição simples:
```bash
chmod +x scripts/refactor-urls.sh
./scripts/refactor-urls.sh
```

## 🔧 Configuração

### Frontend (.env.production)
```bash
VITE_API_URL=https://api.play.goinnovation.ai/api
VITE_R2_PUBLIC_URL=https://play.goinnovation.ai
```

### Backend (wrangler.toml)
```toml
[vars]
ENVIRONMENT = "production"
R2_PUBLIC_URL = "https://play.goinnovation.ai"
```

### Worker (src/worker/routes/media.ts)
```typescript
interface Env {
  DB: D1Database
  MEDIA_BUCKET: R2Bucket
  ADMIN_SECRET_KEY?: string
  R2_PUBLIC_URL?: string // Nova variável
}

// Uso
const r2BaseUrl = env.R2_PUBLIC_URL || 'https://play.goinnovation.ai'
const publicURL = `${r2BaseUrl}/${filename}`
```

## 📊 Estatísticas

### URLs Hardcoded Encontradas
- **64 ocorrências** de `https://abottsplay-api.guerra-996.workers.dev` em 22 arquivos
- **7 ocorrências** de `https://abotts.goinnovation.ai` em 6 arquivos
- **Total**: 71 ocorrências em 22+ arquivos

### Arquivos Mais Afetados
1. `src/pages/admin/ContentList.tsx` - 11 ocorrências
2. `src/pages/admin/BulkImport.tsx` - 5 ocorrências
3. `src/pages/admin/ContentForm.tsx` - 5 ocorrências
4. `src/pages/admin/HeroList.tsx` - 5 ocorrências
5. `src/pages/admin/MenuList.tsx` - 5 ocorrências
6. `src/pages/admin/PageForm.tsx` - 5 ocorrências

## 🚀 Como Executar a Refatoração

### Passo 1: Backup
```bash
git add .
git commit -m "backup: before URL refactoring"
git tag pre-url-refactoring
```

### Passo 2: Executar Script
```bash
# Opção 1: Python (recomendado)
python3 scripts/refactor-urls.py

# Opção 2: Bash
chmod +x scripts/refactor-urls.sh
./scripts/refactor-urls.sh
```

### Passo 3: Revisar Mudanças
```bash
git diff
```

### Passo 4: Testar Localmente
```bash
npm run dev
```

Verificar:
- ✅ Frontend carrega corretamente
- ✅ Chamadas à API funcionam
- ✅ Imagens carregam do R2
- ✅ Upload de mídia funciona
- ✅ Admin panel funciona

### Passo 5: Build
```bash
npm run build
```

Verificar se não há erros de TypeScript.

### Passo 6: Commit
```bash
git add .
git commit -m "refactor: use environment variables for URLs"
```

## 🔄 Padrões de Uso

### Frontend (React)

#### Antes
```typescript
const response = await fetch('https://abottsplay-api.guerra-996.workers.dev/api/content')
```

#### Depois
```typescript
import { API_URL } from '@/config/env'

const response = await fetch(`${API_URL}/content`)
```

### Backend (Worker)

#### Antes
```typescript
const publicURL = `https://abotts.goinnovation.ai/${filename}`
```

#### Depois
```typescript
const r2BaseUrl = env.R2_PUBLIC_URL || 'https://play.goinnovation.ai'
const publicURL = `${r2BaseUrl}/${filename}`
```

## 📝 Imports por Localização

O script calcula automaticamente o caminho relativo correto:

```typescript
// src/pages/admin/*.tsx
import { API_URL, R2_URL } from '../../config/env'

// src/pages/*.tsx
import { API_URL, R2_URL } from '../config/env'

// src/components/*.tsx
import { API_URL, R2_URL } from '../config/env'

// Ou usar alias (se configurado no tsconfig)
import { API_URL, R2_URL } from '@/config/env'
```

## ✅ Vantagens da Refatoração

1. **Flexibilidade**: Mudar domínio requer apenas atualizar `.env.production`
2. **Manutenibilidade**: URLs centralizadas em um único lugar
3. **Ambientes**: Fácil ter URLs diferentes para dev/staging/prod
4. **Type Safety**: TypeScript valida uso das variáveis
5. **DRY**: Não repetir URLs em múltiplos arquivos

## 🔍 Verificação Pós-Refatoração

### Buscar URLs Hardcoded Restantes
```bash
# Buscar no código
grep -r "abottsplay-api.guerra-996.workers.dev" src/
grep -r "abotts.goinnovation.ai" src/

# Não deve retornar nenhum resultado
```

### Verificar Imports
```bash
# Verificar se todos os arquivos que usam API_URL/R2_URL têm o import
grep -l "API_URL\|R2_URL" src/**/*.{ts,tsx} | while read file; do
  if ! grep -q "from.*config/env" "$file"; then
    echo "⚠️  Falta import em: $file"
  fi
done
```

## 🐛 Troubleshooting

### Erro: "Cannot find module '@/config/env'"
**Solução**: Verificar se o alias `@` está configurado no `tsconfig.json`:
```json
{
  "compilerOptions": {
    "paths": {
      "@/*": ["./src/*"]
    }
  }
}
```

### Erro: "API_URL is not defined"
**Solução**: Adicionar import no arquivo:
```typescript
import { API_URL, R2_URL } from '@/config/env'
```

### URLs ainda aparecem hardcoded
**Solução**: Executar o script de refatoração novamente ou fazer substituição manual.

## 📚 Referências

- Vite Environment Variables: https://vitejs.dev/guide/env-and-mode.html
- Cloudflare Workers Environment Variables: https://developers.cloudflare.com/workers/configuration/environment-variables/
- TypeScript Path Mapping: https://www.typescriptlang.org/docs/handbook/module-resolution.html#path-mapping

## 🎉 Resultado Final

Após a refatoração:
- ✅ 0 URLs hardcoded no código
- ✅ Todas as URLs vêm de variáveis de ambiente
- ✅ Fácil migração para novos domínios
- ✅ Código mais limpo e manutenível
- ✅ Pronto para múltiplos ambientes (dev/staging/prod)

---

**Última Atualização**: 25/11/2024
**Status**: Pronto para Execução
