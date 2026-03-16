// Script para listar todas as URLs de imagens AVIF no site
// Cole este código no console do navegador (F12)

(function() {
	console.log('🔍 Buscando todas as imagens AVIF no site...\n');
	
	// Buscar todas as tags <img>
	const images = document.querySelectorAll('img');
	const avifUrls = new Set();
	
	images.forEach(img => {
		const src = img.src || img.getAttribute('src');
		if (src && src.toLowerCase().includes('.avif')) {
			avifUrls.add(src);
		}
	});
	
	// Buscar em backgrounds CSS
	const allElements = document.querySelectorAll('*');
	allElements.forEach(el => {
		const style = window.getComputedStyle(el);
		const bgImage = style.backgroundImage;
		
		if (bgImage && bgImage !== 'none') {
			const urlMatch = bgImage.match(/url\(['"]?(.*?)['"]?\)/);
			if (urlMatch && urlMatch[1] && urlMatch[1].toLowerCase().includes('.avif')) {
				avifUrls.add(urlMatch[1]);
			}
		}
	});
	
	// Buscar em srcset
	const imagesWithSrcset = document.querySelectorAll('img[srcset], source[srcset]');
	imagesWithSrcset.forEach(el => {
		const srcset = el.getAttribute('srcset');
		if (srcset) {
			const urls = srcset.split(',').map(s => s.trim().split(' ')[0]);
			urls.forEach(url => {
				if (url.toLowerCase().includes('.avif')) {
					avifUrls.add(url);
				}
			});
		}
	});
	
	// Converter Set para Array e ordenar
	const sortedUrls = Array.from(avifUrls).sort();
	
	// Exibir resultados
	console.log(`📊 Total de imagens AVIF encontradas: ${sortedUrls.length}\n`);
	
	if (sortedUrls.length === 0) {
		console.log('❌ Nenhuma imagem AVIF encontrada no site.');
		return;
	}
	
	console.log('📋 Lista de URLs:\n');
	sortedUrls.forEach((url, index) => {
		console.log(`${index + 1}. ${url}`);
	});
	
	// Criar tabela formatada
	console.log('\n📊 Tabela formatada:');
	console.table(sortedUrls.map((url, index) => ({
		'#': index + 1,
		'URL': url,
		'Nome do arquivo': url.split('/').pop(),
		'Domínio': new URL(url).hostname
	})));
	
	// Copiar para clipboard (opcional)
	const urlList = sortedUrls.join('\n');
	
	console.log('\n💾 Para copiar todas as URLs:');
	console.log('copy(urlList)');
	
	// Disponibilizar variável global
	window.avifUrls = sortedUrls;
	window.urlList = urlList;
	
	console.log('\n✅ URLs disponíveis em: window.avifUrls');
	console.log('✅ Lista em texto disponível em: window.urlList');
	
	// Estatísticas
	const byDomain = {};
	sortedUrls.forEach(url => {
		const domain = new URL(url).hostname;
		byDomain[domain] = (byDomain[domain] || 0) + 1;
	});
	
	console.log('\n📈 Estatísticas por domínio:');
	console.table(byDomain);
	
	// Verificar cache headers
	console.log('\n🔍 Para verificar cache de uma imagem específica:');
	console.log('fetch(window.avifUrls[0]).then(r => console.log(Object.fromEntries(r.headers)))');
	
	return {
		total: sortedUrls.length,
		urls: sortedUrls,
		byDomain: byDomain
	};
})();
