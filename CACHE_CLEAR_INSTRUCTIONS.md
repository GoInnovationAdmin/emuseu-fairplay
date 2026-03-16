# Como Limpar o Cache Completamente

## Problema
Após atualizar dados no banco de dados, os trilhos não aparecem na home devido ao cache em múltiplas camadas:
1. Cache do R2 (servidor - 30 minutos)
2. Cache do React Query (navegador)
3. Cache do navegador

## Solução Completa

### 1. Limpar Cache do Servidor (R2)
```bash
# Deletar caches específicos
wrangler r2 object delete abotts/cache/menu_items.json --remote
wrangler r2 object delete abotts/cache/menu_items_all.json --remote
wrangler r2 object delete abotts/cache/content_list.json --remote
```

### 2. Limpar Cache do Navegador

#### Chrome/Edge (Mac):
1. Abra DevTools: `Cmd + Option + I`
2. Clique com botão direito no ícone de recarregar
3. Selecione **"Limpar cache e recarregar forçado"**

Ou simplesmente: `Cmd + Shift + R`

#### Chrome/Edge (Windows):
1. Abra DevTools: `Ctrl + Shift + I`
2. Clique com botão direito no ícone de recarregar
3. Selecione **"Empty Cache and Hard Reload"**

Ou simplesmente: `Ctrl + Shift + R`

#### Firefox:
`Ctrl + Shift + R` (Windows) ou `Cmd + Shift + R` (Mac)

#### Safari:
`Cmd + Option + R`

### 3. Limpar LocalStorage (React Query Cache)

Abra o Console do navegador (`F12`) e execute:
```javascript
localStorage.clear()
location.reload()
```

## Script Automatizado

Execute este comando para limpar todos os caches do servidor:
```bash
npm run cache:clear
```

Ou manualmente:
```bash
./scripts/clear-cache.sh
```

## Verificação

Após limpar o cache, verifique se os trilhos aparecem:
1. Abra: https://abotts.goinnovation.ai
2. Force reload: `Cmd/Ctrl + Shift + R`
3. Verifique se os trilhos aparecem:
   - ✅ AbottsCast
   - ✅ Abotts Series
   - ✅ Sobre nos

## Troubleshooting

### Os trilhos ainda não aparecem?

1. **Verifique a API diretamente:**
```bash
curl "https://abottsplay-api.guerra-996.workers.dev/api/menu?all=true" | jq '.data[] | select(.type == "content_type") | .label'
```

2. **Verifique se há conteúdo:**
```bash
curl "https://abottsplay-api.guerra-996.workers.dev/api/content?type=abottscast&limit=1" | jq '.data | length'
```

3. **Modo Anônimo:**
   - Abra uma janela anônima/privada
   - Acesse o site
   - Se funcionar, o problema é cache local

### Ainda não funciona?

Entre em contato com o desenvolvedor com as seguintes informações:
- Navegador e versão
- Output dos comandos de verificação acima
- Screenshot do console do navegador (F12 → Console)
