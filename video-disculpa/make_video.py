"""Genera un video vertical (1080x1920) de disculpa: sobrio, honesto, nada cursi.

Edita la lista ESCENAS para personalizar el texto y vuelve a ejecutar:
    python3 make_video.py
"""
import subprocess, wave, os
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter

W, H, FPS = 1080, 1920, 30
OUT_DIR = os.path.dirname(os.path.abspath(__file__))
SERIF = "/usr/share/fonts/truetype/liberation/LiberationSerif-Regular.ttf"
SERIF_I = "/usr/share/fonts/truetype/liberation/LiberationSerif-Italic.ttf"

# (texto principal, texto pequeño debajo o None, segundos)
ESCENAS = [
    ("Esto no es un video cursi.", None, 3.2),
    ("Bueno…", "un poquito. Aguanta.", 3.4),
    ("Te debo una disculpa.", None, 3.4),
    ("No de las de\n“perdón si te sentiste mal”.", None, 4.0),
    ("Una de verdad.", None, 3.0),
    ("La regué.\nY lo sé.", None, 3.6),
    ("Podría darte excusas.", "(tengo varias, y muy buenas)", 3.8),
    ("Pero no te las mereces.", None, 3.2),
    ("Lo que sí te mereces\nes alguien que admita\ncuando se equivoca.", None, 4.6),
    ("Así que: lo siento.", None, 3.4),
    ("Extraño hablar contigo\nde todo y de nada.", None, 4.0),
    ("Nadie más se ríe\nde mis chistes malos.", "(literalmente nadie)", 4.0),
    ("No tienes que responder ya.", None, 3.4),
    ("Solo quería que supieras\nque aquí sigo.", None, 4.0),
    ("Cuando quieras,\nel café lo pago yo.", None, 4.4),
    ("— yo", None, 3.2),
]

BG_TOP = np.array([24, 22, 21], float)
BG_BOT = np.array([44, 36, 31], float)
FG = (238, 228, 214)
FG_SMALL = (176, 160, 142)


def background():
    t = np.linspace(0, 1, H)[:, None, None]
    grad = BG_TOP * (1 - t) + BG_BOT * t
    img = np.broadcast_to(grad, (H, W, 3)).copy()
    # viñeta suave
    yy, xx = np.mgrid[0:H, 0:W]
    d = np.sqrt(((xx - W / 2) / (W * 0.75)) ** 2 + ((yy - H / 2) / (H * 0.7)) ** 2)
    img *= np.clip(1.15 - 0.45 * d, 0.55, 1.0)[..., None]
    return img


def text_layer(main, small):
    layer = Image.new("L", (W, H), 0)
    layer_s = Image.new("L", (W, H), 0)
    d, ds = ImageDraw.Draw(layer), ImageDraw.Draw(layer_s)
    size = 84 if max(len(l) for l in main.split("\n")) < 24 else 72
    f = ImageFont.truetype(SERIF, size)
    fs = ImageFont.truetype(SERIF_I, 50)
    bb = d.multiline_textbbox((0, 0), main, font=f, align="center", spacing=22)
    tw, th = bb[2] - bb[0], bb[3] - bb[1]
    total = th + (110 if small else 0)
    y0 = (H - total) / 2 - 40
    d.multiline_text(((W - tw) / 2 - bb[0], y0 - bb[1]), main, font=f, fill=255,
                     align="center", spacing=22)
    if small:
        sb = ds.textbbox((0, 0), small, font=fs)
        ds.text(((W - (sb[2] - sb[0])) / 2 - sb[0], y0 + th + 70), small, font=fs, fill=255)
    return (np.asarray(layer, float) / 255.0, np.asarray(layer_s, float) / 255.0)


def ease(x):
    x = np.clip(x, 0, 1)
    return x * x * (3 - 2 * x)


def make_audio(seconds, path, sr=44100):
    """Pad tranquilo de acordes suaves (sin dramatismo)."""
    n = int(seconds * sr)
    t = np.arange(n) / sr
    audio = np.zeros(n)
    # Am – F – C – G, en Hz
    chords = [[220.0, 261.63, 329.63], [174.61, 220.0, 261.63],
              [130.81, 196.0, 261.63, 329.63], [196.0, 246.94, 293.66]]
    dur = 6.0
    for i in range(int(np.ceil(seconds / dur))):
        ch = chords[i % 4]
        s, e = int(i * dur * sr), min(n, int((i * dur + dur + 1.5) * sr))
        tt = t[s:e] - i * dur
        env = np.minimum(1, tt / 1.8) * np.exp(-tt / 7.0)
        env *= np.clip((dur + 1.5 - tt) / 1.5, 0, 1)
        for k, fq in enumerate(ch):
            det = 1 + 0.0015 * (k - 1)
            audio[s:e] += env * (np.sin(2 * np.pi * fq * det * tt)
                                 + 0.25 * np.sin(2 * np.pi * fq * 2 * tt)) / len(ch)
        # nota suelta tipo piano, discreta
        note = ch[-1] * 2
        pe = int(min(n, s + 3 * sr))
        pt = t[s:pe] - i * dur - 0.0
        audio[s:pe] += 0.18 * np.exp(-pt * 1.6) * np.sin(2 * np.pi * note * pt)
    fade = np.ones(n)
    fl = int(3 * sr)
    fade[:int(1.5 * sr)] = np.linspace(0, 1, int(1.5 * sr))
    fade[-fl:] = np.linspace(1, 0, fl)
    audio = audio * fade
    audio = 0.35 * audio / np.max(np.abs(audio))
    data = (audio * 32767).astype(np.int16)
    stereo = np.stack([data, data], axis=1)
    with wave.open(path, "wb") as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(sr)
        w.writeframes(stereo.tobytes())


def main():
    bg = background()
    rng = np.random.default_rng(7)
    total = sum(s for *_, s in ESCENAS) + 1.0
    audio_path = os.path.join(OUT_DIR, "musica.wav")
    make_audio(total, audio_path)
    out = os.path.join(OUT_DIR, "disculpa.mp4")
    ff = subprocess.Popen([
        "ffmpeg", "-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "rgb24",
        "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-", "-i", audio_path,
        "-c:v", "libx264", "-preset", "medium", "-crf", "20", "-pix_fmt", "yuv420p",
        "-c:a", "aac", "-b:a", "160k", "-shortest", "-movflags", "+faststart", out,
    ], stdin=subprocess.PIPE)

    fg = np.array(FG, float); fgs = np.array(FG_SMALL, float)
    frame_idx = 0
    grain = np.zeros((H, W))
    # medio segundo de negro al inicio
    for _ in range(int(0.5 * FPS)):
        ff.stdin.write((bg * 0.0).astype(np.uint8).tobytes()); frame_idx += 1
    for main_t, small_t, secs in ESCENAS:
        a_main, a_small = text_layer(main_t, small_t)
        n = int(secs * FPS)
        for i in range(n):
            tt = i / FPS
            fade_in = ease(tt / 0.9)
            fade_out = ease((secs - tt) / 0.7)
            alpha = min(fade_in, fade_out)
            small_alpha = min(ease((tt - 0.9) / 0.8), fade_out)
            drift = (1 - fade_in) * 18  # leve subida al aparecer
            am = np.roll(a_main, int(drift), axis=0) * alpha
            as_ = a_small * small_alpha
            frame = bg * (1 - am[..., None]) + fg * am[..., None]
            frame = frame * (1 - as_[..., None]) + fgs * as_[..., None]
            if frame_idx % 2 == 0:
                grain = rng.normal(0, 3.0, (H // 4, W // 4))
                grain = np.repeat(np.repeat(grain, 4, 0), 4, 1)
            frame = np.clip(frame + grain[..., None], 0, 255).astype(np.uint8)
            ff.stdin.write(frame.tobytes()); frame_idx += 1
    for i in range(int(0.5 * FPS)):
        ff.stdin.write((bg * (1 - i / (0.5 * FPS))).astype(np.uint8).tobytes())
    ff.stdin.close(); ff.wait()
    os.remove(audio_path)
    print("Listo:", out)


if __name__ == "__main__":
    main()
