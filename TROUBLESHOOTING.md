# Troubleshooting - AbottsPlay

## 🖥️ Página Carrega Preta

### Problema
Ao acessar `https://abotts.goinnovation.ai/index.html`, a página carrega completamente preta.

### Causa
A página preta geralmente indica um dos seguintes problemas:

1. **Assets não carregam** - CSS/JS não estão sendo encontrados
2. **Erro no JavaScript** - React não consegue renderizar
3. **API não configurada** - Frontend não consegue se comunicar com o backend
4. **Erro de CORS** - Navegador bloqueia requisições

### ✅ Solução Aplicada

**1. Configuração de Caminhos Relativos**
- Adicionado `base: './'` no `vite.config.ts`
- Isso faz o Vite gerar caminhos relativos (`./assets/`) ao invés de absolutos (`/assets/`)
- Rebuild e redeploy realizados

**2. Verificação dos Assets**
Todos os arquivos estão acessíveis:
- ✅ `https://abotts.goinnovation.ai/index.html` (200 OK)
- ✅ `https://abotts.goinnovation.ai/assets/index-DoqRkxlz.css` (200 OK)
- ✅ `https://abotts.goinnovation.ai/assets/index-CnWrEoqM.js` (200 OK)

### 🔍 Como Diagnosticar

**1. Abrir DevTools do Navegador**
```
Chrome/Edge: F12 ou Cmd+Option+I (Mac)
Firefox: F12 ou Cmd+Option+K (Mac)
Safari: Cmd+Option+I (Mac) - habilitar Developer Menu primeiro
```

**2. Verificar Console (Tab Console)**
Procure por erros em vermelho:
- `Failed to load resource` - Asset não encontrado
- `CORS policy` - Problema de CORS
- `Uncaught Error` - Erro no JavaScript
- `Failed to fetch` - API não responde

**3. Verificar Network (Tab Network)**
- Recarregue a página (Cmd+R ou F5)
- Verifique se todos os arquivos retornam 200 OK
- Se algum retornar 404, o arquivo não foi enviado para o R2

**4. Verificar Sources (Tab Sources)**
- Veja se os arquivos CSS e JS estão listados
- Verifique se o conteúdo está correto

### 🛠️ Soluções Possíveis

#### Se os Assets Não Carregam (404)

```bash
# Fazer rebuild e redeploy
npm run build
./deploy.sh
```

#### Se Há Erro de CORS

O Worker já tem CORS configurado, mas verifique se está funcionando:

```bash
# Testar CORS
curl -H "Origin: https://abotts.goinnovation.ai" \
     -H "Access-Control-Request-Method: GET" \
     -X OPTIONS \
     https://abottsplay-api.guerra-996.workers.dev/api/content
```

#### Se a API Não Responde

```bash
# Testar API diretamente
curl https://abottsplay-api.guerra-996.workers.dev/api/content

# Ver logs do worker
wrangler tail abottsplay-api
```

#### Se o Banco Está Vazio

```bash
# Verificar dados
wrangler d1 execute abottsplay-db --remote --command "SELECT * FROM content_types"

# Se vazio, re-executar migrations
wrangler d1 execute abottsplay-db --remote --file=./migrations/0001_initial_schema.sql
```

### 📱 Teste Simples

Crie um arquivo HTML de teste para verificar se o problema é do React ou da infraestrutura:

```html
<!DOCTYPE html>
<html>
<head>
    <title>Teste</title>
    <style>body { background: red; color: white; }</style>
</head>
<body>
    <h1>Se você vê isso, o R2 está funcionando!</h1>
</body>
</html>
```

Faça upload:
```bash
echo '<html><body style="background:red;color:white"><h1>Teste OK!</h1></body></html>' > test.html
wrangler r2 object put abotts/test.html --file=test.html --content-type="text/html" --remote
```

Acesse: `https://abotts.goinnovation.ai/test.html`

Se aparecer a página vermelha, o R2 está OK e o problema é no React.

### 🔧 Configuração da API no Frontend

O frontend precisa saber onde está a API. Existem duas opções:

**Opção 1: Variável de Ambiente (Recomendado)**

Crie `.env.production.local`:
```env
VITE_API_URL=https://abottsplay-api.guerra-996.workers.dev/api
```

Rebuild:
```bash
npm run build
./deploy.sh
```

**Opção 2: Hardcode (Temporário)**

Edite `src/lib/api.ts`:
```typescript
const API_BASE = 'https://abottsplay-api.guerra-996.workers.dev/api'
```

### 🎯 Checklist de Verificação

- [ ] Assets CSS e JS retornam 200 OK
- [ ] Console do navegador não mostra erros
- [ ] API responde em `https://abottsplay-api.guerra-996.workers.dev/api/content`
- [ ] Banco de dados tem dados (content_types, etc)
- [ ] CORS está configurado no Worker
- [ ] Frontend sabe a URL da API

### 💡 Dica

Se tudo estiver OK mas a página ainda está preta, pode ser que:
1. O React está renderizando mas com fundo preto (CSS)
2. A página está carregando mas sem dados (banco vazio)
3. Há um erro silencioso no JavaScript

Sempre verifique o Console do DevTools primeiro!

## 🚨 Outros Problemas Comuns

### Worker Retorna 500

```bash
# Ver logs
wrangler tail abottsplay-api

# Re-deploy
wrangler deploy
```

### Banco de Dados Não Responde

```bash
# Verificar binding
wrangler d1 list

# Testar query
wrangler d1 execute abottsplay-db --remote --command "SELECT 1"
```

### Upload Falha

```bash
# Verificar bucket
wrangler r2 bucket list

# Verificar permissões
wrangler whoami
```
