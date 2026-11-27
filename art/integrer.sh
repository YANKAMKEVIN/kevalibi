#!/usr/bin/env bash
# Convertit art/out/*.png en WebP optimisés dans src/assets/art (scènes 1280×720, portraits 400×400).
set -euo pipefail
cd "$(dirname "$0")/.."
mkdir -p src/assets/art
for f in art/out/*.png; do
  id="$(basename "$f" .png)"
  if [[ "$id" == portrait-* ]]; then
    ffmpeg -loglevel error -y -i "$f" -vf "crop='min(iw,ih)':'min(iw,ih)',scale=400:400:flags=lanczos" -c:v libwebp -quality 80 "src/assets/art/$id.webp"
  else
    ffmpeg -loglevel error -y -i "$f" -vf "scale=1280:720:force_original_aspect_ratio=increase:flags=lanczos,crop=1280:720" -c:v libwebp -quality 74 "src/assets/art/$id.webp"
  fi
  echo "✓ $id"
done
