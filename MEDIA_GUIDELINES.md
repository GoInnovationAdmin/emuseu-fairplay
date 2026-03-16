# Guia de Formatos de Mídia - AbottsPlay

## 📐 Resoluções Recomendadas

### Conteúdo (Filmes/Séries/Documentários)

#### Thumbnail (Capa)
- **Resolução**: 300x450px
- **Proporção**: 2:3 (Retrato)
- **Formato**: JPG ou PNG
- **Tamanho**: Máximo 500KB
- **Uso**: Cards de conteúdo, listagens, carrosséis

**Dicas**:
- Use imagens de alta qualidade
- Evite texto muito pequeno
- Mantenha o foco no personagem/elemento principal
- Cores vibrantes funcionam melhor

#### Banner (Imagem de Fundo)
- **Resolução**: 1920x1080px (Full HD)
- **Proporção**: 16:9 (Paisagem)
- **Formato**: JPG
- **Tamanho**: Máximo 1MB
- **Uso**: Página de detalhes do conteúdo

**Dicas**:
- Use imagens cinematográficas
- Evite elementos importantes nas bordas
- Considere que haverá texto sobreposto
- Gradiente escuro na parte inferior ajuda na legibilidade

### Categorias

#### Imagem da Categoria
- **Resolução**: 800x450px
- **Proporção**: 16:9 (Paisagem)
- **Formato**: JPG ou PNG
- **Tamanho**: Máximo 300KB
- **Uso**: Cards de categoria, páginas de navegação

**Dicas**:
- Use imagens representativas do gênero
- Pode incluir montagem de vários conteúdos
- Mantenha consistência visual entre categorias

### Banners do Carousel Principal

#### Banner Hero
- **Resolução**: 1920x600px ou 1920x1080px
- **Proporção**: 16:9 ou 21:9 (Paisagem larga)
- **Formato**: JPG
- **Tamanho**: Máximo 1.5MB
- **Uso**: Carousel principal da home

**Dicas**:
- Use as melhores imagens promocionais
- Deixe espaço para título e subtítulo (lado esquerdo)
- Teste em diferentes resoluções
- Considere versões mobile (responsivo)

## 🎨 Especificações Técnicas

### Formatos Aceitos
- **Imagens**: JPG, PNG, WebP
- **Vídeos**: MP4, WebM (para trailers)

### Otimização
- **Compressão**: Use ferramentas como TinyPNG ou ImageOptim
- **Qualidade**: JPG 85-90% é ideal
- **Progressive**: Use JPG progressivo para melhor carregamento
- **WebP**: Considere usar WebP para melhor compressão

### Nomenclatura de Arquivos
```
Recomendado:
- filme-titulo-thumbnail.jpg
- filme-titulo-banner.jpg
- categoria-acao.jpg
- banner-destaque-1.jpg

Evite:
- IMG_1234.jpg
- foto.png
- banner.jpg (muito genérico)
```

## 📱 Responsividade

### Breakpoints
- **Mobile**: 375px - 767px
- **Tablet**: 768px - 1023px
- **Desktop**: 1024px+
- **Large Desktop**: 1920px+

### Considerações
- Thumbnails se adaptam automaticamente
- Banners podem ser cortados em mobile
- Teste em diferentes dispositivos
- Elementos importantes no centro da imagem

## 🚀 Upload via Interface

### Passo a Passo
1. Acesse o Admin
2. Vá na seção desejada (Conteúdo, Categorias, Banners)
3. Clique em "Novo" ou "Editar"
4. Na área de upload:
   - Clique para selecionar arquivo
   - Ou arraste e solte a imagem
   - Ou cole a URL diretamente
5. Aguarde o upload
6. Preencha os demais campos
7. Salve

## 📤 Upload via Linha de Comando

### Estrutura de Pastas Recomendada
```
/images/
  /thumbnails/
    - filme-1.jpg
    - filme-2.jpg
  /banners/
    - filme-1-banner.jpg
    - filme-2-banner.jpg
  /categories/
    - acao.jpg
    - drama.jpg
  /hero/
    - destaque-1.jpg
    - destaque-2.jpg
```

### Comandos
```bash
# Upload de thumbnail
wrangler r2 object put abotts/images/thumbnails/filme-1.jpg \
  --file=caminho/local/filme-1.jpg \
  --content-type="image/jpeg" \
  --remote

# Upload de banner
wrangler r2 object put abotts/images/banners/filme-1-banner.jpg \
  --file=caminho/local/banner.jpg \
  --content-type="image/jpeg" \
  --remote

# Upload em lote (bash)
for file in thumbnails/*.jpg; do
  filename=$(basename "$file")
  wrangler r2 object put abotts/images/thumbnails/$filename \
    --file="$file" \
    --content-type="image/jpeg" \
    --remote
done
```

### URLs Resultantes
```
https://abotts.goinnovation.ai/images/thumbnails/filme-1.jpg
https://abotts.goinnovation.ai/images/banners/filme-1-banner.jpg
https://abotts.goinnovation.ai/images/categories/acao.jpg
https://abotts.goinnovation.ai/images/hero/destaque-1.jpg
```

## 🎯 Checklist de Qualidade

### Antes de Fazer Upload
- [ ] Imagem está na resolução recomendada
- [ ] Arquivo está otimizado (tamanho adequado)
- [ ] Formato correto (JPG/PNG)
- [ ] Nome do arquivo é descritivo
- [ ] Imagem está nítida e bem iluminada
- [ ] Cores estão balanceadas
- [ ] Não há marcas d'água indesejadas

### Após Upload
- [ ] Imagem carrega corretamente
- [ ] Preview está correto
- [ ] URL está acessível
- [ ] Imagem aparece no frontend
- [ ] Responsividade está OK

## 🛠️ Ferramentas Recomendadas

### Edição de Imagem
- **Photoshop** - Profissional
- **GIMP** - Gratuito
- **Canva** - Online, fácil de usar
- **Figma** - Design e prototipagem

### Otimização
- **TinyPNG** - Compressão online
- **ImageOptim** - Mac
- **Squoosh** - Google, online
- **Sharp** - Node.js (automação)

### Redimensionamento em Lote
```bash
# ImageMagick
mogrify -resize 300x450! -quality 90 *.jpg

# FFmpeg (para vídeos)
ffmpeg -i input.mp4 -vf scale=1920:1080 -c:v libx264 output.mp4
```

## 📊 Exemplos de Boas Práticas

### ✅ Bom
- Imagem nítida e de alta qualidade
- Cores vibrantes e bem balanceadas
- Composição interessante
- Tamanho otimizado
- Nome descritivo

### ❌ Evitar
- Imagens pixeladas ou borradas
- Muito texto pequeno
- Marcas d'água grandes
- Arquivos muito pesados
- Nomes genéricos (img1.jpg)

## 🔄 Atualização de Imagens

### Como Substituir
1. Faça upload da nova imagem
2. Copie a nova URL
3. Edite o conteúdo no admin
4. Cole a nova URL
5. Salve

### Ou via R2
```bash
# Sobrescrever arquivo existente
wrangler r2 object put abotts/images/thumbnails/filme-1.jpg \
  --file=nova-imagem.jpg \
  --content-type="image/jpeg" \
  --remote
```

## 💡 Dicas Avançadas

### CDN e Cache
- Cloudflare CDN está ativo automaticamente
- Cache de 1 ano para imagens
- Use query strings para forçar atualização: `?v=2`

### Performance
- Use WebP quando possível (menor tamanho)
- Lazy loading está implementado
- Imagens são servidas via CDN global

### SEO
- Use nomes descritivos nos arquivos
- Considere alt text (implementar no futuro)
- Otimize para Core Web Vitals
