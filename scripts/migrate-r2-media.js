#!/usr/bin/env node

/**
 * Script para migrar arquivos de mídia entre buckets R2
 * Usa comandos wrangler para download e upload
 */

const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const os = require('os');

const OLD_BUCKET = 'abotts';
const NEW_BUCKET = 'play';
const TEMP_DIR = path.join(os.tmpdir(), `r2-migration-${Date.now()}`);

// Arquivos a ignorar (frontend assets e cache)
const IGNORE_PATTERNS = [
  /^cache\//,
  /^assets\//,
  /^index\.html$/,
  /^_routes\.json$/,
];

function shouldIgnore(filename) {
  return IGNORE_PATTERNS.some(pattern => pattern.test(filename));
}

function execCommand(command, silent = false) {
  try {
    const result = execSync(command, { 
      encoding: 'utf8',
      stdio: silent ? 'pipe' : 'inherit'
    });
    return { success: true, output: result };
  } catch (error) {
    return { success: false, error: error.message };
  }
}

async function main() {
  console.log('🔄 Iniciando migração de mídia...\n');
  console.log(`📦 Origem: ${OLD_BUCKET}`);
  console.log(`📦 Destino: ${NEW_BUCKET}\n`);

  // Criar diretório temporário
  if (!fs.existsSync(TEMP_DIR)) {
    fs.mkdirSync(TEMP_DIR, { recursive: true });
  }

  console.log('⚠️  NOTA: O Wrangler não possui comando nativo para listar objetos R2.\n');
  console.log('📋 Arquivos conhecidos que serão copiados:\n');

  // Lista de arquivos conhecidos (você pode adicionar mais aqui)
  // Vamos tentar copiar arquivos comuns de mídia
  const knownFiles = [
    // Adicione aqui os nomes dos arquivos que você sabe que existem
    // Exemplo: '1763751289873-wv247i.avif'
  ];

  if (knownFiles.length === 0) {
    console.log('❌ Nenhum arquivo especificado para copiar.\n');
    console.log('📝 Opções:\n');
    console.log('1. Adicione os nomes dos arquivos no array knownFiles deste script');
    console.log('2. Use o Dashboard Cloudflare para copiar manualmente');
    console.log('3. Faça novos uploads via admin panel\n');
    console.log('💡 Para listar arquivos do bucket abotts:');
    console.log('   - Acesse: https://dash.cloudflare.com');
    console.log('   - R2 → Bucket "abotts" → Objects\n');
    
    // Limpar
    fs.rmSync(TEMP_DIR, { recursive: true, force: true });
    return;
  }

  let copied = 0;
  let failed = 0;
  let ignored = 0;

  for (const file of knownFiles) {
    if (shouldIgnore(file)) {
      console.log(`⏭️  Ignorando: ${file}`);
      ignored++;
      continue;
    }

    console.log(`\n📦 Processando: ${file}`);
    
    const tempFile = path.join(TEMP_DIR, path.basename(file));
    
    // Download do bucket antigo
    console.log('   ⬇️  Baixando...');
    const downloadResult = execCommand(
      `wrangler r2 object get ${OLD_BUCKET}/${file} --file="${tempFile}"`,
      true
    );

    if (!downloadResult.success) {
      console.log(`   ❌ Erro ao baixar: ${downloadResult.error}`);
      failed++;
      continue;
    }

    // Upload para bucket novo
    console.log('   ⬆️  Enviando...');
    const uploadResult = execCommand(
      `wrangler r2 object put ${NEW_BUCKET}/${file} --file="${tempFile}"`,
      true
    );

    if (!uploadResult.success) {
      console.log(`   ❌ Erro ao enviar: ${uploadResult.error}`);
      failed++;
    } else {
      console.log('   ✅ Copiado com sucesso');
      copied++;
    }

    // Limpar arquivo temporário
    if (fs.existsSync(tempFile)) {
      fs.unlinkSync(tempFile);
    }
  }

  // Limpar diretório temporário
  fs.rmSync(TEMP_DIR, { recursive: true, force: true });

  console.log('\n' + '='.repeat(50));
  console.log('📊 Resumo da Migração:\n');
  console.log(`   ✅ Copiados: ${copied}`);
  console.log(`   ❌ Falhas: ${failed}`);
  console.log(`   ⏭️  Ignorados: ${ignored}`);
  console.log('='.repeat(50) + '\n');

  if (copied > 0) {
    console.log('🎉 Migração concluída com sucesso!');
  } else {
    console.log('⚠️  Nenhum arquivo foi copiado.');
  }
}

main().catch(error => {
  console.error('❌ Erro:', error);
  process.exit(1);
});
