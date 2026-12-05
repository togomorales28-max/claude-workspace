#!/usr/bin/env bash
# Generate or edit an image with the claude-image-generation plugin (hex) and save it
# straight into a web project's asset folder, with a format preset, variations,
# optional resize/WebP export, and a manifest.json entry per file.
set -euo pipefail

usage() {
  cat <<'U'
Usage: web-image.sh --project <dir> --name <slug> --prompt <text> [options]

  --project <dir>       web project root (e.g. forge). Assets go to its public/static folder
  --name <slug>         file name without extension (e.g. hero-taller)
  --prompt <text>       what to draw, or the edit instruction
  --preset <p>          hero | banner | og | product | ad-square | ad-portrait | story | thumb | icon
                        (sets aspect ratio, size tier, category folder and final export size)
  --category <dir>      subfolder under images/ (default: from preset, else "generated")
  --provider <p>        gemini | openai | xai | openrouter   (default: $WEB_IMAGE_PROVIDER or gemini)
  --edit <image>        edit mode: input image (repeatable: references/multi-image edit)
  --aspect-ratio <W:H>  override the preset's ratio
  --size <1K|2K|4K>     override the preset's size tier
  --variations <n>      generate n variations: <slug>-v1 ... <slug>-vn (default 1)
  --fit <WxH>           crop-to-fill to exactly WxH after generation (needs ImageMagick)
  --webp                also write a .webp next to the .png (needs ImageMagick)
  --extra "<args>"      extra args for the provider script (e.g. "--quality high")
U
  exit 1
}

PROJECT="" NAME="" PROMPT="" PRESET="" CATEGORY="" PROVIDER="${WEB_IMAGE_PROVIDER:-gemini}"
RATIO="" SIZE="" VARIATIONS=1 FIT="" WEBP=0 EXTRA="" INPUTS=()
while [[ $# -gt 0 ]]; do
  case "$1" in
    --project) PROJECT="$2"; shift 2 ;;
    --name) NAME="$2"; shift 2 ;;
    --prompt) PROMPT="$2"; shift 2 ;;
    --preset) PRESET="$2"; shift 2 ;;
    --category) CATEGORY="$2"; shift 2 ;;
    --provider) PROVIDER="$2"; shift 2 ;;
    --edit) INPUTS+=("$2"); shift 2 ;;
    --aspect-ratio) RATIO="$2"; shift 2 ;;
    --size) SIZE="$2"; shift 2 ;;
    --variations) VARIATIONS="$2"; shift 2 ;;
    --fit) FIT="$2"; shift 2 ;;
    --webp) WEBP=1; shift ;;
    --extra) EXTRA="$2"; shift 2 ;;
    -h|--help) usage ;;
    *) echo "Unknown option: $1" >&2; usage ;;
  esac
done
[[ -n "$PROJECT" && -n "$NAME" && -n "$PROMPT" ]] || usage
[[ "$NAME" =~ ^[a-z0-9][a-z0-9._-]*$ ]] || { echo "Error: --name must be a lowercase slug" >&2; exit 1; }
[[ "$VARIATIONS" =~ ^[1-9][0-9]*$ ]] || { echo "Error: --variations must be >= 1" >&2; exit 1; }

# preset -> ratio, size tier, category, final export size
P_RATIO="1:1" P_SIZE="1K" P_CAT="generated" P_FIT=""
case "$PRESET" in
  "") ;;
  hero)        P_RATIO="16:9"; P_SIZE="2K"; P_CAT="hero" ;;
  banner)      P_RATIO="21:9"; P_SIZE="2K"; P_CAT="banners" ;;
  og)          P_RATIO="16:9"; P_SIZE="1K"; P_CAT="og";       P_FIT="1200x630" ;;
  product)     P_RATIO="4:5";  P_SIZE="2K"; P_CAT="products" ;;
  ad-square)   P_RATIO="1:1";  P_SIZE="2K"; P_CAT="ads";      P_FIT="1080x1080" ;;
  ad-portrait) P_RATIO="4:5";  P_SIZE="2K"; P_CAT="ads";      P_FIT="1080x1350" ;;
  story)       P_RATIO="9:16"; P_SIZE="2K"; P_CAT="ads";      P_FIT="1080x1920" ;;
  thumb)       P_RATIO="4:3";  P_SIZE="1K"; P_CAT="thumbs";   P_FIT="800x600" ;;
  icon)        P_RATIO="1:1";  P_SIZE="1K"; P_CAT="icons";    P_FIT="512x512" ;;
  *) echo "Error: unknown preset '$PRESET'" >&2; exit 1 ;;
esac
USER_SHAPE=0; [[ -n "$PRESET$RATIO$SIZE" ]] && USER_SHAPE=1
RATIO="${RATIO:-$P_RATIO}"; SIZE="${SIZE:-$P_SIZE}"; CATEGORY="${CATEGORY:-$P_CAT}"; FIT="${FIT:-$P_FIT}"

# locate the installed plugin (newest version in the plugin cache)
PLUGIN_ROOT="${IMAGE_GEN_PLUGIN_ROOT:-${CLAUDE_PLUGIN_ROOT:-}}"
if [[ -z "$PLUGIN_ROOT" || ! -f "$PLUGIN_ROOT/scripts/run-all.sh" ]]; then
  PLUGIN_ROOT=$(ls -d "$HOME"/.claude/plugins/cache/*/claude-image-generation/*/ 2>/dev/null | sort -V | tail -1)
fi
[[ -f "${PLUGIN_ROOT%/}/scripts/run-all.sh" ]] || {
  echo "Error: claude-image-generation plugin not found. Install it: /plugin install claude-image-generation@hex-plugins" >&2; exit 1; }
PLUGIN_ROOT="${PLUGIN_ROOT%/}"

# pick the project's static asset folder
[[ -d "$PROJECT" ]] || { echo "Error: project dir '$PROJECT' not found" >&2; exit 1; }
PROJECT=$(cd "$PROJECT" && pwd)
ASSETS=""
for d in public static src/assets assets; do [[ -d "$PROJECT/$d" ]] && { ASSETS="$PROJECT/$d"; break; }; done
ASSETS="${ASSETS:-$PROJECT/public}"
OUT_DIR="$ASSETS/images/$CATEGORY"
mkdir -p "$OUT_DIR"

MODE=generate; [[ ${#INPUTS[@]} -gt 0 ]] && MODE=edit
# an edit with no preset/ratio/size keeps the input image's own shape
SHAPE_ARGS=(--aspect-ratio "$RATIO" --size "$SIZE")
if [[ "$MODE" == edit && "$USER_SHAPE" -eq 0 ]]; then
  # nearest ratio every provider draws, from the first input image's dimensions
  RATIO=$(identify -format '%w %h' "${INPUTS[0]}[0]" 2>/dev/null | awk '{
    r = $1 / $2; best = "1:1"; bd = 99
    n = split("1:1 16:9 9:16 4:3 3:4 3:2 2:3 4:5 5:4 21:9", R, " ")
    for (i = 1; i <= n; i++) { split(R[i], q, ":"); d = (r > q[1]/q[2]) ? r - q[1]/q[2] : q[1]/q[2] - r
      if (d < bd) { bd = d; best = R[i] } }
    print best }')
  RATIO="${RATIO:-1:1}"; SIZE="2K"; SHAPE_ARGS=(--aspect-ratio "$RATIO" --size "$SIZE")
fi
IN_ARGS=(); for i in "${INPUTS[@]}"; do IN_ARGS+=(--input-image "$(cd "$(dirname "$i")" && pwd)/$(basename "$i")"); done

export IMAGE_DISPLAY="${IMAGE_DISPLAY:-none}"
MANIFEST="$OUT_DIR/manifest.json"
[[ -f "$MANIFEST" ]] || echo '[]' > "$MANIFEST"
WORK=$(mktemp -d); trap 'rm -rf "$WORK"' EXIT
STATUS=0

for ((v = 1; v <= VARIATIONS; v++)); do
  SLUG="$NAME"; [[ "$VARIATIONS" -gt 1 ]] && SLUG="$NAME-v$v"
  FINAL="$OUT_DIR/$SLUG.png"
  if [[ -e "$FINAL" ]]; then echo "Error: $FINAL already exists; choose another --name" >&2; STATUS=1; continue; fi
  bash "$PLUGIN_ROOT/scripts/run-all.sh" --mode "$MODE" --prompt "$PROMPT" --output-base "$WORK/$SLUG" \
    --providers "$PROVIDER" "${SHAPE_ARGS[@]}" \
    ${EXTRA:+--$PROVIDER-extra "$EXTRA"} "${IN_ARGS[@]}" || true
  RAW="$WORK/$SLUG-$PROVIDER.png"
  if [[ ! -s "$RAW" ]]; then echo "FAILED: $SLUG (provider $PROVIDER produced no image)" >&2; STATUS=1; continue; fi
  if [[ -n "$FIT" ]] && command -v convert >/dev/null; then
    convert "$RAW" -resize "${FIT}^" -gravity center -extent "$FIT" "$FINAL"
  else
    cp "$RAW" "$FINAL"
  fi
  chmod 644 "$FINAL"
  FILES=("$FINAL")
  if [[ "$WEBP" -eq 1 ]] && command -v convert >/dev/null; then
    convert "$FINAL" -quality 85 "${FINAL%.png}.webp"; chmod 644 "${FINAL%.png}.webp"; FILES+=("${FINAL%.png}.webp")
  fi
  DIMS=$(identify -format '%wx%h' "$FINAL" 2>/dev/null || echo "?")
  REL="${FINAL#$ASSETS}"
  jq --arg file "$REL" --arg prompt "$PROMPT" --arg provider "$PROVIDER" --arg mode "$MODE" \
     --arg ratio "$RATIO" --arg size "$SIZE" --arg dims "$DIMS" --arg preset "$PRESET" \
     --arg date "$(date -u +%Y-%m-%dT%H:%M:%SZ)" \
     '. + [{file:$file, url:$file, prompt:$prompt, provider:$provider, mode:$mode, preset:$preset,
            aspectRatio:$ratio, sizeTier:$size, dimensions:$dims, createdAt:$date}]' \
     "$MANIFEST" > "$WORK/m.json" && mv "$WORK/m.json" "$MANIFEST"
  for f in "${FILES[@]}"; do echo "SAVED: $f  (web path: ${f#$ASSETS})"; done
done
exit $STATUS
