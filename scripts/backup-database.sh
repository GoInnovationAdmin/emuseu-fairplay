#!/bin/bash

# Script de Backup COMPLETO do Database D1 - eMuseu do Esporte
# Exporta TODAS as tabelas, schema, índices e dados do banco de dados
# Para uso em migração de domínio

set -e

DATABASE_NAME="play-emuseudoesporte-db"
DATABASE_ID="12daed14-784f-44d3-8a5b-c899fd0e56a8"
BACKUP_FILE="database-backup-COMPLETE-$(date +%Y%m%d_%H%M%S).sql"
BACKUP_DIR="backups"

echo "🗄️  Iniciando backup COMPLETO do database: $DATABASE_NAME"
echo "📁 Arquivo de destino: $BACKUP_DIR/$BACKUP_FILE"

# Criar diretório de backups se não existir
mkdir -p $BACKUP_DIR

# Iniciar arquivo de backup
cat > "$BACKUP_DIR/$BACKUP_FILE" << EOF
-- ============================================
-- eMuseu do Esporte Database - BACKUP COMPLETO
-- ============================================
-- Database Name: $DATABASE_NAME
-- Database ID: $DATABASE_ID
-- Backup Date: $(date)
-- Purpose: Backup Automatizado Diário
-- ============================================
-- IMPORTANTE: Este backup contém TUDO:
-- - Todas as tabelas (incluindo sistema)
-- - Todos os dados
-- - Todos os índices
-- - Todas as migrations aplicadas
-- ============================================

PRAGMA foreign_keys=OFF;
BEGIN TRANSACTION;

EOF

echo ""
echo "📋 Obtendo lista de TODAS as tabelas..."

# Obter TODAS as tabelas (incluindo sistema)
TABLES=$(wrangler d1 execute $DATABASE_NAME --remote --json \
  --command "SELECT name FROM sqlite_master WHERE type='table' ORDER BY name" 2>/dev/null | \
  node -e "
    const data = JSON.parse(require('fs').readFileSync(0, 'utf-8'));
    if (data && data[0] && data[0].results) {
      data[0].results.forEach(row => console.log(row.name));
    }
  " || echo "")

echo ""
echo "📊 Exportando schema de TODAS as tabelas..."

# Exportar CREATE TABLE statements para todas as tabelas
wrangler d1 execute $DATABASE_NAME --remote --json \
  --command "SELECT sql FROM sqlite_master WHERE type='table' AND sql IS NOT NULL ORDER BY name" 2>/dev/null | \
  node -e "
    const data = JSON.parse(require('fs').readFileSync(0, 'utf-8'));
    if (data && data[0] && data[0].results) {
      console.log('-- ============================================');
      console.log('-- TABLE SCHEMAS');
      console.log('-- ============================================');
      console.log('');
      data[0].results.forEach(row => {
        console.log(row.sql + ';');
        console.log('');
      });
    }
  " >> "$BACKUP_DIR/$BACKUP_FILE" 2>/dev/null || echo "-- No schemas to export" >> "$BACKUP_DIR/$BACKUP_FILE"

echo ""
echo "🔍 Exportando índices..."

# Exportar CREATE INDEX statements
wrangler d1 execute $DATABASE_NAME --remote --json \
  --command "SELECT sql FROM sqlite_master WHERE type='index' AND sql IS NOT NULL ORDER BY name" 2>/dev/null | \
  node -e "
    const data = JSON.parse(require('fs').readFileSync(0, 'utf-8'));
    if (data && data[0] && data[0].results && data[0].results.length > 0) {
      console.log('-- ============================================');
      console.log('-- INDEXES');
      console.log('-- ============================================');
      console.log('');
      data[0].results.forEach(row => {
        console.log(row.sql + ';');
        console.log('');
      });
    }
  " >> "$BACKUP_DIR/$BACKUP_FILE" 2>/dev/null || echo ""

echo ""
echo "📦 Exportando dados de TODAS as tabelas..."

# Exportar dados de cada tabela
while IFS= read -r table; do
  if [ -n "$table" ]; then
    echo "  📋 Exportando: $table"
    
    # Obter contagem de registros
    count=$(wrangler d1 execute $DATABASE_NAME --remote --json \
      --command "SELECT COUNT(*) as count FROM \`$table\`" 2>/dev/null | \
      node -e "
        try {
          const data = JSON.parse(require('fs').readFileSync(0, 'utf-8'));
          if (data && data[0] && data[0].results && data[0].results[0]) {
            console.log(data[0].results[0].count || 0);
          } else {
            console.log(0);
          }
        } catch(e) {
          console.log(0);
        }
      " || echo "0")
    
    echo "     └─ $count registros"
    
    if [ "$count" != "0" ] && [ -n "$count" ]; then
      # Exportar dados da tabela
      echo "" >> "$BACKUP_DIR/$BACKUP_FILE"
      echo "-- ============================================" >> "$BACKUP_DIR/$BACKUP_FILE"
      echo "-- Data for table: $table ($count rows)" >> "$BACKUP_DIR/$BACKUP_FILE"
      echo "-- ============================================" >> "$BACKUP_DIR/$BACKUP_FILE"
      echo "" >> "$BACKUP_DIR/$BACKUP_FILE"
      
      # Obter dados em formato JSON e converter para INSERT statements
      wrangler d1 execute $DATABASE_NAME --remote --json \
        --command "SELECT * FROM \`$table\`" 2>/dev/null | \
        node -e "
          const data = JSON.parse(require('fs').readFileSync(0, 'utf-8'));
          if (data && data[0] && data[0].results && data[0].results.length > 0) {
            const results = data[0].results;
            const columns = Object.keys(results[0]);
            
            results.forEach(row => {
              const values = columns.map(col => {
                const val = row[col];
                if (val === null) return 'NULL';
                if (typeof val === 'number') return val;
                if (typeof val === 'string') return \"'\" + val.replace(/'/g, \"''\").replace(/\n/g, '\\\\n').replace(/\r/g, '\\\\r') + \"'\";
                return \"'\" + String(val).replace(/'/g, \"''\") + \"'\";
              });
              console.log(\`INSERT INTO \\\`$table\\\` (\${columns.map(c => '\`' + c + '\`').join(', ')}) VALUES (\${values.join(', ')});\`);
            });
          }
        " >> "$BACKUP_DIR/$BACKUP_FILE" 2>/dev/null || echo "-- No data to export" >> "$BACKUP_DIR/$BACKUP_FILE"
      
      echo "" >> "$BACKUP_DIR/$BACKUP_FILE"
    else
      echo "-- Table $table is empty" >> "$BACKUP_DIR/$BACKUP_FILE"
      echo "" >> "$BACKUP_DIR/$BACKUP_FILE"
    fi
  fi
done <<< "$TABLES"

# Finalizar arquivo
echo "" >> "$BACKUP_DIR/$BACKUP_FILE"
echo "COMMIT;" >> "$BACKUP_DIR/$BACKUP_FILE"
echo "" >> "$BACKUP_DIR/$BACKUP_FILE"
echo "-- ============================================" >> "$BACKUP_DIR/$BACKUP_FILE"
echo "-- Backup completed: $(date)" >> "$BACKUP_DIR/$BACKUP_FILE"
echo "-- ============================================" >> "$BACKUP_DIR/$BACKUP_FILE"

echo ""
echo "✅ Backup concluído com sucesso!"
echo "📄 Arquivo: $BACKUP_DIR/$BACKUP_FILE"
echo ""
echo "Para restaurar este backup em outro database:"
echo "  wrangler d1 execute [novo-database] --remote --file=$BACKUP_DIR/$BACKUP_FILE"
echo ""
