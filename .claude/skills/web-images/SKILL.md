---
name: web-images
description: Generate, edit and vary AI images (photoreal photos, ad creatives, hero banners, OG cards, product shots, icons) and save them straight into a web project's public/static asset folder with the right format and size, plus a manifest.json. Use when the user asks for an image, photo, banner, ad, creative, mockup, variation or edit for a website or app in this workspace (e.g. "hazme un hero para forge", "genera 3 variaciones del anuncio", "edita esta foto"). Built on the claude-image-generation plugin (hex).
---

# Web images

Wrapper: `.claude/skills/web-images/scripts/web-image.sh` (run from the repo root).
It calls the installed `claude-image-generation` plugin (`run-all.sh`, one provider),
then saves to `<project>/<public|static|src/assets|assets>/images/<category>/<name>.png`,
optionally crops to an exact size and exports WebP, and appends to `manifest.json`
in that folder (prompt, provider, ratio, dimensions, date).

## Commands

```bash
S=.claude/skills/web-images/scripts/web-image.sh

# Text to image, web hero (16:9, 2K) → forge/public/images/hero/hero-taller.png (+ .webp)
$S --project forge --name hero-taller --preset hero --webp \
   --prompt "Professional photograph of a metal workshop, welder at work, sparks, 35mm, natural light, shallow depth of field"

# Ad creative, 3 variations (1080x1350) → forge/public/images/ads/promo-v1..v3.png
$S --project forge --name promo --preset ad-portrait --variations 3 \
   --prompt "Advertising photo of a custom steel gate, clean background, space at top for headline"

# Edit an existing image (add more --edit flags for reference images)
$S --project forge --name hero-taller-noche --category hero \
   --edit forge/public/images/hero/hero-taller.png --prompt "Make it a night scene with warm lamps"
```

Presets: `hero` 16:9·2K, `banner` 21:9·2K, `og` →1200x630, `product` 4:5·2K,
`ad-square` →1080x1080, `ad-portrait` →1080x1350, `story` →1080x1920,
`thumb` →800x600, `icon` →512x512. Override with `--aspect-ratio`, `--size 1K|2K|4K`, `--fit WxH`.

Providers: `--provider gemini|openai|xai|openrouter` (default `$WEB_IMAGE_PROVIDER` or `gemini`).
Extra provider flags: `--extra "--quality high"` (openai), `--extra "--model gemini-3.1-flash-image"`.

## Guidance

- Photorealism: describe camera, lens, light, materials; ask for "photograph", not "render".
- Ads: leave negative space for copy; for text inside the image prefer `--provider openai`.
- Never overwrite: pick a new `--name` (the script refuses existing files).
- After saving, reference the image by its web path (e.g. `/images/hero/hero-taller.webp`) in the project code if the user asked for it.
- If it fails with "API_KEY environment variable is not set", the provider key is missing: see the README section "Configurar API keys".
