#!/bin/bash

# Script deploy lên Cloudflare Pages
# Sử dụng: ./deploy.sh

echo "🚀 Building project..."
npm run build

if [ $? -ne 0 ]; then
    echo "❌ Build failed!"
    exit 1
fi

echo "📦 Deploying to Cloudflare Pages..."
wrangler pages deploy dist --project-name=chamcong

if [ $? -eq 0 ]; then
    echo "✅ Deploy successful!"
    echo "🌐 URL: https://chamcong.pages.dev"
else
    echo "❌ Deploy failed!"
    exit 1
fi


