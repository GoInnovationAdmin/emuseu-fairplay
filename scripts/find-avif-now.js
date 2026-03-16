// BUSCA IMEDIATA - Cole no console agora
// Busca todas as extensões de imagem, não só AVIF

(function() {
	console.log('🔍 Buscando TODAS as imagens no site...\n');
	
	const allUrls = new Set();
	const avifUrls = new Set();
	
	// Buscar em <img>
	document.querySelectorAll('img').forEach(img => {
		const src = img.src || img.getAttribute('src');
		if (src) {
			allUrls.add(src);
			if (src.toLowerCase().includes('.avif')) {
				avifUrls.add(src);
			}
		}
	});
	
	// Buscar em backgrounds
	document.querySelectorAll('*').forEach(el => {
		const bg = window.getComputedStyle(el).backgroundImage;
		if (bg && bg !== 'none') {
			const match = bg.match(/url\(['"]?(.*?)['"]?\)/);
			if (match && match[1]) {
				allUrls.add(match[1]);
				if (match[1].toLowerCase().includes('.avif')) {
					avifUrls.add(match[1]);
				}
			}
		}
	});
	
	// Buscar em srcset
	document.querySelectorAll('img[srcset], source[srcset]').forEach(el => {
		const srcset = el.getAttribute('srcset');
		if (srcset) {
			srcset.split(',').forEach(item => {
				const url = item.trim().split(' ')[0];
				if (url) {
					allUrls.add(url);
					if (url.toLowerCase().includes('.avif')) {
						avifUrls.add(url);
					}
				}
			});
		}
	});
	
	// Agrupar por extensão
	const byExtension = {};
	allUrls.forEach(url => {
		const match = url.match(/\.([a-z0-9]+)(?:\?|$)/i);
		if (match) {
			const ext = match[1].toLowerCase();
			byExtension[ext] = (byExtension[ext] || 0) + 1;
		}
	});
	
	console.log(`📊 Total de imagens: ${allUrls.size}`);
	console.log(`📊 Imagens AVIF: ${avifUrls.size}\n`);
	
	console.log('📈 Por extensão:');
	console.table(byExtension);
	
	if (avifUrls.size > 0) {
		console.log('\n📋 URLs AVIF:\n');
		const sortedAvif = Array.from(avifUrls).sort();
		sortedAvif.forEach((url, i) => {
			console.log(`${i + 1}. ${url}`);
		});
		
		console.table(sortedAvif.map((url, i) => ({
			'#': i + 1,
			'URL': url,
			'Arquivo': url.split('/').pop().split('?')[0]
		})));
		
		window.avifUrls = sortedAvif;
		console.log('\n✅ URLs AVIF em: window.avifUrls');
		console.log('💾 Copiar: copy(window.avifUrls.join("\\n"))');
	} else {
		console.log('\n❌ Nenhuma imagem AVIF encontrada.');
		console.log('\n📋 Todas as URLs de imagens:\n');
		const sortedAll = Array.from(allUrls).sort();
		sortedAll.forEach((url, i) => {
			console.log(`${i + 1}. ${url}`);
		});
		window.allImageUrls = sortedAll;
		console.log('\n✅ Todas as URLs em: window.allImageUrls');
	}
	
	return {
		total: allUrls.size,
		avif: avifUrls.size,
		byExtension: byExtension,
		avifUrls: Array.from(avifUrls),
		allUrls: Array.from(allUrls)
	};
})();
