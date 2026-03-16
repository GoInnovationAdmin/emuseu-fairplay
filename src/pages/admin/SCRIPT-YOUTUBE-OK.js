// Para AMBOS (vídeos + shorts) - URLs LIMPAS
console.clear();
const videos = [...new Set([...document.querySelectorAll('a')].map(a => a.href).filter(url => url && url.includes('/watch?v=')).map(url => url.split('&')[0]))];
const shorts = [...new Set([...document.querySelectorAll('a[href*="/shorts/"]')].map(a => 'https://www.youtube.com/watch?v=' + a.getAttribute('href').split('/shorts/')[1].split('?')[0]))];

const allUrls = [...videos, ...shorts];

console.log(allUrls.join('\n'));
console.log(`\n📊 Total: ${videos.length} vídeos + ${shorts.length} shorts = ${allUrls.length}`);

// Copiar para clipboard
copy(allUrls.join('\n'));
console.log('\n✅ URLs copiadas para o clipboard!');