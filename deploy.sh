#!/bin/bash
# 一键部署到 Vercel / Netlify
# 用法: bash deploy.sh

echo "=== 构建生产包 ==="
npm run build

echo ""
echo "=== 部署选项 ==="
echo "1) Vercel (推荐)"
echo "2) Netlify"
echo "3) 本地预览 (http://localhost:5000)"
echo "4) 退出"
echo ""
read -p "选择 [1-4]: " choice

case $choice in
  1)
    echo "部署到 Vercel..."
    npx vercel deploy ./dist --prod
    ;;
  2)
    echo "部署到 Netlify..."
    echo "请访问 https://app.netlify.com 拖拽 dist/ 文件夹上传"
    echo "或者安装 CLI: npm install -g netlify-cli && netlify deploy --prod --dir=dist"
    ;;
  3)
    echo "本地预览..."
    echo "请安装: npm install -g serve"
    echo "然后: serve dist -l 5000"
    echo "访问: http://localhost:5000"
    ;;
  4)
    echo "退出"
    exit 0
    ;;
esac
