#!/usr/bin/env node

const fs = require('fs');
const path = require('path');

function fixFile(filePath) {
  try {
    let content = fs.readFileSync(filePath, 'utf8');
    let modified = false;

    // Padrão: `${API_URL}/path' -> `${API_URL}/path`
    // Padrão: `${R2_URL}/path' -> `${R2_URL}/path`
    
    const patterns = [
      // fetch(`${API_URL}/path', { -> fetch(`${API_URL}/path`, {
      { from: /`\$\{API_URL\}\/([^`']*)',/g, to: '`${API_URL}/$1`,' },
      { from: /`\$\{R2_URL\}\/([^`']*)',/g, to: '`${R2_URL}/$1`,' },
      
      // fetch(`${API_URL}/path') -> fetch(`${API_URL}/path`)
      { from: /`\$\{API_URL\}\/([^`']*)'(\))/g, to: '`${API_URL}/$1`$2' },
      { from: /`\$\{R2_URL\}\/([^`']*)'(\))/g, to: '`${R2_URL}/$1`$2' },
      
      // navigate(`${API_URL}/path') -> navigate(`${API_URL}/path`)
      { from: /`\$\{API_URL\}([^`']*)'(\))/g, to: '`${API_URL}$1`$2' },
      { from: /`\$\{R2_URL\}([^`']*)'(\))/g, to: '`${R2_URL}$1`$2' },
      
      // Outros casos
      { from: /`\$\{API_URL\}\/([^`']*)'\s*\)/g, to: '`${API_URL}/$1`)' },
      { from: /`\$\{R2_URL\}\/([^`']*)'\s*\)/g, to: '`${R2_URL}/$1`)' },
    ];

    patterns.forEach(({ from, to }) => {
      if (from.test(content)) {
        content = content.replace(from, to);
        modified = true;
      }
    });

    if (modified) {
      fs.writeFileSync(filePath, content, 'utf8');
      console.log(`✅ ${path.basename(filePath)}`);
      return true;
    }

    return false;
  } catch (error) {
    console.error(`❌ ${path.basename(filePath)}:`, error.message);
    return false;
  }
}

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

console.log('🔄 Corrigindo aspas em template literals...\n');

const srcDir = path.join(__dirname, '..', 'src');
let count = 0;

walkDir(srcDir, (filePath) => {
  if (fixFile(filePath)) {
    count++;
  }
});

console.log(`\n✅ ${count} arquivos corrigidos!`);
