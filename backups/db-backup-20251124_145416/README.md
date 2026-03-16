# 📊 Backup Completo do Database AbottsPlay

**Data:** 2025-11-24 14:54:16  
**Database:** abottsplay-db  
**Database ID:** 83073d07-82ec-4572-974f-977519f46da0  
**Account ID:** 9968332d64c09b683aa94f2361af9019

---

## 📁 Arquivos Exportados

### Tabelas Principais (15 arquivos JSON)

1. **content.json** (118 KB) - Conteúdos (vídeos, podcasts, etc)
2. **content_types.json** - Tipos de conteúdo
3. **categories.json** - Categorias
4. **content_categories.json** - Relação N:N
5. **seasons.json** - Temporadas de séries
6. **episodes.json** - Episódios
7. **banners.json** - Banners promocionais
8. **hero_items.json** - Items do carrossel hero
9. **menu_items.json** - Menu de navegação
10. **site_settings.json** - Configurações do site
11. **settings.json** - Configurações gerais (key-value)
12. **pages.json** (1.1 MB) - Páginas customizadas
13. **page_gallery_items.json** - Items de galeria (erro: tabela não existe)
14. **page_team_members.json** - Membros de equipe (erro: tabela não existe)

**Tamanho Total:** ~1.5 MB

---

## 📊 Estrutura do Banco

### Tabelas Existentes (15 tabelas)
- _cf_KV (Cloudflare internal)
- banners
- categories
- content
- content_categories
- content_types
- d1_migrations
- episodes
- hero_items
- menu_items
- pages
- seasons
- settings
- site_settings
- sqlite_sequence (SQLite internal)

### Migrations Aplicadas
20 arquivos de migration (0001 até 0020)

---

## 🔄 Como Restaurar

### 1. Criar nova database
```bash
wrangler d1 create novo-projeto-db
```

### 2. Aplicar migrations
```bash
wrangler d1 migrations apply novo-projeto-db --remote
```

### 3. Importar dados
```bash
# Para cada arquivo JSON, converter para SQL INSERT e executar
# Exemplo:
wrangler d1 execute novo-projeto-db --remote --file=import.sql
```

### 4. Verificar integridade
```bash
wrangler d1 execute novo-projeto-db --remote --command "
SELECT 'content' as tabela, COUNT(*) as registros FROM content
UNION ALL SELECT 'categories', COUNT(*) FROM categories
UNION ALL SELECT 'banners', COUNT(*) FROM banners
"
```

---

## ⚠️ Notas Importantes

1. **Tabelas não encontradas:** `page_gallery_items` e `page_team_members` não existem no banco atual
2. **Formato:** Todos os dados estão em formato JSON do Cloudflare D1
3. **URLs de mídia:** Verificar se URLs do R2 precisam ser atualizadas após migração
4. **Foreign Keys:** Importar na ordem correta (content_types → content → content_categories)

---

## 📝 Comandos Úteis

### Listar todas as tabelas
```bash
wrangler d1 execute abottsplay-db --remote --command "SELECT name FROM sqlite_master WHERE type='table'"
```

### Contar registros
```bash
wrangler d1 execute abottsplay-db --remote --command "SELECT COUNT(*) FROM [tabela]"
```

### Exportar tabela
```bash
wrangler d1 execute abottsplay-db --remote --command "SELECT * FROM [tabela]" --json > [tabela].json
```

---

**Backup criado por:** Cascade AI  
**Projeto:** AbottsPlay - Plataforma de Streaming OTT
