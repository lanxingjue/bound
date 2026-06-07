#!/bin/bash
# 下载背景音乐 — 如果你有自己的网络环境
# 用法: bash download-bgm.sh

# 需要先安装 yt-dlp 和 ffmpeg
# brew install ffmpeg
# pip3 install yt-dlp

URL="https://youtu.be/hKRUPYrAQoE"
OUTPUT="./bgm.mp3"

echo "下载中: $URL"
echo "保存到: $OUTPUT"

yt-dlp -f bestaudio --extract-audio --audio-format mp3 \
  --output "$OUTPUT" \
  --no-playlist \
  "$URL" && echo "✅ 下载完成！" || echo "❌ 下载失败"
