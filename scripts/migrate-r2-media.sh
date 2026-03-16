#!/bin/bash

# Script para copiar arquivos de mídia do bucket abotts para play
# Ignora arquivos de cache e assets do frontend

set -e

OLD_BUCKET="abotts"
NEW_BUCKET="play"
TEMP_DIR="/tmp/r2-migration-$$"

echo "🔄 Iniciando migração de mídia de $OLD_BUCKET para $NEW_BUCKET..."
echo ""

# Criar diretório temporário
mkdir -p "$TEMP_DIR"

# Função para copiar um arquivo
copy_file() {
    local file=$1
    local filename=$(basename "$file")
    
    # Ignorar arquivos de cache e assets do frontend
    if [[ $file == cache/* ]] || [[ $file == assets/* ]] || [[ $file == index.html ]] || [[ $file == _routes.json ]]; then
        echo "⏭️  Ignorando: $file"
        return
    fi
    
    echo "📦 Copiando: $file"
    
    # Download do bucket antigo
    if wrangler r2 object get "$OLD_BUCKET/$file" --file="$TEMP_DIR/$filename" 2>/dev/null; then
        # Upload para bucket novo
        if wrangler r2 object put "$NEW_BUCKET/$file" --file="$TEMP_DIR/$filename" 2>/dev/null; then
            echo "   ✅ Copiado com sucesso"
            rm -f "$TEMP_DIR/$filename"
        else
            echo "   ❌ Erro ao fazer upload"
        fi
    else
        echo "   ⚠️  Erro ao fazer download (arquivo pode não existir)"
    fi
}

# Listar arquivos do bucket antigo
echo "📋 Listando arquivos do bucket $OLD_BUCKET..."
echo ""

# Nota: wrangler r2 não tem comando list direto, vamos usar uma abordagem diferente
# Vamos tentar copiar arquivos conhecidos ou usar o dashboard

echo "⚠️  ATENÇÃO: O Wrangler não possui comando 'list' para R2."
echo "Você tem duas opções:"
echo ""
echo "1. Usar o Dashboard Cloudflare:"
echo "   - Acesse: https://dash.cloudflare.com"
echo "   - R2 → Bucket 'abotts'"
echo "   - Baixe os arquivos de mídia"
echo "   - R2 → Bucket 'play'"
echo "   - Faça upload dos arquivos"
echo ""
echo "2. Usar a API do Cloudflare (requer configuração adicional)"
echo ""
echo "3. Fazer novos uploads via admin panel (recomendado se poucos arquivos)"
echo ""

# Limpar
rm -rf "$TEMP_DIR"

echo "ℹ️  Para listar arquivos via API, você pode usar:"
echo "   curl -X GET 'https://api.cloudflare.com/client/v4/accounts/9968332d64c09b683aa94f2361af9019/r2/buckets/abotts/objects' \\"
echo "     -H 'Authorization: Bearer YOUR_API_TOKEN'"
