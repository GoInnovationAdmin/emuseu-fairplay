#!/bin/bash

# Script de deployment do sistema de autenticação
# Execute este script após configurar as secrets

set -e

echo "🚀 Iniciando deployment do sistema de autenticação..."

# 1. Rodar migrações do banco de dados
echo ""
echo "📊 Executando migrações do banco de dados..."
npm run db:migrate

# 2. Fazer deploy do worker
echo ""
echo "⚙️  Fazendo deploy do worker..."
npm run deploy:worker

# 3. Build do frontend
echo ""
echo "🏗️  Buildando frontend..."
npm run build

# 4. Deploy do frontend
echo ""
echo "🌐 Fazendo deploy do frontend..."
npm run deploy:static

echo ""
echo "✅ Deployment concluído com sucesso!"
echo ""
echo "📝 Próximos passos:"
echo "1. Configure as secrets (se ainda não fez):"
echo "   wrangler secret put RESEND_API_KEY --config wrangler.toml"
echo "   wrangler secret put JWT_SECRET --config wrangler.toml"
echo ""
echo "2. Teste o sistema:"
echo "   - Acesse /register para criar uma conta"
echo "   - Acesse /login para fazer login"
echo "   - Acesse /admin/users para gerenciar usuários (como admin)"
echo ""
