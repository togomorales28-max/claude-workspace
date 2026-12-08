"""Render the 'Ajedrez en un minuto' vertical video, synced to the narration.

Usage:
  python render.py still 3.0 12.5 ...      -> PNG previews in video/stills
  python render.py frames START END OUT.mp4 -> render frame range (no audio)
"""
import json, math, sys, subprocess, re
from functools import lru_cache
import numpy as np
from PIL import Image, ImageDraw, ImageFont
import cairosvg

V = "/tmp/claude-0/s/448101834421/scratchpad/video"
W, H, FPS = 1080, 1920, 30
TL = json.load(open(f"{V}/timeline.json"))
TOTAL = TL[-1]["start"] + TL[-1]["dur"] + 1.0

# ---------- palette & layout ----------
BG_TOP, BG_BOT = (24, 25, 31), (11, 12, 15)
LIGHT, DARK = (240, 217, 181), (181, 136, 99)
ACC = (255, 200, 61)
RED = (239, 68, 68)
GREEN = (52, 211, 123)
WHITE = (246, 246, 246)
MUTED = (168, 170, 182)
SQ = 120
BS = SQ * 8
BX, BY = (W - BS) // 2, 420
PILL_Y, HEAD_Y, SUB_Y, CAP_Y = 150, 215, 312, 1515
SS = 2  # supersampling for vector overlays

INTER = "/usr/share/fonts/opentype/inter/InterDisplay-{}.otf"


@lru_cache(None)
def font(size, weight="Black"):
    return ImageFont.truetype(INTER.format(weight), size)


@lru_cache(None)
def dejavu(size):
    return ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", size)


# ---------- easing ----------
def clamp(x, a=0.0, b=1.0):
    return a if x < a else b if x > b else x


def prog(t, t0, d):
    return clamp((t - t0) / d) if d > 0 else (1.0 if t >= t0 else 0.0)


def ease_out(p):
    return 1 - (1 - p) ** 3


def ease_io(p):
    return 4 * p ** 3 if p < 0.5 else 1 - (-2 * p + 2) ** 3 / 2


def back_out(p, s=1.9):
    p -= 1
    return 1 + (s + 1) * p ** 3 + s * p ** 2


# ---------- word timing helpers ----------
def Wt(i, k):
    return TL[i]["words"][k][1]


def scene_start(i):
    return 0.0 if i == 0 else TL[i]["start"] - 0.2


# ---------- board geometry ----------
def fr(sq):
    return ord(sq[0]) - 97, int(sq[1]) - 1


def center(sq):
    f, r = fr(sq)
    return BX + f * SQ + SQ / 2, BY + (7 - r) * SQ + SQ / 2


def lcenter(sq):  # in overlay-layer coordinates
    f, r = fr(sq)
    return (f * SQ + SQ / 2) * SS, ((7 - r) * SQ + SQ / 2) * SS


# ---------- static base ----------
def make_base():
    g = np.linspace(0, 1, H)[:, None, None]
    top, bot = np.array(BG_TOP), np.array(BG_BOT)
    arr = (top * (1 - g) + bot * g).repeat(W, axis=1).astype(np.uint8)
    base = Image.fromarray(arr, "RGB").convert("RGBA")
    # soft shadow under board
    sh = Image.new("RGBA", (BS * SS + 160, BS * SS + 160), (0, 0, 0, 0))
    d = ImageDraw.Draw(sh)
    for k in range(20):
        a = int(5 + k * 1.6)
        m = 80 - k * 4
        d.rounded_rectangle([m, m + 24, sh.width - m, sh.height - m + 24], radius=40 + m, fill=(0, 0, 0, a))
    sh = sh.resize((sh.width // SS, sh.height // SS), Image.LANCZOS)
    base.alpha_composite(sh, (BX - 40, BY - 40))
    # board with rounded corners
    b = Image.new("RGBA", (BS * SS, BS * SS))
    d = ImageDraw.Draw(b)
    for f in range(8):
        for r in range(8):
            col = LIGHT if (f + r) % 2 else DARK
            d.rectangle([f * SQ * SS, (7 - r) * SQ * SS, (f + 1) * SQ * SS - 1, (8 - r) * SQ * SS - 1], fill=col)
    fnt = font(22 * SS, "Bold")
    for f in range(8):
        col = DARK if (f + 0) % 2 else LIGHT
        d.text(((f + 1) * SQ * SS - 8 * SS, BS * SS - 6 * SS), "abcdefgh"[f], font=fnt, fill=col, anchor="rd")
    for r in range(8):
        col = DARK if (0 + r) % 2 else LIGHT
        d.text((6 * SS, (7 - r) * SQ * SS + 5 * SS), str(r + 1), font=fnt, fill=col, anchor="lt")
    mask = Image.new("L", b.size, 0)
    ImageDraw.Draw(mask).rounded_rectangle([0, 0, b.width - 1, b.height - 1], radius=18 * SS, fill=255)
    b.putalpha(mask)
    b = b.resize((BS, BS), Image.LANCZOS)
    base.alpha_composite(b, (BX, BY))
    return base


BASE = None

# ---------- sprites ----------
@lru_cache(None)
def piece(code, size):
    png = cairosvg.svg2png(url=f"{V}/pieces/{code}.svg", output_width=size, output_height=size)
    import io
    return Image.open(io.BytesIO(png)).convert("RGBA")


def with_alpha(img, a):
    if a >= 0.999:
        return img
    im = img.copy()
    im.putalpha(im.getchannel("A").point(lambda v: int(v * a)))
    return im


def paste_center(frame, img, cx, cy):
    frame.alpha_composite(img, (int(round(cx - img.width / 2)), int(round(cy - img.height / 2))))


@lru_cache(4096)
def text_sprite(text, size, weight, fill, stroke=0, stroke_fill=(0, 0, 0)):
    f = font(size, weight)
    x0, y0, x1, y1 = f.getbbox(text, stroke_width=stroke)
    asc, desc = f.getmetrics()
    im = Image.new("RGBA", (x1 - x0 + 4, asc + desc + 2 * stroke + 4), (0, 0, 0, 0))
    ImageDraw.Draw(im).text((2 - x0, stroke + 2), text, font=f, fill=fill, stroke_width=stroke, stroke_fill=stroke_fill)
    return im


@lru_cache(256)
def pill(w, h, fill, outline=None):
    k = 3
    im = Image.new("RGBA", (w * k, h * k), (0, 0, 0, 0))
    ImageDraw.Draw(im).rounded_rectangle([0, 0, w * k - 1, h * k - 1], radius=h * k // 2, fill=fill,
                                         outline=outline, width=3 * k if outline else 0)
    return im.resize((w, h), Image.LANCZOS)


def scaled(img, s):
    if abs(s - 1) < 0.005:
        return img
    return img.resize((max(1, int(img.width * s)), max(1, int(img.height * s))), Image.BICUBIC)


def fit_size(text, weight, start, maxw):
    s = start
    while s > 30 and font(s, weight).getlength(text) > maxw:
        s -= 2
    return s


# ---------- overlay layer (supersampled, board-local) ----------
class Layer:
    def __init__(self):
        self.img = None

    @property
    def d(self):
        if self.img is None:
            self.img = Image.new("RGBA", (BS * SS, BS * SS), (0, 0, 0, 0))
            self._d = ImageDraw.Draw(self.img)
        return self._d

    def flush(self, frame):
        if self.img is not None:
            frame.alpha_composite(self.img.resize((BS, BS), Image.LANCZOS), (BX, BY))


def rgba(c, a):
    return (c[0], c[1], c[2], int(clamp(a) * 255))


def hl_square(L, sq, color, a):
    if a <= 0:
        return
    f, r = fr(sq)
    L.d.rectangle([f * SQ * SS, (7 - r) * SQ * SS, (f + 1) * SQ * SS - 1, (8 - r) * SQ * SS - 1], fill=rgba(color, a))


def dot(L, sq, a, s=1.0, color=(20, 20, 20), alpha_max=0.32):
    if a <= 0 or s <= 0:
        return
    x, y = lcenter(sq)
    r = SQ * 0.17 * SS * s
    L.d.ellipse([x - r, y - r, x + r, y + r], fill=rgba(color, a * alpha_max))


def ring(L, sq, a, color=RED, s=1.0):
    if a <= 0:
        return
    x, y = lcenter(sq)
    r = SQ * 0.47 * SS * s
    L.d.ellipse([x - r, y - r, x + r, y + r], outline=rgba(color, a * 0.9), width=int(SQ * 0.08 * SS))


def xmark(L, sq, a, s=1.0):
    if a <= 0:
        return
    x, y = lcenter(sq)
    r = SQ * 0.26 * SS * s
    w = int(SQ * 0.11 * SS)
    c = rgba(RED, a * 0.95)
    L.d.line([x - r, y - r, x + r, y + r], fill=c, width=w)
    L.d.line([x - r, y + r, x + r, y - r], fill=c, width=w)
    for px, py in [(x - r, y - r), (x + r, y + r), (x - r, y + r), (x + r, y - r)]:
        L.d.ellipse([px - w / 2, py - w / 2, px + w / 2, py + w / 2], fill=c)


def glow(L, sq, a, color=RED):
    if a <= 0:
        return
    x, y = lcenter(sq)
    n = 14
    for k in range(n):
        r = SQ * SS * (0.62 - 0.4 * k / n)
        L.d.ellipse([x - r, y - r, x + r, y + r], fill=rgba(color, a * (0.10 + 0.6 * k / n)))


def arrow(L, pts, a, color, p=1.0, width=0.2):
    """pts: list of squares (polyline). p: draw-on progress."""
    if a <= 0 or p <= 0:
        return
    P = [lcenter(s) for s in pts]
    segs = [math.dist(P[i], P[i + 1]) for i in range(len(P) - 1)]
    head = SQ * 0.42 * SS
    total = sum(segs) - head * 0.2
    want = total * p
    out = [P[0]]
    acc = 0
    for i, sl in enumerate(segs):
        if acc + sl >= want:
            u = (want - acc) / sl
            out.append((P[i][0] + (P[i + 1][0] - P[i][0]) * u, P[i][1] + (P[i + 1][1] - P[i][1]) * u))
            break
        acc += sl
        out.append(P[i + 1])
    (x0, y0), (x1, y1) = out[-2], out[-1]
    ang = math.atan2(y1 - y0, x1 - x0)
    c = rgba(color, a * 0.82)
    w = int(SQ * width * SS)
    # shorten shaft under the head
    sx, sy = x1 - math.cos(ang) * head * 0.85, y1 - math.sin(ang) * head * 0.85
    shaft = out[:-1] + [(sx, sy)]
    if len(shaft) >= 2 and math.dist(shaft[0], shaft[-1]) > 1:
        L.d.line(shaft, fill=c, width=w, joint="curve")
        L.d.ellipse([shaft[0][0] - w / 2, shaft[0][1] - w / 2, shaft[0][0] + w / 2, shaft[0][1] + w / 2], fill=c)
    hw = head * 0.62
    tip = (x1, y1)
    lft = (x1 - math.cos(ang) * head + math.cos(ang + math.pi / 2) * hw, y1 - math.sin(ang) * head + math.sin(ang + math.pi / 2) * hw)
    rgt = (x1 - math.cos(ang) * head - math.cos(ang + math.pi / 2) * hw, y1 - math.sin(ang) * head - math.sin(ang + math.pi / 2) * hw)
    L.d.polygon([tip, lft, rgt], fill=c)


# ---------- pieces ----------
START = {}
for i, f in enumerate("abcdefgh"):
    START[f + "2"] = "wP"
    START[f + "7"] = "bP"
    START[f + "1"] = "w" + "RNBQKBNR"[i]
    START[f + "8"] = "b" + "RNBQKBNR"[i]


def apply_moves(pos, moves, t):
    """moves: list of (frm, to, t0, dur, opts). Returns (pos, floating, alphas)."""
    pos = dict(pos)
    floating, alphas = [], {}
    for frm, to, t0, d, o in moves:
        p = prog(t, t0, d)
        if p <= 0 or frm not in pos:
            continue
        code = pos[frm]
        if p >= 1:
            del pos[frm]
            pos[to] = o.get("promote", code)
            alphas.pop(to, None)
            continue
        del pos[frm]
        e = ease_io(p)
        (x0, y0), (x1, y1) = center(frm), center(to)
        arc = o.get("arc", 0)
        x = x0 + (x1 - x0) * e
        y = y0 + (y1 - y0) * e - arc * math.sin(math.pi * e)
        s = 1 + o.get("lift", 0.10) * math.sin(math.pi * e)
        floating.append((code, x, y, s, 1.0, 0))
        if to in pos:
            alphas[to] = 1 - prog(p, 0.55, 0.4)
    return pos, floating, alphas


def draw_pieces(frame, pos, alpha=1.0, alphas=None, floating=(), extra=None):
    """extra: sq -> dict(scale, alpha, rot, dy) per-square overrides."""
    alphas = alphas or {}
    extra = extra or {}
    for sq, code in pos.items():
        o = extra.get(sq, {})
        a = alpha * alphas.get(sq, 1.0) * o.get("alpha", 1.0)
        if a <= 0.01:
            continue
        s = o.get("scale", 1.0)
        img = piece(code, int(SQ * s) // 2 * 2) if s > 0.05 else None
        if img is None:
            continue
        cx, cy = center(sq)
        rot = o.get("rot", 0)
        if rot:
            img = img.rotate(rot, resample=Image.BICUBIC, expand=True)
        paste_center(frame, with_alpha(img, a), cx + o.get("dx", 0), cy + o.get("dy", 0))
    for code, x, y, s, a, rot in floating:
        img = piece(code, int(SQ * s) // 2 * 2)
        # lifted shadow
        paste_center(frame, with_alpha(img, a), x, y)


def pop_extra(sqs, t, t0, stagger=0.06, dur=0.35):
    ex = {}
    for k, sq in enumerate(sqs):
        p = prog(t, t0 + k * stagger, dur)
        ex[sq] = {"scale": max(0.06, back_out(p) if p < 1 else 1.0), "alpha": clamp(p * 3)}
    return ex


# ---------- move generation for demo dots ----------
def ray_squares(sq, dirs, maxn=7):
    f, r = fr(sq)
    out = []
    for df, dr in dirs:
        for n in range(1, maxn + 1):
            nf, nr = f + df * n, r + dr * n
            if 0 <= nf < 8 and 0 <= nr < 8:
                out.append(("abcdefgh"[nf] + str(nr + 1), n))
    return out


ORTHO = [(1, 0), (-1, 0), (0, 1), (0, -1)]
DIAG = [(1, 1), (1, -1), (-1, 1), (-1, -1)]
KNIGHT = [(1, 2), (2, 1), (2, -1), (1, -2), (-1, -2), (-2, -1), (-2, 1), (-1, 2)]


def ray_dots(L, sq, dirs, t, t0, maxn=7, fade_out=None):
    for s, n in ray_squares(sq, dirs, maxn):
        p = prog(t, t0 + n * 0.05, 0.25)
        a = p * (1 - prog(t, fade_out, 0.25) if fade_out else 1)
        dot(L, s, a, back_out(p) if p < 1 else 1)


# ---------- header / caption ----------
def latest(events, t):
    cur = None
    for ev in events:
        if t >= ev[0]:
            cur = ev
    return cur


def draw_pill(frame, text, age):
    if not text:
        return
    a = ease_out(prog(age, 0, 0.3))
    ts = text_sprite(text, 32, "Bold", (24, 20, 8))
    w, h = ts.width + 56, 58
    pl = pill(w, h, ACC + (255,))
    img = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    img.alpha_composite(pl)
    img.alpha_composite(ts, ((w - ts.width) // 2, (h - ts.height) // 2 + 1))
    paste_center(frame, with_alpha(img, a), W / 2, PILL_Y + (1 - a) * 12)


def draw_headline(frame, text, age, color=WHITE, pop=False):
    if not text:
        return
    size = fit_size(text, "Black", 104, 980)
    ts = text_sprite(text, size, "Black", color)
    p = prog(age, 0, 0.32)
    if pop:
        s = back_out(prog(age, 0, 0.4)) if age < 0.4 else 1.0
        paste_center(frame, with_alpha(scaled(ts, max(0.3, s)), clamp(p * 2.5)), W / 2, HEAD_Y)
    else:
        e = ease_out(p)
        paste_center(frame, with_alpha(ts, e), W / 2, HEAD_Y + (1 - e) * 26)


def draw_sub(frame, text, age, color=MUTED):
    if not text:
        return
    size = fit_size(text, "SemiBold", 46, 960)
    ts = text_sprite(text, size, "SemiBold", color)
    e = ease_out(prog(age, 0.05, 0.3))
    paste_center(frame, with_alpha(ts, e), W / 2, SUB_Y + (1 - e) * 18)


def clean_word(w):
    w = w.replace("...", "").replace("…", "")
    w = re.sub(r"[,.:;]+$", "", w)
    return w.upper()


def build_chunks():
    chunks = []
    for p in TL:
        cur = []
        for k, (w, s, e) in enumerate(p["words"]):
            cur.append((clean_word(w), s, e))
            chars = sum(len(x[0]) + 1 for x in cur)
            brk = bool(re.search(r"[,.:;?!…]$|\.\.\.$", w))
            nxt = p["words"][k + 1][0] if k + 1 < len(p["words"]) else ""
            if brk or len(cur) >= 4 or chars + len(nxt) > 19 or not nxt:
                chunks.append(cur)
                cur = []
    out = []
    for i, c in enumerate(chunks):
        t0 = c[0][1] - 0.05
        nxt = chunks[i + 1][0][1] - 0.05 if i + 1 < len(chunks) else TOTAL
        t1 = min(nxt, c[-1][2] + 0.45)
        out.append((t0, t1, c))
    return out


CHUNKS = None


def draw_caption(frame, t):
    for t0, t1, words in CHUNKS:
        if t0 <= t < t1:
            break
    else:
        return
    size, stroke = 78, 9
    sprites = []
    for k, (w, s, e) in enumerate(words):
        nxt = words[k + 1][1] if k + 1 < len(words) else 1e9
        active = s - 0.04 <= t < nxt - 0.04
        sprites.append(text_sprite(w, size, "Black", ACC if active else WHITE, stroke, (8, 8, 10)))
    space = 22
    lines, cur, cw = [], [], 0
    for sp in sprites:
        if cur and cw + space + sp.width > 1000:
            lines.append(cur)
            cur, cw = [], 0
        cw += (space if cur else 0) + sp.width
        cur.append(sp)
    lines.append(cur)
    lh = sprites[0].height - 6
    img = Image.new("RGBA", (W, lh * len(lines) + 10), (0, 0, 0, 0))
    for li, ln in enumerate(lines):
        lw = sum(s.width for s in ln) + space * (len(ln) - 1)
        x = (W - lw) // 2
        for sp in ln:
            img.alpha_composite(sp, (x, li * lh))
            x += sp.width + space
    p = prog(t, t0, 0.12)
    s = 0.9 + 0.1 * ease_out(p)
    paste_center(frame, with_alpha(scaled(img, s), clamp(p * 2)), W / 2, CAP_Y)


def draw_progress(frame, t):
    d = ImageDraw.Draw(frame)
    d.rectangle([0, 0, W, 7], fill=(255, 255, 255, 30))
    d.rectangle([0, 0, int(W * clamp(t / (TOTAL - 1.0))), 7], fill=ACC + (255,))


def chip(text, color, w=None, check=False, fg=(18, 18, 20)):
    ts = text_sprite(text, 40, "ExtraBold", fg)
    pad = 34
    cw = 0
    if check:
        cw = 52
    w = w or ts.width + pad * 2 + cw
    h = 78
    img = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    img.alpha_composite(pill(w, h, color + (255,)))
    x = (w - ts.width - cw) // 2
    if check:
        f = dejavu(40)
        ImageDraw.Draw(img).text((x, h // 2), "✓", font=f, fill=fg, anchor="lm")
        x += cw
    img.alpha_composite(ts, (x, (h - ts.height) // 2 + 1))
    return img


def draw_chip(frame, img, cx, cy, age):
    if age < 0:
        return
    p = prog(age, 0, 0.35)
    s = back_out(p) if p < 1 else 1
    paste_center(frame, with_alpha(scaled(img, max(0.2, s)), clamp(p * 3)), cx, cy)


def dim_board(frame, a):
    if a <= 0:
        return
    ov = Image.new("RGBA", (BS, BS), (11, 12, 15, int(a * 255)))
    m = Image.new("L", (BS, BS), 0)
    ImageDraw.Draw(m).rounded_rectangle([0, 0, BS - 1, BS - 1], radius=18, fill=int(a * 255))
    ov.putalpha(m)
    frame.alpha_composite(ov, (BX, BY))


# ======================= SCENES =======================
# Each scene returns header spec and draws board content.
MATE1 = {"g8": "bK", "f7": "bP", "g7": "bP", "h7": "bP", "a1": "wR", "g1": "wK", "f2": "wP", "g2": "wP", "h2": "wP"}
MATE2 = {"h8": "bK", "g7": "wQ", "f6": "wK"}

OPEN_MOVES = [
    ("e2", "e4", Wt(14, 1), 0.55, {}),
    ("e7", "e5", Wt(15, 0) + 0.15, 0.55, {}),
    ("g1", "f3", Wt(16, 1), 0.6, {"arc": 40}),
    ("b8", "c6", Wt(17, 1) + 0.1, 0.6, {"arc": 40}),
    ("f1", "c4", Wt(18, 1), 0.6, {}),
]


def fade_in(t, i, d=0.25):
    return ease_out(prog(t, scene_start(i), d))


def scene(i, t, frame, U, O):
    """U: under-layer, O: over-layer. Returns header dict."""
    st = scene_start(i)
    hd = {"pill": None, "head": [], "sub": [], "chips": []}

    if i == 0:
        hd["pill"] = ("TUTORIAL EXPRÉS", 0)
        hd["head"] = [(0.1, "AJEDREZ EN 1 MINUTO", WHITE, False)]
        hd["sub"] = [(Wt(0, 5), "¿Parece difícil?"), (Wt(0, 7), "Te lo explico en un minuto")]
        ex = {}
        for sq in START:
            f, r = fr(sq)
            order = (r if r < 4 else 7 - r) * 0.18 + f * 0.035
            p = prog(t, 0.15 + order, 0.4)
            ex[sq] = {"alpha": clamp(p * 2), "dy": -(1 - ease_out(p)) * 40}
        # "parece difícil": tangle of arrows
        a = prog(t, Wt(0, 5), 0.2) * (1 - prog(t, Wt(0, 7), 0.3))
        for k, (s1, s2) in enumerate([("b1", "c3"), ("e2", "e4"), ("d7", "d5"), ("f1", "b5"), ("g8", "f6"), ("d1", "h5"), ("c7", "c5"), ("g1", "f3")]):
            arrow(O, [s1, s2], a * 0.75, RED, p=ease_out(prog(t, Wt(0, 5) + k * 0.06, 0.3)), width=0.15)
        draw_pieces(frame, START, extra=ex)

    elif i == 1:
        hd["pill"] = ("EL OBJETIVO", st)
        hd["head"] = [(st, "UNO SOLO:", WHITE, False), (Wt(1, 5) - 0.05, "JAQUE MATE", ACC, True)]
        draw_pieces(frame, MATE1, alpha=fade_in(t, i))

    elif i == 2:
        hd["pill"] = ("EL OBJETIVO", scene_start(1))
        hd["head"] = [(scene_start(1), "JAQUE MATE", ACC, False), (Wt(2, 11) - 0.05, "¡GANASTE!", ACC, True)]
        hd["sub"] = [(Wt(2, 3), "El rey rival está en jaque…"), (Wt(2, 7), "…y no hay forma de salvarlo")]
        mv = [("a1", "a8", st + 0.2, 0.7, {})]
        pos, fl, al = apply_moves(MATE1, mv, t)
        ga = prog(t, Wt(2, 3), 0.3)
        glow(U, "g8", ga)
        arrow(O, ["a8", "f8"], ga * (1 - prog(t, Wt(2, 11), 0.3)), RED, p=ease_out(prog(t, Wt(2, 3), 0.35)), width=0.13)
        for k, sq in enumerate(["f8", "h8"]):
            p = prog(t, Wt(2, 7) + k * 0.15, 0.3)
            xmark(O, sq, p * (1 - prog(t, Wt(2, 11), 0.3)), back_out(p) if p < 1 else 1)
        tip = ease_io(prog(t, Wt(2, 11), 0.5))
        draw_pieces(frame, pos, alphas=al, floating=fl, extra={"g8": {"rot": -78 * tip, "dy": 18 * tip}})

    elif i == 3:
        hd["pill"] = ("BLOQUE 1 · LAS PIEZAS", st)
        hd["head"] = [(st, "LAS PIEZAS", WHITE, False), (Wt(3, 4) - 0.05, "EL REY", WHITE, False)]
        hd["sub"] = [(Wt(3, 6), "Una casilla, hacia donde quiera")]
        p0 = Wt(3, 4)
        mv = [("e4", "f5", Wt(3, 9), 0.45, {})]
        pos, fl, al = apply_moves({"e4": "wK"}, mv, t)
        fo = Wt(3, 9) - 0.05
        f, r = fr("e4")
        for k, (df, dr) in enumerate(ORTHO + DIAG):
            sq = "abcdefgh"[f + df] + str(r + dr + 1)
            p = prog(t, Wt(3, 6) + k * 0.05, 0.25)
            dot(O, sq, p * (1 - prog(t, fo, 0.2)), back_out(p) if p < 1 else 1)
        if t >= p0 - 0.1:
            draw_pieces(frame, pos, alphas=al, floating=fl, extra=pop_extra(["e4"], t, p0 - 0.1))

    elif i in (4, 5, 6):
        name = {4: "LA DAMA", 5: "LA TORRE", 6: "EL ALFIL"}[i]
        code = {4: "wQ", 5: "wR", 6: "wB"}[i]
        hd["pill"] = ("BLOQUE 1 · LAS PIEZAS", scene_start(3))
        hd["head"] = [(st, name, WHITE, False)]
        if i == 4:
            hd["sub"] = [(Wt(4, 2), "Recta o diagonal, sin límite")]
            ray_dots(O, "d4", ORTHO, t, Wt(4, 2), fade_out=Wt(4, 6))
            ray_dots(O, "d4", DIAG, t, Wt(4, 4), fade_out=Wt(4, 6))
            mv = [("d4", "h8", Wt(4, 6), 0.7, {})]
            pos, fl, al = apply_moves({"d4": code}, mv, t)
            arrow(O, ["d4", "h8"], prog(t, Wt(4, 6), 0.2) * (1 - prog(t, Wt(4, 6) + 0.9, 0.4)), ACC, p=ease_out(prog(t, Wt(4, 6), 0.5)), width=0.13)
        elif i == 5:
            hd["sub"] = [(Wt(5, 3), "Solo en línea recta")]
            ray_dots(O, "d4", [(1, 0), (-1, 0)], t, Wt(5, 5))
            ray_dots(O, "d4", [(0, 1), (0, -1)], t, Wt(5, 7))
            pos, fl, al = {"d4": code}, [], {}
        else:
            hd["sub"] = [(Wt(6, 2), "Solo en diagonal")]
            ray_dots(O, "d4", DIAG, t, Wt(6, 2))
            pos, fl, al = {"d4": code}, [], {}
        draw_pieces(frame, pos, alphas=al, floating=fl, extra=pop_extra(["d4"], t, st))

    elif i == 7:
        hd["pill"] = ("BLOQUE 1 · LAS PIEZAS", scene_start(3))
        hd["head"] = [(st, "EL CABALLO", WHITE, False)]
        hd["sub"] = [(Wt(7, 3), "Dibuja una «L»"), (Wt(7, 7), "…y es el único que salta")]
        base = {"d4": "wN"}
        wall = ["c3", "d3", "e3", "c4", "e4", "c5", "d5", "e5"]
        tw = Wt(7, 7)
        for s in wall:
            if t >= tw:
                base[s] = "wP"
        tj = Wt(7, 10) - 0.05
        mv = [("d4", "e6", tj, 0.75, {"arc": 150, "lift": 0.25})]
        pos, fl, al = apply_moves(base, mv, t)
        a = prog(t, Wt(7, 3), 0.2) * (1 - prog(t, tw - 0.1, 0.25))
        arrow(O, ["d4", "d6", "e6"], a, ACC, p=ease_out(prog(t, Wt(7, 3), 0.55)), width=0.14)
        f, r = fr("d4")
        for k, (df, dr) in enumerate(KNIGHT):
            sq = "abcdefgh"[f + df] + str(r + dr + 1)
            p = prog(t, Wt(7, 4) + 0.2 + k * 0.05, 0.25)
            dot(O, sq, p * (1 - prog(t, tj + 0.6, 0.3)), back_out(p) if p < 1 else 1)
        ex = pop_extra(["d4"], t, st)
        ex.update(pop_extra(wall, t, tw, stagger=0.04))
        if t >= tj + 0.75:
            hl_square(U, "d4", ACC, 0.35)
            hl_square(U, "e6", ACC, 0.45)
        draw_pieces(frame, pos, alphas=al, floating=fl, extra=ex)

    elif i == 8:
        hd["pill"] = ("BLOQUE 1 · LAS PIEZAS", scene_start(3))
        hd["head"] = [(st, "EL PEÓN", WHITE, False)]
        hd["sub"] = [(Wt(8, 3), "Avanza 1 casilla (2 en su 1.ª jugada)"), (Wt(8, 11), "…pero captura en diagonal")]
        tm = Wt(8, 9)
        tb = Wt(8, 10) + 0.1
        base = {"e2": "wP"}
        if t >= tb:
            base.update({"e5": "bP", "d5": "bN"})
        tc = Wt(8, 13)
        mv = [("e2", "e4", tm, 0.5, {}), ("e4", "d5", tc, 0.5, {})]
        pos, fl, al = apply_moves(base, mv, t)
        fo = tm
        p = prog(t, Wt(8, 3), 0.25)
        dot(O, "e3", p * (1 - prog(t, fo, 0.2)), back_out(p) if p < 1 else 1)
        p = prog(t, Wt(8, 6), 0.25)
        dot(O, "e4", p * (1 - prog(t, fo, 0.2)), back_out(p) if p < 1 else 1)
        xa = prog(t, Wt(8, 11), 0.25) * (1 - prog(t, tc, 0.2))
        xmark(O, "e5", xa * 0.0)  # (front is blocked; kept subtle)
        rp = prog(t, Wt(8, 12), 0.25)
        ring(O, "d5", rp * (1 - prog(t, tc + 0.3, 0.2)), RED, back_out(rp) if rp < 1 else 1)
        arrow(O, ["e4", "d5"], rp * (1 - prog(t, tc, 0.2)), RED, p=ease_out(rp), width=0.12)
        ex = pop_extra(["e2"], t, st)
        ex.update(pop_extra(["e5", "d5"], t, tb, stagger=0.08))
        if t >= tc + 0.5:
            hl_square(U, "e4", ACC, 0.35)
            hl_square(U, "d5", ACC, 0.45)
        draw_pieces(frame, pos, alphas=al, floating=fl, extra=ex)

    elif i == 9:
        hd["pill"] = ("BLOQUE 2 · LAS REGLAS", st)
        hd["head"] = [(st, "LAS REGLAS", WHITE, False), (Wt(9, 4) - 0.05, "JAQUE", RED, True)]
        hd["sub"] = [(Wt(9, 5), "Tu rey está atacado")]
        pos = {"e1": "wK", "c3": "wB", "d6": "wN", "e8": "bR", "a8": "bK", "f2": "wP", "g2": "wP"}
        ex = {}
        for k, sq in enumerate(pos):
            p = prog(t, st + k * 0.04, 0.3)
            ex[sq] = {"alpha": ease_out(p)}
        ta = Wt(9, 4)
        ga = prog(t, ta, 0.25)
        glow(U, "e1", ga)
        arrow(O, ["e8", "e2"], ga, RED, p=ease_out(prog(t, ta, 0.4)), width=0.13)
        opts = [(Wt(9, 9), ["e1", "d1"], "MUÉVELO"), (Wt(9, 11), ["c3", "e5"], "TÁPALO"), (Wt(9, 14), ["d6", "e8"], "CAPTÚRALO")]
        for k, (t0, path, lab) in enumerate(opts):
            arrow(O, path, prog(t, t0, 0.2), GREEN, p=ease_out(prog(t, t0, 0.4)), width=0.14)
        hd["chips"] = [(t0, f"{k + 1}  {lab}") for k, (t0, _, lab) in enumerate(opts)]
        draw_pieces(frame, pos, extra=ex)

    elif i == 10:
        hd["pill"] = ("BLOQUE 2 · LAS REGLAS", scene_start(9))
        hd["head"] = [(st, "¿Y SI NO PUEDES?", WHITE, False), (Wt(10, 8) - 0.05, "JAQUE MATE", RED, True)]
        hd["sub"] = [(Wt(10, 10), "Se acabó la partida")]
        glow(U, "h8", fade_in(t, i, 0.3))
        for k, sq in enumerate(["g8", "h7", "g7"]):
            p = prog(t, Wt(10, 3) + k * 0.18, 0.3)
            if sq == "g7":
                ring(O, sq, p, RED, back_out(p) if p < 1 else 1)
            else:
                xmark(O, sq, p, back_out(p) if p < 1 else 1)
        arrow(O, ["f6", "g7"], prog(t, Wt(10, 6), 0.25) * 0.9, MUTED, p=ease_out(prog(t, Wt(10, 6), 0.3)), width=0.11)
        tip = ease_io(prog(t, Wt(10, 10), 0.5))
        ex = {sq: {"alpha": fade_in(t, i)} for sq in MATE2}
        ex["h8"].update({"rot": 78 * tip, "dy": 18 * tip})
        draw_pieces(frame, MATE2, extra=ex)

    elif i == 11:
        hd["pill"] = ("BLOQUE 2 · LAS REGLAS", scene_start(9))
        hd["head"] = [(st, "EL ENROQUE", WHITE, False)]
        hd["sub"] = [(Wt(11, 3), "El rey da dos pasos hacia la torre"), (Wt(11, 10), "…y la torre salta a su lado"),
                     (Wt(11, 17), "Solo si no se han movido")]
        base = {"e1": "wK", "h1": "wR", "a1": "wR", "e8": "bK"}
        for f in "abcfgh":
            base[f + "2"] = "wP"
        base["d2"] = "wP"
        base["e3"] = "wP"
        tk = Wt(11, 5)
        tr = Wt(11, 13) - 0.05
        mv = [("e1", "g1", tk, 0.7, {}), ("h1", "f1", tr, 0.7, {"arc": 110, "lift": 0.2})]
        pos, fl, al = apply_moves(base, mv, t)
        for k, sq in enumerate(["f1", "g1"]):
            p = prog(t, Wt(11, 3) + k * 0.12, 0.25)
            dot(O, sq, p * (1 - prog(t, tk, 0.2)), back_out(p) if p < 1 else 1)
        ga = prog(t, Wt(11, 17), 0.3)
        for sq in ["e1", "h1"]:
            hl_square(U, sq, ACC, 0.0)
        for sq in ["g1", "f1"]:
            hl_square(U, sq, GREEN, 0.45 * ga)
        ex = {sq: {"alpha": fade_in(t, i)} for sq in base}
        draw_pieces(frame, pos, alphas=al, floating=fl, extra=ex)

    elif i == 12:
        hd["pill"] = ("BLOQUE 2 · LAS REGLAS", scene_start(9))
        hd["head"] = [(st, "LA CORONACIÓN", WHITE, False)]
        hd["sub"] = [(Wt(12, 4), "Si llega al final…"), (Wt(12, 8), "…se convierte en dama")]
        base = {"e7": "wP", "a8": "bK", "g1": "wK"}
        tp = Wt(12, 8)
        mv = [("e7", "e8", Wt(12, 4), 0.55, {})]
        pos, fl, al = apply_moves(base, mv, t)
        ra = prog(t, Wt(12, 5), 0.3) * (1 - prog(t, tp + 0.6, 0.4))
        for f in "abcdefgh":
            hl_square(U, f + "8", ACC, 0.30 * ra)
        ex = {sq: {"alpha": fade_in(t, i)} for sq in base}
        if t >= tp and "e8" in pos:
            pos["e8"] = "wQ"
            p = prog(t, tp, 0.45)
            ex["e8"] = {"scale": 0.5 + 0.5 * back_out(p) if p < 1 else 1.0}
            # burst
            bp = prog(t, tp, 0.5)
            ring(O, "e8", (1 - bp) * 0.9, ACC, 0.6 + 0.9 * ease_out(bp))
            glow(U, "e8", 0.5 * (1 - prog(t, tp + 0.3, 0.6)), ACC)
        draw_pieces(frame, pos, alphas=al, floating=fl, extra=ex)

    elif 13 <= i <= 19:
        hd["pill"] = ("BLOQUE 3 · TU PRIMERA PARTIDA", scene_start(13))
        heads = {13: ("TU PRIMERA PARTIDA", None), 14: ("1. e4", "Peón a e4"), 15: ("1… e5", "Ellos: e5"),
                 16: ("2. Cf3", "Caballo a f3"), 17: ("2… Cc6", "Ellos: caballo c6"), 18: ("3. Ac4", "Alfil a c4")}
        if i in heads:
            hd["head"] = [(st, heads[i][0], WHITE if i != 13 else WHITE, False)]
            if heads[i][1]:
                hd["sub"] = [(st, heads[i][1])]
        else:
            hd["head"] = [(st, "CONTROLA EL CENTRO", ACC, False)]
            hd["sub"] = [(st, "Sacas tus piezas y dominas el centro")]
        pos, fl, al = apply_moves(START, OPEN_MOVES, t)
        last = None
        for mvv in OPEN_MOVES:
            if t >= mvv[2]:
                last = mvv
        if last and i < 19:
            pa = prog(t, last[2], 0.2)
            hl_square(U, last[0], ACC, 0.38 * pa)
            hl_square(U, last[1], ACC, 0.50 * prog(t, last[2] + last[3] * 0.7, 0.15))
            arrow(O, [last[0], last[1]] if last[0] not in ("g1", "b8") else
                  ([last[0], "g3", last[1]] if last[0] == "g1" else [last[0], "b6", last[1]]),
                  prog(t, last[2] - 0.1, 0.2) * (1 - prog(t, last[2] + 0.75, 0.3)), ACC, p=ease_out(prog(t, last[2] - 0.1, 0.4)), width=0.13)
        if i == 19:
            t19 = scene_start(19)
            for k, sq in enumerate(["e4", "f3", "c4"]):
                hl_square(U, sq, ACC, 0.35 * prog(t, Wt(19, 1) + k * 0.1, 0.25))
            ca = prog(t, Wt(19, 4), 0.3)
            for sq in ["d4", "e4", "d5", "e5"]:
                glow(U, sq, 0.55 * ca, GREEN)
            for k, path in enumerate([["f3", "d4"], ["f3", "e5"], ["c4", "d5"], ["e4", "d5"]]):
                p = prog(t, Wt(19, 4) + k * 0.1, 0.35)
                arrow(O, path, p, GREEN, p=ease_out(p), width=0.11)
        ex = {}
        if i == 13:
            ex = {sq: {"alpha": fade_in(t, i, 0.3)} for sq in START}
        draw_pieces(frame, pos, alphas=al, floating=fl, extra=ex)

    elif i == 20:
        hd["pill"] = ("RESUMEN", st)
        hd["head"] = [(st, "YA SABES JUGAR", WHITE, False), (Wt(20, 6), "AHORA TE TOCA", ACC, True)]
        pos, fl, al = apply_moves(START, OPEN_MOVES, 1e9)
        draw_pieces(frame, pos)
        dim_board(frame, 0.72 * ease_out(prog(t, st, 0.4)))
        hd["cards"] = [(Wt(20, 0), "LAS PIEZAS", 0), (Wt(20, 2), "LAS REGLAS", 1), (Wt(20, 4), "LA APERTURA", 2)]
        hd["cta"] = [(Wt(20, 10), "GUÁRDALO"), (Wt(20, 11) + 0.15, "ENVÍASELO A UN AMIGO")]
    return hd


def nscene(t):
    i = 0
    for k in range(len(TL)):
        if t >= scene_start(k):
            i = k
    return i


def render(t):
    frame = BASE.copy()
    i = nscene(t)
    U, O = Layer(), Layer()
    # under-layer must be composited before pieces: render scene into temp frame
    piece_frame = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    hd = scene(i, t, piece_frame, U, O)
    U.flush(frame)
    frame.alpha_composite(piece_frame)
    O.flush(frame)

    if False and hd.get("pill"):  # block labels removed
        draw_pill(frame, hd["pill"][0], t - hd["pill"][1])
    h = latest(hd["head"], t)
    if h:
        draw_headline(frame, h[1], t - h[0], h[2], h[3])
    s = latest(hd["sub"], t)
    if s and not hd.get("chips"):
        draw_sub(frame, s[1], t - s[0])
    if hd.get("chips"):
        shown = [c for c in hd["chips"] if t >= c[0]]
        if shown:
            imgs = [chip(c[1], GREEN) for c in hd["chips"]]
            imgs = [scaled(im, 0.72) for im in imgs]
            total_w = sum(im.width for im in imgs) + 16 * (len(imgs) - 1)
            x = (W - total_w) / 2
            for c, im in zip(hd["chips"], imgs):
                draw_chip(frame, im, x + im.width / 2, SUB_Y, t - c[0])
                x += im.width + 16
        elif s:
            draw_sub(frame, s[1], t - s[0])
    if hd.get("cards"):
        for t0, lab, k in hd["cards"]:
            draw_chip(frame, chip(lab, WHITE, w=620, check=True), W / 2, BY + 200 + k * 120, t - t0)
        for k, (t0, lab) in enumerate(hd["cta"]):
            im = chip(lab, ACC, w=760 if k else 520)
            draw_chip(frame, im, W / 2, BY + 640 + k * 110, t - t0)
    draw_caption(frame, t)
    draw_progress(frame, t)
    # fade out at the very end
    fo = prog(t, TOTAL - 0.5, 0.5)
    if fo > 0:
        frame.alpha_composite(Image.new("RGBA", (W, H), (0, 0, 0, int(255 * fo))))
    return frame.convert("RGB")


def init():
    global BASE, CHUNKS
    BASE = make_base()
    CHUNKS = build_chunks()


if __name__ == "__main__":
    init()
    mode = sys.argv[1]
    if mode == "still":
        import os
        os.makedirs(f"{V}/stills", exist_ok=True)
        for ts in sys.argv[2:]:
            render(float(ts)).save(f"{V}/stills/t{float(ts):05.1f}.png")
    elif mode == "frames":
        a, b, out = int(sys.argv[2]), int(sys.argv[3]), sys.argv[4]
        p = subprocess.Popen(["ffmpeg", "-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "rgb24",
                              "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-", "-c:v", "libx264", "-preset", "medium",
                              "-crf", "18", "-pix_fmt", "yuv420p", out], stdin=subprocess.PIPE)
        for n in range(a, b):
            p.stdin.write(render(n / FPS).tobytes())
        p.stdin.close()
        p.wait()
    elif mode == "nframes":
        print(int(math.ceil(TOTAL * FPS)))
