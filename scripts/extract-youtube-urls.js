/**
 * Script para extrair URLs de vídeos e shorts do YouTube
 * 
 * COMO USAR:
 * 1. Abra a página do YouTube (canal, playlist, ou página de shorts)
 * 2. Role a página até carregar todos os vídeos desejados
 * 3. Abra o Console do Chrome (F12 → Console)
 * 4. Cole este script e pressione Enter
 * 5. As URLs serão copiadas automaticamente para o clipboard
 */

(function() {
    console.log('🎬 Extraindo URLs de vídeos e shorts do YouTube...');
    
    // Seletores para diferentes tipos de vídeos
    const selectors = [
        // Vídeos normais
        'a#video-title-link',
        'a#video-title',
        'a.yt-simple-endpoint.style-scope.ytd-video-renderer',
        'a.yt-simple-endpoint.style-scope.ytd-grid-video-renderer',
        'a.yt-simple-endpoint.style-scope.ytd-playlist-video-renderer',
        
        // Shorts
        'a.yt-simple-endpoint.style-scope.ytd-reel-item-renderer',
        'a.ShortsLockupViewModelHostEndpoint',
        'a[href*="/shorts/"]',
        
        // Outros formatos
        'a.ytd-thumbnail',
        'a[href*="/watch?v="]'
    ];
    
    const urls = new Set();
    
    // Extrair URLs usando todos os seletores
    selectors.forEach(selector => {
        try {
            const elements = document.querySelectorAll(selector);
            elements.forEach(el => {
                const href = el.getAttribute('href');
                if (href) {
                    // Converter para URL completa
                    let fullUrl = href;
                    if (href.startsWith('/')) {
                        fullUrl = 'https://www.youtube.com' + href;
                    }
                    
                    // Limpar parâmetros desnecessários
                    try {
                        const url = new URL(fullUrl);
                        if (url.pathname.includes('/watch')) {
                            const videoId = url.searchParams.get('v');
                            if (videoId) {
                                urls.add(`https://www.youtube.com/watch?v=${videoId}`);
                            }
                        } else if (url.pathname.includes('/shorts/')) {
                            const shortId = url.pathname.split('/shorts/')[1].split('?')[0];
                            if (shortId) {
                                urls.add(`https://www.youtube.com/shorts/${shortId}`);
                            }
                        }
                    } catch (e) {
                        // Se falhar ao parsear, adiciona a URL original
                        if (href.includes('watch?v=') || href.includes('/shorts/')) {
                            urls.add(fullUrl);
                        }
                    }
                }
            });
        } catch (e) {
            console.warn(`Erro ao processar seletor ${selector}:`, e);
        }
    });
    
    const urlArray = Array.from(urls).sort();
    
    console.log(`\n✅ ${urlArray.length} URLs encontradas:\n`);
    
    // Separar vídeos normais e shorts
    const videos = urlArray.filter(url => url.includes('/watch?v='));
    const shorts = urlArray.filter(url => url.includes('/shorts/'));
    
    console.log(`📹 Vídeos: ${videos.length}`);
    console.log(`🎞️ Shorts: ${shorts.length}`);
    
    // Criar texto formatado
    const output = [
        '=== VÍDEOS DO YOUTUBE ===',
        '',
        '📹 VÍDEOS NORMAIS:',
        ...videos,
        '',
        '🎞️ SHORTS:',
        ...shorts,
        '',
        `Total: ${urlArray.length} URLs`
    ].join('\n');
    
    // Copiar para clipboard
    navigator.clipboard.writeText(urlArray.join('\n')).then(() => {
        console.log('\n✅ URLs copiadas para o clipboard!');
        console.log('\n📋 Cole em um arquivo de texto para salvar.');
    }).catch(err => {
        console.error('❌ Erro ao copiar para clipboard:', err);
        console.log('\n📋 URLs (copie manualmente):');
        console.log(output);
    });
    
    // Retornar objeto com dados
    return {
        total: urlArray.length,
        videos: videos.length,
        shorts: shorts.length,
        urls: urlArray,
        videosArray: videos,
        shortsArray: shorts,
        text: output
    };
})();
