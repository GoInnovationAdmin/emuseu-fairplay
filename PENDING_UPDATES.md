# Funcionalidades Pendentes - eMuseu do Esporte

Comparação com GoPlay v2.5.8 (08/02/2026)

## Funcionalidades Faltantes

### 1. "Ver mais" condicional no ContentCarousel
- Botão "Ver mais" no final do trilho, só aparece se `totalCount > content.length`
- **Arquivos**: `ContentCarousel.tsx`, `HomePage.tsx`, `content.ts`

### 2. YouTube auto-import
- Tabela `youtube_import_jobs`, rota `/api/youtube-import`, cron trigger a cada 2h
- UI no admin (seção "Importação automática YouTube" em BulkImport.tsx)
- **Arquivos**: `youtube-import.ts` (criar), `index.ts`, `BulkImport.tsx`, `AdminPage.tsx`, `wrangler.toml`
- **DB**: criar tabela `youtube_import_jobs`
- **Secret**: `YOUTUBE_MONITOR_KEY` = `GoPlay-YT-Monitor-2026`

### 3. `hide_from_home` no menu
- Filtro para esconder trilhos da home page
- **Arquivos**: `HomePage.tsx`, `content.ts`
- **DB**: coluna `hide_from_home` na tabela `menu_items`

### 4. `featuredConfig` avançado
- Config do trilho de destaques: label customizado, auto_scroll, require_auth, randomize_order
- **Arquivos**: `HomePage.tsx`, `content.ts`

### 5. Formato `story` no ContentCarousel/ContentCard
- Suporte a thumbFormat `story` (circular, 120px)
- **Arquivos**: `ContentCarousel.tsx`, `ContentCard.tsx`

### 6. `totalCount` no backend
- Query COUNT por trilho para saber total de itens (necessário para "Ver mais")
- **Arquivos**: `content.ts`

### 7. `use_uplynk_token` no content
- Campo para controle de token Uplynk no create/update de conteúdo
- **Arquivos**: `content.ts`

### 8. Partial featured update
- Permite atualizar apenas `is_featured` sem reenviar todos os campos
- **Arquivos**: `content.ts`

### 9. `/api/upload` alias
- Alias de `/api/upload` para `/api/media/upload`
- **Arquivos**: `index.ts`

### 10. Menu rename admin
- "Importação em Lote" → "Importação em lote/automática"
- **Arquivos**: `AdminPage.tsx`

### 11. `social_tiktok` nos settings
- Campo TikTok nos settings permitidos
- **Arquivos**: `settings.ts`

### 12. Scheduled handler (cron)
- Handler para cron trigger no worker (YouTube auto-import)
- **Arquivos**: `index.ts`, `wrangler.toml`

## Abordagem Recomendada

Copiar `src/` do GoPlay para eMuseu (rsync) e restaurar arquivos específicos:
- `src/config/env.ts` — domínio emuseudoesporte
- `src/worker/utils/cors.ts` — CORS emuseudoesporte
- `src/worker/frontend.ts` — hotlink protection emuseudoesporte
- `src/components/fairplay/` — manter (específico do eMuseu)
- `src/pages/FairPlayPage.tsx` — manter (específico do eMuseu)
- `src/components/Footer.tsx` — manter (sem Powered by)
- `src/main.tsx` — manter (nome "eMuseu do Esporte")
- `src/version.ts` — manter versão do eMuseu

## Funcionalidades Exclusivas do eMuseu (NÃO sobrescrever)
- **FairPlay globe** — `/api/content/countries`, `FairPlayPage.tsx`, `Avatar2D.tsx`, `ChatWidget.tsx`
- **Footer** — sem "Powered by GoInnovation"
