#!/bin/bash

# Script para limpar o cache do AbottsPlay
# Uso: ./scripts/clear-cache.sh

# Ler o token do arquivo .env.production
ADMIN_TOKEN=$(grep VITE_ADMIN_TOKEN .env.production | cut -d'=' -f2 | tr -d '"' | tr -d "'")

if [ -z "$ADMIN_TOKEN" ]; then
    echo "❌ Erro: ADMIN_TOKEN não encontrado em .env.production"
    exit 1
fi

echo "🧹 Limpando cache do AbottsPlay..."

RESPONSE=$(curl -s -X POST "https://abottsplay-api.guerra-996.workers.dev/api/cache/clear" \
    -H "Authorization: Bearer $ADMIN_TOKEN" \
    -H "Content-Type: application/json")

if echo "$RESPONSE" | grep -q "success.*true"; then
    echo "✅ Cache limpo com sucesso!"
    echo "$RESPONSE" | jq '.' 2>/dev/null || echo "$RESPONSE"
else
    echo "❌ Erro ao limpar cache:"
    echo "$RESPONSE" | jq '.' 2>/dev/null || echo "$RESPONSE"
    exit 1
fi
