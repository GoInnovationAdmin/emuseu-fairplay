#!/bin/bash

# Script para listar arquivos do bucket R2 usando a API do Cloudflare
# Requer: CLOUDFLARE_API_TOKEN configurado

ACCOUNT_ID="9968332d64c09b683aa94f2361af9019"
BUCKET_NAME="abotts"

echo "📋 Listando arquivos do bucket: $BUCKET_NAME"
echo ""

# Verificar se tem API token
if [ -z "$CLOUDFLARE_API_TOKEN" ]; then
    echo "❌ Erro: CLOUDFLARE_API_TOKEN não configurado"
    echo ""
    echo "Para configurar:"
    echo "1. Acesse: https://dash.cloudflare.com/profile/api-tokens"
    echo "2. Crie um token com permissão 'R2 Read'"
    echo "3. Execute: export CLOUDFLARE_API_TOKEN='seu-token'"
    echo ""
    echo "Ou use o Dashboard Cloudflare:"
    echo "https://dash.cloudflare.com → R2 → Bucket 'abotts' → Objects"
    exit 1
fi

# Listar objetos via API
curl -s -X GET \
  "https://api.cloudflare.com/client/v4/accounts/$ACCOUNT_ID/r2/buckets/$BUCKET_NAME/objects" \
  -H "Authorization: Bearer $CLOUDFLARE_API_TOKEN" \
  -H "Content-Type: application/json" | jq -r '.result.objects[].key' 2>/dev/null || echo "Erro ao listar arquivos"
