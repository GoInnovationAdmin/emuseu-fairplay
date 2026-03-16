# Database Backups - AbottsPlay

Este diretório contém backups completos do banco de dados D1 do projeto AbottsPlay.

## 📦 Conteúdo dos Backups

Cada arquivo de backup contém:

### ✅ Schemas Completos
- Todas as definições de tabelas (`CREATE TABLE`)
- Todos os índices (`CREATE INDEX`)
- Estrutura completa do banco de dados

### ✅ Dados Completos
- **TODAS** as tabelas (incluindo sistema)
- **TODOS** os registros de cada tabela
- Formato: `INSERT INTO` statements prontos para execução

### 📊 Tabelas Incluídas

1. **_cf_KV** - Cache interno Cloudflare
2. **banners** - Banners promocionais
3. **categories** - Categorias de conteúdo
4. **content** - Conteúdos (vídeos, podcasts, etc)
5. **content_categories** - Relação N:N
6. **content_types** - Tipos de conteúdo
7. **d1_migrations** - Histórico de migrations
8. **episodes** - Episódios de séries
9. **hero_items** - Itens do carrossel hero
10. **menu_items** - Itens do menu/trilhos
11. **pages** - Páginas customizadas
12. **seasons** - Temporadas de séries
13. **settings** - Configurações (deprecated)
14. **site_settings** - Configurações do site
15. **sqlite_sequence** - Sequências SQLite

## 🔄 Como Restaurar um Backup

### Opção 1: Restaurar em Novo Database (Migração)

```bash
# 1. Criar novo database
wrangler d1 create novo-projeto-db

# 2. Restaurar backup
wrangler d1 execute novo-projeto-db --remote --file=backups/database-backup-COMPLETE-[DATA].sql

# 3. Atualizar wrangler.toml com novo database_id
```

### Opção 2: Restaurar em Database Existente (Recuperação)

⚠️ **ATENÇÃO**: Isso irá SOBRESCREVER todos os dados atuais!

```bash
# 1. Fazer backup do estado atual primeiro!
./scripts/backup-database.sh

# 2. Limpar database (opcional - se quiser começar do zero)
# Não há comando direto, mas você pode deletar e recriar

# 3. Restaurar backup
wrangler d1 execute abottsplay-db --remote --file=backups/database-backup-COMPLETE-[DATA].sql
```

## 📝 Formato do Arquivo

```sql
-- ============================================
-- AbottsPlay Database - BACKUP COMPLETO
-- ============================================
-- Database Name: abottsplay-db
-- Database ID: 83073d07-82ec-4572-974f-977519f46da0
-- Backup Date: [DATA]
-- Purpose: Migração de Domínio
-- ============================================

PRAGMA foreign_keys=OFF;
BEGIN TRANSACTION;

-- Schemas de todas as tabelas
CREATE TABLE ...

-- Índices
CREATE INDEX ...

-- Dados de todas as tabelas
INSERT INTO ...

COMMIT;
```

## 🛠️ Criar Novo Backup

```bash
# Executar script de backup
./scripts/backup-database.sh

# Arquivo será criado em:
# backups/database-backup-COMPLETE-[TIMESTAMP].sql
```

## 📊 Estatísticas do Último Backup

**Arquivo**: `database-backup-COMPLETE-20251123_123606.sql`
- **Tamanho**: 108 KB
- **Linhas**: 422
- **Tabelas**: 15
- **Registros Totais**: ~135
  - content: 109 registros
  - menu_items: 7 registros
  - hero_items: 3 registros
  - pages: 4 registros
  - content_types: 4 registros
  - site_settings: 1 registro
  - banners: 1 registro
  - settings: 6 registros
  - sqlite_sequence: 7 registros

## 🎯 Uso para Migração de Domínio

Este backup foi criado especificamente para facilitar a migração futura do sistema para outro domínio.

### Passos da Migração:

1. ✅ **Backup Completo** (este arquivo)
2. ⏳ Criar nova infraestrutura Cloudflare
3. ⏳ Criar novo D1 Database
4. ⏳ Restaurar este backup no novo database
5. ⏳ Atualizar configurações (domínios, URLs)
6. ⏳ Deploy do novo sistema

Ver `DOMAIN_MIGRATION_GUIDE.md` na raiz do projeto para guia completo.

## 🔒 Segurança

- ⚠️ **NÃO** commitar backups no Git (já está no .gitignore)
- ⚠️ Backups contêm TODOS os dados do sistema
- ⚠️ Manter backups em local seguro
- ✅ Fazer backup antes de qualquer migração
- ✅ Testar restauração em ambiente de teste primeiro

## 📅 Política de Retenção

- Manter backups dos últimos 30 dias
- Backup semanal para arquivo de longo prazo
- Backup antes de cada deploy importante
- Backup antes de migração de domínio

## 🆘 Troubleshooting

### Erro: "UNIQUE constraint failed"
- O database de destino já tem dados
- Solução: Limpar database ou usar novo database vazio

### Erro: "no such table"
- Executar migrations primeiro
- Ou usar backup que já contém CREATE TABLE

### Erro: "foreign key constraint"
- Desabilitar foreign keys: `PRAGMA foreign_keys=OFF;`
- Já incluído no backup

## 📞 Suporte

Em caso de problemas com backup/restauração:
1. Verificar logs do wrangler
2. Testar em database local primeiro
3. Consultar documentação Cloudflare D1

---

**Última Atualização**: 23/11/2024
**Versão do Script**: 1.0
**Database ID**: 83073d07-82ec-4572-974f-977519f46da0
