#!/usr/bin/env node

/**
 * Script para listar e limpar arquivos antigos do R2
 * Mantém apenas os arquivos mais recentes (index.html e assets atuais)
 */

const { execSync } = require('child_process');
const fs = require('fs');

// Ler o index.html para descobrir quais assets estão em uso
const indexPath = './dist/index.html';
if (!fs.existsSync(indexPath)) {
	console.error('❌ Arquivo dist/index.html não encontrado. Execute "npm run build" primeiro.');
	process.exit(1);
}

const indexContent = fs.readFileSync(indexPath, 'utf-8');

// Extrair nomes dos arquivos JS e CSS do index.html
const jsMatch = indexContent.match(/assets\/(index-[a-zA-Z0-9]+\.js)/);
const cssMatch = indexContent.match(/assets\/(index-[a-zA-Z0-9]+\.css)/);

if (!jsMatch || !cssMatch) {
	console.error('❌ Não foi possível encontrar os assets no index.html');
	process.exit(1);
}

const currentJS = jsMatch[1];
const currentCSS = cssMatch[1];

console.log('📋 Arquivos atualmente em uso:');
console.log(`   - assets/${currentJS}`);
console.log(`   - assets/${currentCSS}`);
console.log('');

// Lista de arquivos conhecidos antigos (baseado nos deploys anteriores)
const oldFiles = [
	'assets/index-CYy81YTB.js',
	'assets/index-DGWvYP1a.js',
	'assets/index-B5thQI04.js',
	// Adicione aqui outros arquivos antigos se souber
];

// Filtrar apenas os que NÃO estão em uso
const filesToDelete = oldFiles.filter(file => {
	const filename = file.split('/')[1];
	return filename !== currentJS && filename !== currentCSS;
});

if (filesToDelete.length === 0) {
	console.log('✅ Nenhum arquivo antigo para deletar!');
	process.exit(0);
}

console.log('🗑️  Arquivos antigos que serão deletados:');
filesToDelete.forEach(file => console.log(`   - ${file}`));
console.log('');

// Perguntar confirmação
const readline = require('readline').createInterface({
	input: process.stdin,
	output: process.stdout
});

readline.question('Deseja continuar com a exclusão? (s/N): ', (answer) => {
	readline.close();
	
	if (answer.toLowerCase() !== 's') {
		console.log('❌ Operação cancelada.');
		process.exit(0);
	}
	
	console.log('');
	console.log('🧹 Iniciando limpeza...');
	console.log('');
	
	let deletedCount = 0;
	let errorCount = 0;
	
	filesToDelete.forEach(file => {
		try {
			console.log(`   Deletando: ${file}`);
			execSync(`wrangler r2 object delete abotts/${file} --remote`, { stdio: 'pipe' });
			deletedCount++;
			console.log(`   ✅ Deletado com sucesso`);
		} catch (error) {
			errorCount++;
			console.log(`   ⚠️  Erro ao deletar (pode não existir)`);
		}
	});
	
	console.log('');
	console.log('═══════════════════════════════════════');
	console.log(`✅ Limpeza concluída!`);
	console.log(`   - Arquivos deletados: ${deletedCount}`);
	console.log(`   - Erros/não encontrados: ${errorCount}`);
	console.log('═══════════════════════════════════════');
});
