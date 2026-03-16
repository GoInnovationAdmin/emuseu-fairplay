#!/bin/bash

# Script para refatorar URLs hardcoded para usar variáveis de ambiente
# Substitui URLs diretas por imports do arquivo de configuração

set -e

echo "🔄 Iniciando refatoração de URLs hardcoded..."

# Cores para output
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Contador de arquivos modificados
count=0

# Função para processar arquivos
process_file() {
    local file=$1
    local modified=false
    
    # Verificar se arquivo contém URLs hardcoded
    if grep -q "https://abottsplay-api.guerra-996.workers.dev" "$file" || \
       grep -q "https://abotts.goinnovation.ai" "$file"; then
        
        echo -e "${YELLOW}Processando:${NC} $file"
        
        # Substituir URL da API
        if grep -q "https://abottsplay-api.guerra-996.workers.dev" "$file"; then
            sed -i '' 's|https://abottsplay-api.guerra-996.workers.dev/api|${API_URL}|g' "$file"
            sed -i '' 's|https://abottsplay-api.guerra-996.workers.dev|${API_URL}|g' "$file"
            modified=true
        fi
        
        # Substituir URL do R2
        if grep -q "https://abotts.goinnovation.ai" "$file"; then
            sed -i '' 's|https://abotts.goinnovation.ai|${R2_URL}|g' "$file"
            modified=true
        fi
        
        # Adicionar import no topo do arquivo se não existir
        if ! grep -q "from '@/config/env'" "$file" && ! grep -q "from '../config/env'" "$file"; then
            # Detectar se é TypeScript ou TSX
            if [[ $file == *.tsx ]]; then
                # Para arquivos TSX, adicionar após os imports do React
                if grep -q "^import.*from 'react'" "$file"; then
                    sed -i '' "/^import.*from 'react'/a\\
import { API_URL, R2_URL } from '@/config/env'
" "$file"
                else
                    # Se não tem import do React, adicionar no início
                    sed -i '' "1i\\
import { API_URL, R2_URL } from '@/config/env'\\

" "$file"
                fi
            else
                # Para arquivos TS, adicionar no início
                sed -i '' "1i\\
import { API_URL, R2_URL } from '@/config/env'\\

" "$file"
            fi
        fi
        
        if [ "$modified" = true ]; then
            ((count++))
            echo -e "${GREEN}✓${NC} Atualizado"
        fi
    fi
}

# Processar todos os arquivos TypeScript/TSX no src
echo ""
echo "Buscando arquivos com URLs hardcoded..."
echo ""

find src -type f \( -name "*.ts" -o -name "*.tsx" \) | while read -r file; do
    process_file "$file"
done

echo ""
echo -e "${GREEN}✅ Refatoração concluída!${NC}"
echo -e "Total de arquivos modificados: ${GREEN}$count${NC}"
echo ""
echo "Próximos passos:"
echo "1. Revisar as mudanças: git diff"
echo "2. Testar localmente: npm run dev"
echo "3. Build: npm run build"
echo "4. Commit: git add . && git commit -m 'refactor: use environment variables for URLs'"
