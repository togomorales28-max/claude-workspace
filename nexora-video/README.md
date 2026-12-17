# NEXORA: «El futuro comienza hoy»

A 20-second vertical motion-graphics spot made with [Remotion](https://github.com/remotion-dev/remotion) 4.0.550. The project was scaffolded and written following the official Remotion agent skills (`remotion-create`, `remotion-markup`, `remotion-render`).

- 1080 × 1920, 60 fps, 1200 frames, H.264 + AAC
- Original ambient score, synthesised by `scripts/generate-music.py` (no samples, no third-party audio)
- Typeface: Sora (SIL Open Font License), bundled in `public/fonts`

## Sequence

| Time | Picture | Score |
| --- | --- | --- |
| 0–5 s | 2,600 particles of light fly in with motion-blur trails and spiral into a digital sphere. A scan band sweeps from pole to pole. | Dm(add9) pad blooms, bells, riser |
| 5–10 s | A shockwave ring releases the sphere. It peels open, latitude by latitude, into a three-shell 3D network whose shells counter-rotate. Edges draw on and amber data packets travel along them. | Sub hit, Bbmaj7, ping-pong arpeggio |
| 10–15 s | Rack focus: the network falls out of focus while «El futuro comienza hoy» rises word by word through masks. A light sweep passes over «hoy.». | Gm9 shimmer |
| 15–20 s | The whole network implodes into a single point. A flash and an anamorphic streak follow, and NEXORA is born from that line of light. Dust expands behind it, then a fade to black. | Riser, breath-in, impact at 16 s, D(sus2) |

## Techniques

- **Custom 3D camera** in `src/engine/camera.ts`: orbit, dolly, roll and impact-driven handheld shake. It also handles physically based depth of field: each particle's circle of confusion switches it from a glow sprite to a lens-bokeh disc.
- **Real motion blur**: each particle is drawn as a streak from its position one shutter interval earlier, seen through the camera of that earlier moment.
- **Additive light and bloom**: two downsampled blur passes are added back over the frame.
- **Grade**: vignette, per-frame film grain and a breathing volumetric backdrop.
- Everything is a pure function of the frame number, so every render is deterministic.

## Commands

```console
npm i
npm run dev                                   # Remotion Studio
python3 scripts/generate-music.py public/music.wav   # rebuild the score (needs numpy)
npx remotion render Nexora out/nexora.mp4 --crf=16 --audio-bitrate=320k
```

If Remotion cannot download its headless browser, for example on a network that restricts outgoing traffic, add `--browser-executable=/path/to/chrome-headless-shell`.
