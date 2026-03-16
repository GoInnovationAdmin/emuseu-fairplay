#!/bin/bash

# Script de Deploy - eMuseu do Esporte
# Este script automatiza o deploy do frontend para o R2

set -e

echo "🚀 Iniciando deploy do eMuseu do Esporte..."

# Build do frontend
echo "📦 Building frontend..."
npm run build

# Bucket R2
BUCKET="play-emuseudoesporte"

# Upload do index.html
echo "📤 Uploading index.html..."
wrangler r2 object put $BUCKET/index.html \
  --file=dist/index.html \
  --content-type="text/html" \
  --remote

# Upload service-worker.js se existir
if [ -f "dist/service-worker.js" ]; then
  echo "📤 Uploading service-worker.js..."
  wrangler r2 object put $BUCKET/service-worker.js \
    --file=dist/service-worker.js \
    --content-type="application/javascript" \
    --remote
fi

# Upload dos assets JS
echo "📤 Uploading JavaScript assets..."
for file in dist/assets/*.js; do
  filename=$(basename "$file")
  echo "  - Uploading $filename..."
  wrangler r2 object put $BUCKET/assets/$filename \
    --file="$file" \
    --content-type="application/javascript" \
    --remote
done

# Upload dos assets CSS
echo "📤 Uploading CSS assets..."
for file in dist/assets/*.css; do
  filename=$(basename "$file")
  echo "  - Uploading $filename..."
  wrangler r2 object put $BUCKET/assets/$filename \
    --file="$file" \
    --content-type="text/css" \
    --remote
done

# Upload de outros assets (imagens, fontes, etc) se existirem
if [ -d "dist/assets" ]; then
  shopt -s nullglob
  for file in dist/assets/*.png dist/assets/*.jpg dist/assets/*.jpeg dist/assets/*.gif dist/assets/*.svg dist/assets/*.woff dist/assets/*.woff2 dist/assets/*.ttf dist/assets/*.eot; do
    if [ -f "$file" ]; then
      filename=$(basename "$file")
      extension="${filename##*.}"
      
      # Determinar content-type baseado na extensão
      case $extension in
        png) content_type="image/png" ;;
        jpg|jpeg) content_type="image/jpeg" ;;
        gif) content_type="image/gif" ;;
        svg) content_type="image/svg+xml" ;;
        woff) content_type="font/woff" ;;
        woff2) content_type="font/woff2" ;;
        ttf) content_type="font/ttf" ;;
        eot) content_type="application/vnd.ms-fontobject" ;;
        *) content_type="application/octet-stream" ;;
      esac
      
      echo "  - Uploading $filename..."
      wrangler r2 object put $BUCKET/assets/$filename \
        --file="$file" \
        --content-type="$content_type" \
        --remote
    fi
  done
fi

echo ""
echo "✅ Deploy concluído com sucesso!"
echo ""
echo "🌐 URLs:"
echo "  Frontend: https://play.emuseudoesporte.com.br/index.html"
echo "  API:      https://api.play.emuseudoesporte.com.br"
echo ""
