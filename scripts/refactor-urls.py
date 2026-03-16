#!/usr/bin/env python3
"""
Script para refatorar URLs hardcoded para usar variáveis de ambiente
Substitui URLs diretas por imports do arquivo de configuração
"""

import os
import re
from pathlib import Path

# URLs antigas para substituir
OLD_API_URL = "https://abottsplay-api.guerra-996.workers.dev"
OLD_R2_URL = "https://abotts.goinnovation.ai"

# Padrões de substituição
PATTERNS = [
    # API URLs
    (rf'{OLD_API_URL}/api', '${API_URL}'),
    (rf'{OLD_API_URL}', '${API_URL}'),
    # R2 URLs
    (rf'{OLD_R2_URL}', '${R2_URL}'),
]

def has_hardcoded_url(content):
    """Verifica se o arquivo contém URLs hardcoded"""
    return OLD_API_URL in content or OLD_R2_URL in content

def add_import_statement(content, file_path):
    """Adiciona import do config/env se não existir"""
    
    # Verificar se já tem o import
    if "from '@/config/env'" in content or "from '../config/env'" in content:
        return content
    
    # Determinar o caminho relativo correto
    if '/pages/admin/' in file_path:
        import_path = '../../config/env'
    elif '/pages/' in file_path:
        import_path = '../config/env'
    elif '/components/' in file_path:
        import_path = '../config/env'
    elif '/hooks/' in file_path:
        import_path = '../config/env'
    elif '/lib/' in file_path:
        import_path = '../config/env'
    else:
        import_path = '@/config/env'
    
    import_statement = f"import {{ API_URL, R2_URL }} from '{import_path}'\n"
    
    # Encontrar onde inserir o import (após outros imports)
    lines = content.split('\n')
    insert_index = 0
    
    # Procurar último import
    for i, line in enumerate(lines):
        if line.strip().startswith('import '):
            insert_index = i + 1
    
    # Se não encontrou imports, inserir no início
    if insert_index == 0:
        return import_statement + '\n' + content
    
    # Inserir após os imports existentes
    lines.insert(insert_index, import_statement)
    return '\n'.join(lines)

def replace_urls(content):
    """Substitui URLs hardcoded por variáveis"""
    for pattern, replacement in PATTERNS:
        content = content.replace(pattern, replacement)
    return content

def process_file(file_path):
    """Processa um arquivo individual"""
    try:
        with open(file_path, 'r', encoding='utf-8') as f:
            content = f.read()
        
        # Verificar se tem URLs hardcoded
        if not has_hardcoded_url(content):
            return False
        
        print(f"  📝 Processando: {file_path}")
        
        # Substituir URLs
        new_content = replace_urls(content)
        
        # Adicionar import
        new_content = add_import_statement(new_content, file_path)
        
        # Salvar arquivo
        with open(file_path, 'w', encoding='utf-8') as f:
            f.write(new_content)
        
        return True
        
    except Exception as e:
        print(f"  ❌ Erro ao processar {file_path}: {e}")
        return False

def main():
    """Função principal"""
    print("🔄 Iniciando refatoração de URLs hardcoded...\n")
    
    # Diretório base
    src_dir = Path(__file__).parent.parent / 'src'
    
    if not src_dir.exists():
        print(f"❌ Diretório src não encontrado: {src_dir}")
        return
    
    # Contador
    total_files = 0
    modified_files = 0
    
    # Processar todos os arquivos .ts e .tsx
    for ext in ['*.ts', '*.tsx']:
        for file_path in src_dir.rglob(ext):
            # Ignorar arquivos de definição de tipos
            if file_path.name.endswith('.d.ts'):
                continue
            
            # Ignorar node_modules
            if 'node_modules' in str(file_path):
                continue
            
            total_files += 1
            if process_file(file_path):
                modified_files += 1
    
    print(f"\n✅ Refatoração concluída!")
    print(f"   Total de arquivos verificados: {total_files}")
    print(f"   Arquivos modificados: {modified_files}")
    print(f"\n📋 Próximos passos:")
    print(f"   1. Revisar as mudanças: git diff")
    print(f"   2. Testar localmente: npm run dev")
    print(f"   3. Build: npm run build")
    print(f"   4. Commit: git add . && git commit -m 'refactor: use environment variables for URLs'")

if __name__ == '__main__':
    main()
