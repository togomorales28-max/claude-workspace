#!/usr/bin/env python3
"""
Generates the Spanish (Latin American) voice-over for the chess video, with
emotion presets and spoken pauses, optionally cloned to a reference voice.

Free, open-source pieces (model weights downloaded from GitHub releases):
  * Kokoro TTS (Apache-2.0)  github.com/thewh1teagle/kokoro-onnx
  * FreeVC one-shot voice conversion (MIT), as released in github.com/coqui-ai/TTS

Usage
  # plain Kokoro voice (needs: pip install kokoro-onnx soundfile librosa)
  python3 scripts/generate_voice.py --voice em_alex
  # cloned to your own voice (also needs: pip install torch coqui-tts[codec])
  python3 scripts/generate_voice.py --clone .tts-models/referencia-usuario.wav
  python3 scripts/generate_voice.py --project despedida --clone .tts-models/referencia-usuario.wav

Script markup (src/ajedrez/data/narration.json):
  "/" short pause, "//" long pause, "|" caption-only break, *word* keyword.
  "emocion": pregunta | cercano | explicacion | entusiasmo | suspenso | tension

Outputs public/ajedrez/audio/voz/<id>.wav and src/ajedrez/data/voice-timing.json
(spoken segments, used to sync captions). Then run `npm run ajedrez:voz`.
"""
import argparse
import json
import re
import tempfile
import urllib.request
from pathlib import Path

import librosa
import numpy as np
import soundfile as sf
from kokoro_onnx import Kokoro

ROOT = Path(__file__).resolve().parent.parent
MODELS = ROOT / ".tts-models"
KOKORO = "https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/"
FREEVC = "https://github.com/coqui-ai/TTS/releases/download/v0.13.0_models/"
SR = 24000

# How chess notation should be read aloud.
SAY = {
    r"\be4\b": "e cuatro",
    r"\be5\b": "e cinco",
    r"\bf3\b": "efe tres",
    r"\bc6\b": "ce seis",
    r"\bc4\b": "ce cuatro",
    r"\ben L\b": "en ele",
}

# Delivery presets: tempo multiplier, pitch shift (semitones), gain (dB).
EMOTION = {
    "explicacion": dict(speed=1.00, pitch=0.0, gain=0.0),
    "cercano": dict(speed=1.02, pitch=0.5, gain=0.0),
    "pregunta": dict(speed=1.00, pitch=1.0, gain=0.5),
    "entusiasmo": dict(speed=1.08, pitch=1.5, gain=1.5),
    "suspenso": dict(speed=0.92, pitch=-0.5, gain=-0.5),
    "tension": dict(speed=1.0, pitch=-0.5, gain=0.5),
    # Farewell video: slower, warmer deliveries with longer pauses.
    "nostalgia": dict(speed=0.88, pitch=-0.5, gain=0.0, pause=1.6),
    "calido": dict(speed=0.92, pitch=0.0, gain=0.0, pause=1.4),
    "emotivo": dict(speed=0.86, pitch=-0.3, gain=0.5, pause=1.7),
    "esperanza": dict(speed=0.93, pitch=0.7, gain=0.5, pause=1.3),
}
PAUSE = {"/": 0.2, "//": 0.38}
MIN_PAUSE = {"/": 0.08, "//": 0.16}


def download(url, path):
    if not path.exists():
        print(f"descargando {path.name} desde GitHub…")
        path.parent.mkdir(parents=True, exist_ok=True)
        urllib.request.urlretrieve(url, path)
    return path


def load_kokoro():
    onnx = download(KOKORO + "kokoro-v1.0.onnx", MODELS / "kokoro-v1.0.onnx")
    voices = download(KOKORO + "voices-v1.0.bin", MODELS / "voices-v1.0.bin")
    return Kokoro(str(onnx), str(voices))


def load_freevc():
    import zipfile

    from TTS.vc.configs.freevc_config import FreeVCConfig
    from TTS.vc.models.freevc import FreeVC

    d = MODELS / "freevc"
    name = "voice_conversion_models--multilingual--vctk--freevc24"
    if not (d / name / "model.pth").exists():
        z = download(FREEVC + f"{name}.zip", d / "freevc24.zip")
        zipfile.ZipFile(z).extractall(d)
    # FreeVC loads WavLM from its own cache: point it at our GitHub download.
    local = download(FREEVC + "WavLM-Large.pt", d / "WavLM-Large.pt")
    from trainer.io import get_user_data_dir

    cache = Path(get_user_data_dir("tts")) / "wavlm" / "WavLM-Large.pt"
    cache.parent.mkdir(parents=True, exist_ok=True)
    if not cache.exists() and not cache.is_symlink():
        cache.symlink_to(local)
    cfg = FreeVCConfig()
    cfg.load_json(str(d / name / "config.json"))
    model = FreeVC.init_from_config(cfg)
    model.load_checkpoint(cfg, str(d / name / "model.pth"), eval=True)
    return model


def parse_segments(text):
    """Split the line at pause markers -> [(spoken text, pause after)]."""
    out, cur = [], []
    for tok in text.split():
        if tok in PAUSE:
            out.append([" ".join(cur), tok])
            cur = []
        elif tok != "|":
            cur.append(tok)
    out.append([" ".join(cur), None])
    for seg in out:
        t = seg[0].replace("*", "")
        for pattern, said in SAY.items():
            t = re.sub(pattern, said, t)
        seg[0] = t
    return out


def latam_phonemes(kokoro, text):
    # espeak-ng "es-419": seseo (s instead of θ) and yeísmo (ll -> y).
    ph = kokoro.tokenizer.phonemize(text, "es-419")
    return ph.replace("jj", "ʝ" if "ʝ" in kokoro.tokenizer.vocab else "j")


def trim(audio, threshold=0.012, pad=0.03):
    idx = np.where(np.abs(audio) > threshold)[0]
    if len(idx) == 0:
        return audio
    return audio[max(0, idx[0] - int(pad * SR)) : min(len(audio), idx[-1] + int(pad * 2 * SR))]


def segment_style(text, preset):
    """Per-phrase tweaks: exclamations get energy, '…' gets suspense."""
    style = dict(preset)
    if text.endswith("!"):
        style["speed"] *= 1.06
        style["pitch"] = max(style["pitch"], 0) + 1.5
        style["gain"] += 2.0
    elif text.endswith("…"):
        style["speed"] *= 0.92
    return style


def synth_line(kokoro, voice, segments, preset, tempo, base_shift=0.0):
    clips = []
    for text, _ in segments:
        st = segment_style(text, preset)
        a, sr = kokoro.create(
            latam_phonemes(kokoro, text), voice=voice, speed=st["speed"] * tempo, is_phonemes=True
        )
        a = trim(a.astype(np.float32))
        shift = st["pitch"] + base_shift
        if abs(shift) > 0.05:
            a = librosa.effects.pitch_shift(a, sr=SR, n_steps=shift)
        clips.append((a, st["gain"]))
    return clips


def assemble(clips, segments, pause_scale, pause_base=1.0):
    audio, bounds = [], []
    t = 0
    for (a, gain), (_, pause) in zip(clips, segments):
        bounds.append((t, t + len(a), gain))
        audio.append(a)
        t += len(a)
        if pause:
            p = int(max(MIN_PAUSE[pause], PAUSE[pause] * pause_base * pause_scale) * SR)
            audio.append(np.zeros(p, np.float32))
            t += p
    return np.concatenate(audio), bounds


def median_f0(audio, sr):
    f, voiced, _ = librosa.pyin(librosa.resample(audio, orig_sr=sr, target_sr=16000), fmin=60, fmax=400, sr=16000)
    return float(np.nanmedian(f[voiced]))


def ltas(audio):
    spec = np.abs(librosa.stft(audio, n_fft=2048)) ** 2
    return np.sqrt(spec.mean(axis=1) + 1e-12)


def eq_to_reference(audio, ref_ltas, strength):
    """Long-term spectral match: tilt the converted voice towards the
    reference recording's average spectrum (timbre / mic colour)."""
    from scipy.signal import fftconvolve, firwin2

    gain = ref_ltas / ltas(audio)
    gain = np.convolve(gain, np.ones(25) / 25, mode="same")
    gain = np.clip(gain / np.median(gain[50:600]), 0.25, 4.0) ** strength
    fir = firwin2(1025, np.linspace(0, 1, len(gain)), gain)
    return fftconvolve(audio, fir, mode="same").astype(np.float32)


def finish(audio, bounds, target_rms_db=-19.0):
    for a, b, gain in bounds:
        audio[a:b] *= 10 ** (gain / 20)
    voiced = np.concatenate([audio[a:b] for a, b, _ in bounds])
    rms = np.sqrt(np.mean(voiced**2)) or 1.0
    audio = audio * (10 ** (target_rms_db / 20) / rms)
    peak = np.max(np.abs(audio))
    if peak > 0.95:
        audio *= 0.95 / peak
    fade = int(0.01 * SR)
    audio[:fade] *= np.linspace(0, 1, fade)
    audio[-fade:] *= np.linspace(1, 0, fade)
    return audio


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--voice", default="em_alex", help="ef_dora | em_alex | em_santa")
    ap.add_argument("--clone", help="reference recording of the target voice (wav/m4a/mp3)")
    ap.add_argument("--match-pitch", action="store_true", help="shift the base voice to the reference's median pitch")
    ap.add_argument("--eq-match", type=float, default=0.0, help="0..1 spectral match strength to the reference")
    ap.add_argument("--max-tempo", type=float, default=1.3)
    ap.add_argument("--project", default="ajedrez", help="ajedrez | despedida")
    ap.add_argument("--total-frames", type=int, help="composition length (frames)")
    args = ap.parse_args()
    OUT = ROOT / "public" / args.project / "audio" / "voz"
    DATA = ROOT / "src" / args.project / "data"
    total_frames = args.total_frames or {"ajedrez": 1950, "despedida": 1800}[args.project]

    data = json.loads((DATA / "narration.json").read_text())
    fps = data["fps"]
    lines = data["lines"]
    kokoro = load_kokoro()
    vc = load_freevc() if args.clone else None
    base_shift = 0.0
    ref_ltas = None
    if args.clone:
        ref_audio, _ = librosa.load(str(args.clone), sr=SR)
        ref_ltas = ltas(ref_audio)
        if args.match_pitch:
            probe = "Hola, esta es una prueba de voz para medir el tono medio."
            sample, _ = kokoro.create(latam_phonemes(kokoro, probe), voice=args.voice, speed=1.0, is_phonemes=True)
            base_shift = 12 * np.log2(median_f0(ref_audio, SR) / median_f0(sample, SR))
            print(f"ajuste de tono base: {base_shift:+.2f} semitonos")
    OUT.mkdir(parents=True, exist_ok=True)
    timing = {}

    for i, line in enumerate(lines):
        window_end = lines[i + 1]["start"] if i + 1 < len(lines) else total_frames
        max_len = (window_end - line["start"] - 3) / fps
        preset = EMOTION[line.get("emocion", "explicacion")]
        segments = parse_segments(line["text"])

        tempo, pause_scale = 1.0, 1.0
        clips = synth_line(kokoro, args.voice, segments, preset, tempo, base_shift)
        audio, bounds = assemble(clips, segments, pause_scale, preset.get("pause", 1.0))
        if len(audio) / SR > max_len:
            # First shorten the pauses, then speed the delivery up.
            speech = sum(len(c[0]) for c in clips) / SR
            pauses = len(audio) / SR - speech
            if pauses > 0:
                pause_scale = max(0.0, (max_len - speech) / pauses)
                audio, bounds = assemble(clips, segments, pause_scale, preset.get("pause", 1.0))
            if len(audio) / SR > max_len:
                tempo = min(args.max_tempo, (len(audio) / SR) / max_len * 1.03)
                clips = synth_line(kokoro, args.voice, segments, preset, tempo, base_shift)
                audio, bounds = assemble(clips, segments, pause_scale, preset.get("pause", 1.0))

        if vc is not None:
            with tempfile.NamedTemporaryFile(suffix=".wav") as tmp:
                sf.write(tmp.name, audio, SR)
                converted = vc.voice_conversion(src=tmp.name, tgt=[str(args.clone)])
            ratio = len(converted) / len(audio)
            bounds = [(int(a * ratio), int(b * ratio), g) for a, b, g in bounds]
            audio = converted.astype(np.float32)
            if args.eq_match > 0:
                audio = eq_to_reference(audio, ref_ltas, args.eq_match)

        audio = finish(audio, bounds)
        sf.write(OUT / f"{line['id']}.wav", audio, SR, subtype="PCM_16")
        timing[line["id"]] = {
            "segments": [[round(a / SR * fps, 2), round(b / SR * fps, 2)] for a, b, _ in bounds]
        }
        dur = len(audio) / SR
        flag = "" if dur <= max_len + 0.02 else f"  ⚠ excede ({max_len:.2f} s)"
        notes = []
        if tempo > 1.0:
            notes.append(f"vel ×{tempo:.2f}")
        if pause_scale < 1.0:
            notes.append(f"pausas ×{pause_scale:.2f}")
        print(
            f"{line['id']:<17} {dur:5.2f}/{max_len:5.2f}s  {line.get('emocion', ''):<11} "
            f"{' · '.join(s for s, _ in segments)}  {', '.join(notes)}{flag}"
        )

    (DATA / "voice-timing.json").write_text(
        json.dumps(
            {
                "note": "Generated by scripts/generate_voice.py: spoken segments per line, in frames relative to the line start.",
                "voice": args.voice + (" + FreeVC clone" if args.clone else ""),
                "lines": timing,
            },
            ensure_ascii=False,
            indent=2,
        )
        + "\n"
    )


if __name__ == "__main__":
    main()
