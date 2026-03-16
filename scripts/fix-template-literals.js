#!/usr/bin/env node

const fs = require('fs');
const path = require('path');

// Função para processar um arquivo
function processFile(filePath) {
  try {
    let content = fs.readFileSync(filePath, 'utf8');
    let modified = false;

    // Substituir '${API_URL} por `${API_URL}
    if (content.includes("'${API_URL}")) {
      content = content.replace(/'\$\{API_URL\}/g, '`${API_URL}');
      modified = true;
    }

    // Substituir '${R2_URL} por `${R2_URL}
    if (content.includes("'${R2_URL}")) {
      content = content.replace(/'\$\{R2_URL\}/g, '`${R2_URL}');
      modified = true;
    }

    // Fechar template literals que ficaram abertos
    if (content.includes("`${API_URL}/") && !content.match(/`\$\{API_URL\}\/[^`]*`/)) {
      content = content.replace(/`\$\{API_URL\}\/([^']*)']/g, '`${API_URL}/$1`]');
      content = content.replace(/`\$\{API_URL\}\/([^']*)'}/g, '`${API_URL}/$1`}');
      content = content.replace(/`\$\{API_URL\}\/([^']*)'\)/g, '`${API_URL}/$1`)');
      content = content.replace(/`\$\{API_URL\}\/([^']*)',/g, '`${API_URL}/$1`,');
      modified = true;
    }

    if (content.includes("`${R2_URL}/") && !content.match(/`\$\{R2_URL\}\/[^`]*`/)) {
      content = content.replace(/`\$\{R2_URL\}\/([^']*)']/g, '`${R2_URL}/$1`]');
      content = content.replace(/`\$\{R2_URL\}\/([^']*)'}/g, '`${R2_URL}/$1`}');
      content = content.replace(/`\$\{R2_URL\}\/([^']*)'\)/g, '`${R2_URL}/$1`)');
      content = content.replace(/`\$\{R2_URL\}\/([^']*)',/g, '`${R2_URL}/$1`,');
      modified = true;
    }

    // Adicionar import se necessário
    const hasApiUrl = content.includes('${API_URL}');
    const hasR2Url = content.includes('${R2_URL}');
    const hasImport = content.includes("from '../config/env'") || content.includes("from '@/config/env'");

    if ((hasApiUrl || hasR2Url) && !hasImport) {
      // Determinar caminho relativo
      let importPath = '../config/env';
      if (filePath.includes('/pages/admin/')) {
        importPath = '../../config/env';
      } else if (filePath.includes('/pages/')) {
        importPath = '../config/env';
      } else if (filePath.includes('/components/')) {
        importPath = '../config/env';
      } else if (filePath.includes('/hooks/')) {
        importPath = '../config/env';
      } else if (filePath.includes('/lib/')) {
        importPath = '../config/env';
      }

      // Construir import
      const imports = [];
      if (hasApiUrl) imports.push('API_URL');
      if (hasR2Url) imports.push('R2_URL');
      const importStatement = `import { ${imports.join(', ')} } from '${importPath}'\n`;

      // Encontrar onde inserir (após último import)
      const lines = content.split('\n');
      let insertIndex = 0;
      for (let i = 0; i < lines.length; i++) {
        if (lines[i].trim().startsWith('import ')) {
          insertIndex = i + 1;
        }
      }

      lines.splice(insertIndex, 0, importStatement);
      content = lines.join('\n');
      modified = true;
    }

    if (modified) {
      fs.writeFileSync(filePath, content, 'utf8');
      console.log(`✅ ${filePath}`);
      return true;
    }

    return false;
  } catch (error) {
    console.error(`❌ Erro em ${filePath}:`, error.message);
    return false;
  }
}

// Função para percorrer diretórios
function walkDir(dir, callback) {
  const files = fs.readdirSync(dir);
  files.forEach(file => {
    const filePath = path.join(dir, file);
    const stat = fs.statSync(filePath);
    if (stat.isDirectory()) {
      walkDir(filePath, callback);
    } else if (stat.isFile() && (file.endsWith('.ts') || file.endsWith('.tsx')) && !file.endsWith('.d.ts')) {
      callback(filePath);
    }
  });
}

// Main
console.log('🔄 Corrigindo template literals...\n');

const srcDir = path.join(__dirname, '..', 'src');
let count = 0;

walkDir(srcDir, (filePath) => {
  if (processFile(filePath)) {
    count++;
  }
});

console.log(`\n✅ ${count} arquivos corrigidos!`);
console.log('\n📋 Próximos passos:');
console.log('   1. Revisar: git diff');
console.log('   2. Testar: npm run dev');
console.log('   3. Build: npm run build');
