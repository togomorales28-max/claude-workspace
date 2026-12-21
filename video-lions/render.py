"""Animacion 1080x1920 a 30 fps, dibujada por codigo (Pillow + numpy), codificada con ffmpeg.

Uso: python render.py [--desde S --hasta S] [--frame S salida.png]
"""
import argparse
import math
import random
import subprocess
import sys
import textwrap
from functools import lru_cache
from multiprocessing import Pool

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

from guion_lions import cargar_datos
from linea_tiempo import FPS, H, RAIZ, W, cargar

# ---------- paleta ----------
AZUL = (0, 118, 182)        # Honolulu blue
AZUL_OSC = (0, 52, 92)
PLATA = (176, 183, 188)
PLATA_CL = (226, 230, 233)
NEGRO = (6, 8, 12)
BLANCO = (255, 255, 255)
MORADO = (79, 38, 131)
ORO = (255, 198, 47)
NARANJA = (200, 56, 3)      # Chicago
ROJO = (230, 57, 70)        # solo para el sello POR CONFIRMAR
EQUIPO = {"det": AZUL, "min": MORADO, "chi": (11, 22, 42)}

F = RAIZ / "fonts"


@lru_cache(None)
def fuente(nombre, tam, peso=None):
    f = ImageFont.truetype(str(F / nombre), tam)
    if peso:
        try:
            f.set_variation_by_axes([peso])
        except Exception:
            pass
    return f


def ANTON(t): return fuente("Anton-Regular.ttf", t)
def OSW(t, p=600): return fuente("Oswald.ttf", t, p)
def MONT(t, p=850): return fuente("Montserrat.ttf", t, p)


# ---------- easing ----------
def cl(x, a=0.0, b=1.0): return max(a, min(b, x))
def prog(t, a, d): return cl((t - a) / d) if d > 0 else (1.0 if t >= a else 0.0)
def out_cubic(x): return 1 - (1 - x) ** 3
def in_cubic(x): return x ** 3
def out_back(x, s=1.9): x -= 1; return 1 + x * x * ((s + 1) * x + s)
def out_expo(x): return 1 if x >= 1 else 1 - 2 ** (-10 * x)
def lerp(a, b, x): return a + (b - a) * x


# ---------- texto ----------
@lru_cache(512)
def texto_img(txt, fnt_key, fill, stroke=0, stroke_fill=NEGRO, sombra=True):
    fnt = fnt_key[0](*fnt_key[1:])
    d0 = ImageDraw.Draw(Image.new("RGBA", (1, 1)))
    x0, y0, x1, y1 = d0.textbbox((0, 0), txt, font=fnt, stroke_width=stroke)
    pad = 30
    im = Image.new("RGBA", (x1 - x0 + 2 * pad, y1 - y0 + 2 * pad), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    if sombra:
        sh = Image.new("RGBA", im.size, (0, 0, 0, 0))
        ImageDraw.Draw(sh).text((pad - x0 + 6, pad - y0 + 10), txt, font=fnt, fill=(0, 0, 0, 170),
                                stroke_width=stroke, stroke_fill=(0, 0, 0, 170))
        im = Image.alpha_composite(im, sh.filter(ImageFilter.GaussianBlur(8)))
        d = ImageDraw.Draw(im)
    d.text((pad - x0, pad - y0), txt, font=fnt, fill=fill, stroke_width=stroke, stroke_fill=stroke_fill)
    return im


def pegar(base, im, cx, cy, escala=1.0, alfa=1.0, rot=0.0):
    if alfa <= 0.003 or escala <= 0.01:
        return
    if escala != 1.0:
        im = im.resize((max(1, int(im.width * escala)), max(1, int(im.height * escala))), Image.BILINEAR)
    if rot:
        im = im.rotate(rot, resample=Image.BICUBIC, expand=True)
    if alfa < 1.0:
        im = im.copy()
        a = im.getchannel("A").point(lambda v: int(v * alfa))
        im.putalpha(a)
    base.alpha_composite(im, (int(cx - im.width / 2), int(cy - im.height / 2))) if (
        0 <= int(cx - im.width / 2) and 0 <= int(cy - im.height / 2)
        and int(cx - im.width / 2) + im.width <= base.width and int(cy - im.height / 2) + im.height <= base.height
    ) else base.paste(im, (int(cx - im.width / 2), int(cy - im.height / 2)), im)


def txt(base, s, fk, cx, cy, fill=BLANCO, stroke=0, escala=1.0, alfa=1.0, rot=0.0, sf=NEGRO, sombra=True):
    pegar(base, texto_img(s, fk, fill, stroke, sf, sombra), cx, cy, escala, alfa, rot)


def caja(base, xy, fill, r=24, alfa=1.0, borde=None, ancho=0):
    capa = Image.new("RGBA", base.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(capa)
    f = fill + (int(255 * alfa) if len(fill) == 3 else int(fill[3] * alfa),) if len(fill) == 3 else fill
    d.rounded_rectangle(xy, r, fill=f, outline=(borde + (int(255 * alfa),)) if borde else None, width=ancho)
    base.alpha_composite(capa)


def sello(base, cx, cy, t, texto="POR CONFIRMAR", tam=64):
    """Sello rojo para datos sin verificar."""
    p = out_back(prog(t, 0, 0.35))
    if p <= 0:
        return
    im = texto_img(texto, (ANTON, tam), ROJO, 0, NEGRO, False)
    w, h = im.size
    st = Image.new("RGBA", (w + 40, h + 10), (0, 0, 0, 0))
    d = ImageDraw.Draw(st)
    d.rounded_rectangle((6, 6, w + 34, h + 4), 14, outline=ROJO + (255,), width=8, fill=(20, 0, 0, 170))
    st.alpha_composite(im, (20, 5))
    pegar(base, st, cx, cy, escala=lerp(2.2, 1.0, p), alfa=min(1, p * 1.5), rot=8)


# ---------- casco ----------
@lru_cache(8)
def casco(equipo, mirando_der=True, tam=560):
    S = 2
    w, h = 600 * S, 520 * S
    im = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    if equipo == "det":
        shell, shell_osc, raya, raya2, mask = PLATA_CL, (120, 128, 135), AZUL, NEGRO, AZUL
    else:
        shell, shell_osc, raya, raya2, mask = (110, 60, 170), (45, 18, 80), ORO, BLANCO, (60, 60, 66)

    def P(pts): return [(x * S, y * S) for x, y in pts]
    # concha
    forma = Image.new("L", (w, h), 0)
    df = ImageDraw.Draw(forma)
    df.ellipse(P([(40, 40), (470, 440)])[0] + P([(470, 440)])[0], fill=255)
    df.polygon(P([(150, 330), (430, 280), (470, 360), (420, 455), (240, 470), (170, 420)]), fill=255)
    df.polygon(P([(380, 150), (520, 190), (500, 330), (400, 330)]), fill=0)  # hueco de la cara
    # degradado vertical
    grad = np.zeros((h, w, 4), np.uint8)
    yy = np.linspace(0, 1, h)[:, None]
    xx = np.linspace(0, 1, w)[None, :]
    k = np.clip(0.15 + 0.85 * (yy * 0.8 + (1 - xx) * 0.3), 0, 1)[..., None]
    c1, c2 = np.array(shell), np.array(shell_osc)
    grad[..., :3] = (c1 * (1 - k * 0.75) + c2 * k * 0.75).astype(np.uint8)
    grad[..., 3] = np.array(forma)
    im = Image.fromarray(grad, "RGBA")
    d = ImageDraw.Draw(im)
    # raya central
    d.arc(P([(60, 60), (450, 420)])[0] + P([(450, 420)])[0], 196, 318, fill=raya2, width=44 * S)
    d.arc(P([(60, 60), (450, 420)])[0] + P([(450, 420)])[0], 197, 317, fill=raya, width=30 * S)
    # oreja
    d.ellipse(P([(250, 285), (292, 327)])[0] + P([(292, 327)])[0], fill=(15, 15, 18), outline=raya, width=6 * S)
    # brillo
    brillo = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    ImageDraw.Draw(brillo).ellipse(P([(110, 80), (300, 200)])[0] + P([(300, 200)])[0], fill=(255, 255, 255, 120))
    brillo = brillo.filter(ImageFilter.GaussianBlur(28 * S))
    m = Image.new("L", (w, h), 0)
    m.paste(forma, (0, 0))
    im = Image.composite(Image.alpha_composite(im, brillo), im, m)
    d = ImageDraw.Draw(im)
    # mascara (facemask)
    bw = 17 * S
    for y in (200, 255, 310):
        d.line(P([(395, y - 10), (470, y - 2), (565, y + 8)]), fill=mask, width=bw, joint="curve")
    d.line(P([(565, 185), (575, 260), (560, 360), (500, 400)]), fill=mask, width=bw, joint="curve")
    d.line(P([(395, 330), (470, 360), (500, 400)]), fill=mask, width=bw, joint="curve")
    d.line(P([(470, 190), (480, 380)]), fill=mask, width=bw)
    # contorno
    edge = forma.filter(ImageFilter.FIND_EDGES).filter(ImageFilter.MaxFilter(7))
    ol = Image.new("RGBA", (w, h), NEGRO + (255,))
    ol.putalpha(edge)
    im = Image.alpha_composite(im, ol)
    im = im.resize((tam, int(tam * h / w)), Image.LANCZOS)
    if not mirando_der:
        im = im.transpose(Image.FLIP_LEFT_RIGHT)
    return im


# ---------- fondo ----------
@lru_cache(1)
def fondo_base():
    y, x = np.mgrid[0:H, 0:W].astype(np.float32)
    r = np.sqrt(((x - W / 2) / W) ** 2 + ((y - H * 0.38) / H) ** 2)
    k = np.clip(1 - r * 1.9, 0, 1) ** 1.6
    img = np.zeros((H, W, 3), np.float32)
    for c in range(3):
        img[..., c] = NEGRO[c] * (1 - k) + AZUL_OSC[c] * k * 1.2
    vig = np.clip(1.15 - r * 0.9, 0.35, 1)[..., None]
    img *= vig
    return Image.fromarray(np.clip(img, 0, 255).astype(np.uint8)).convert("RGBA")


@lru_cache(4)
def grano(i):
    g = np.random.default_rng(i).integers(0, 26, (H // 2, W // 2), dtype=np.uint8)
    im = Image.fromarray(g, "L").resize((W, H), Image.NEAREST)
    capa = Image.new("RGBA", (W, H), (255, 255, 255, 0))
    capa.putalpha(im)
    return capa


def fondo(t, energia=1.0):
    base = fondo_base().copy()
    capa = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(capa)
    # rayos de luz diagonales
    for k in range(4):
        off = ((t * (60 + 25 * k) + k * 430) % (W + 900)) - 450
        a = int((18 + 10 * k) * energia)
        d.polygon([(off, 0), (off + 120 + 40 * k, 0), (off - 500 + 40 * k, H), (off - 620, H)], fill=AZUL + (a,))
    # lineas de yardas en perspectiva (abajo)
    hz = 1300
    for k in range(14):
        z = ((k + (t * 0.6) % 1.0) / 14)
        y = hz + (H - hz) * z ** 2
        a = int(70 * z)
        d.line([(0, y), (W, y)], fill=PLATA + (a,), width=max(1, int(4 * z)))
    for k in range(-6, 7):
        d.line([(W / 2 + k * 40, hz), (W / 2 + k * 260, H)], fill=PLATA + (22,), width=2)
    capa = capa.filter(ImageFilter.GaussianBlur(2))
    base.alpha_composite(capa)
    return base


def cabecera(base, t, total, datos):
    p = datos["partido"]
    s = f"{p['horario']}  ·  {p['semana']}  ·  DET @ MIN  ·  {p['fecha']}"
    txt(base, s, (OSW, 30, 500), W / 2, 200, PLATA, sombra=False, alfa=0.9)
    # barra de progreso
    d = ImageDraw.Draw(base)
    d.rectangle((60, 238, W - 60, 242), fill=(40, 44, 50, 255))
    d.rectangle((60, 238, 60 + (W - 120) * cl(t / total), 242), fill=AZUL + (255,))


# ---------- chispas ----------
def chispas(base, cx, cy, t, n=40, semilla=3):
    if t < 0 or t > 0.7:
        return
    rnd = random.Random(semilla)
    d = ImageDraw.Draw(base)
    for _ in range(n):
        ang = rnd.uniform(0, 2 * math.pi)
        v = rnd.uniform(500, 1500)
        r0, r1 = v * t * 0.6, v * t
        a = int(255 * (1 - t / 0.7))
        col = rnd.choice([BLANCO, PLATA_CL, (120, 200, 255), ORO])
        d.line([(cx + math.cos(ang) * r0, cy + math.sin(ang) * r0), (cx + math.cos(ang) * r1, cy + math.sin(ang) * r1)],
               fill=col + (a,), width=rnd.randint(3, 7))


def destello(base, a):
    if a > 0.01:
        base.alpha_composite(Image.new("RGBA", base.size, (255, 255, 255, int(255 * cl(a)))))


# ---------- escenas ----------
def esc_gancho(b, t, D, f, datos):
    choque = 0.4
    p = in_cubic(prog(t, 0.0, choque))
    rebote = math.sin(prog(t, choque, 0.5) * math.pi) * 40 * (1 - prog(t, choque, 0.5))
    xL = lerp(-60, 330, p) - (rebote if t > choque else 0)
    xR = lerp(W + 60, W - 330, p) + (rebote if t > choque else 0)
    y = 620
    flot = math.sin(t * 2.2) * 8 if t > choque + 0.5 else 0
    glow = Image.new("RGBA", b.size, (0, 0, 0, 0))
    if t > choque:
        ImageDraw.Draw(glow).ellipse((W / 2 - 360, y - 300, W / 2 + 360, y + 300), fill=AZUL + (int(150 * (1 - prog(t, choque, 1.5)) + 40),))
        b.alpha_composite(glow.filter(ImageFilter.GaussianBlur(90)))
    pegar(b, casco("det", True), xL, y + flot, rot=-6 if t > choque else 0)
    pegar(b, casco("min", False), xR, y - flot, rot=6 if t > choque else 0)
    chispas(b, W / 2, y - 20, t - choque)
    destello(b, 0.9 * (1 - prog(t, choque, 0.18)) if t >= choque else 0)
    # titulo
    titulo = datos["titulo"].split()
    lineas = [" ".join(titulo[:1]), " ".join(titulo[1:4]), " ".join(titulo[4:])]
    tams = [190, 104, 104]
    cols = [AZUL, BLANCO, PLATA_CL]
    ys = [1010, 1150, 1265]
    for i, (ln, tm, c, yy) in enumerate(zip(lineas, tams, cols, ys)):
        q = 1.0 if i == 0 else prog(t, 0.45 + i * 0.22, 0.3)
        if i == 0 and t < choque:
            q = 0.999
        if q > 0:
            txt(b, ln, (ANTON, tm), W / 2, yy, c, stroke=6 if i == 0 else 4, sf=BLANCO if i == 0 else NEGRO,
                escala=lerp(1.8, 1.0, out_back(q)), alfa=min(1, q * 2))


def tarjeta_equipo(b, cx, cy, eq, rec, a, escala=1.0):
    w, h = 400 * escala, 330 * escala
    caja(b, (cx - w / 2, cy - h / 2, cx + w / 2, cy + h / 2), EQUIPO[eq], 28, a * 0.92, PLATA, 4)
    pegar(b, casco(eq, eq == "det", 230), cx, cy - 70 * escala, alfa=a)
    txt(b, {"det": "LIONS", "min": "VIKINGS"}[eq], (ANTON, int(54 * escala)), cx, cy + 50 * escala, BLANCO, alfa=a)
    txt(b, rec, (ANTON, int(64 * escala)), cx, cy + 118 * escala, PLATA_CL if eq == "det" else ORO, alfa=a)


def esc_contexto(b, t, D, f, datos):
    p = datos["partido"]
    q = out_cubic(prog(t, 0.0, 0.4))
    txt(b, p["horario"], (ANTON, 84), W / 2, 380, BLANCO, escala=lerp(1.3, 1, q), alfa=q)
    txt(b, f"{p['estadio']} · MINNEAPOLIS", (OSW, 40, 500), W / 2, 460, PLATA, alfa=prog(t, 0.2, 0.3))
    for i, (eq, x0) in enumerate((("det", -400), ("min", W + 400))):
        k = out_back(prog(t, 0.25 + 0.12 * i, 0.5), 1.3)
        cx = lerp(x0, [290, W - 290][i], k)
        tarjeta_equipo(b, cx, 760, eq, p["record_previo"][eq.upper()], min(1, k + 0.01))
    vs = out_back(prog(t, 0.55, 0.35))
    txt(b, "VS", (ANTON, 110), W / 2, 760, ORO, stroke=5, escala=lerp(2.5, 1, vs), alfa=vs)
    k = prog(t, min(D * 0.55, 2.6), 0.4)
    if k > 0:
        caja(b, (90, 1000, W - 90, 1140), AZUL, 20, out_cubic(k))
        txt(b, "LIDERATO DE LA NFC NORTE EN JUEGO", (ANTON, 60), W / 2, 1070, BLANCO, escala=lerp(1.2, 1, out_back(k)),
            alfa=k)


def esc_marcador(b, t, D, f, datos):
    m = datos["marcador_final"]
    confirmado = m["DET"] is not None
    q = out_cubic(prog(t, 0, 0.35))
    txt(b, "FINAL", (ANTON, 120), W / 2, 380, PLATA_CL, stroke=4, escala=lerp(1.5, 1, q), alfa=q)
    filas = [("det", "LIONS", m["DET"], 560), ("min", "VIKINGS", m["MIN"], 800)]
    for i, (eq, nom, val, y) in enumerate(filas):
        k = out_expo(prog(t, 0.15 + 0.1 * i, 0.45))
        x = lerp(-W, 0, k) if i == 0 else lerp(W, 0, k)
        gan = eq == "det"
        caja(b, (70 + x, y - 105, W - 70 + x, y + 105), EQUIPO[eq] if gan else (28, 20, 44), 26, 0.95,
             PLATA_CL if gan else (90, 80, 110), 5 if gan else 3)
        pegar(b, casco(eq, eq == "det", 200), 200 + x, y)
        txt(b, nom, (ANTON, 86), 450 + x, y, BLANCO if gan else PLATA)
        if confirmado:
            c = cl(prog(t, 0.35, 1.0))
            v = int(round(val * out_cubic(c)))
            txt(b, str(v), (ANTON, 170), 880 + x, y - 5, BLANCO if gan else PLATA, stroke=4,
                escala=1 + 0.15 * (1 - prog(t, 1.35, 0.25)) * (c >= 1))
        else:
            txt(b, "--", (ANTON, 150), 880 + x, y - 5, PLATA)
    if not confirmado:
        sello(b, W / 2, 680, t - 0.9, "MARCADOR POR CONFIRMAR", 58)
    k = prog(t, 1.2, 0.4)
    if k > 0:
        txt(b, "VICTORIA LIONS", (ANTON, 104), W / 2, 1040, AZUL, stroke=6, sf=BLANCO,
            escala=lerp(2.0, 1, out_back(k)), alfa=k)
    destello(b, 0.6 * (1 - prog(t, 0.3, 0.2)) if t > 0.3 else 0)


def esc_intro_jugadas(b, t, D, f, datos):
    k = out_back(prog(t, 0.05, 0.5))
    txt(b, "3", (ANTON, 520), W / 2, 640, AZUL, stroke=10, sf=PLATA_CL, escala=lerp(3, 1, k), alfa=min(1, k * 2),
        rot=lerp(-25, 0, k))
    q = prog(t, 0.45, 0.4)
    txt(b, "JUGADAS QUE", (ANTON, 100), W / 2, 960, BLANCO, alfa=q, escala=lerp(1.3, 1, out_cubic(q)))
    txt(b, "DEFINIERON EL PARTIDO", (ANTON, 92), W / 2, 1070, PLATA_CL, alfa=prog(t, 0.6, 0.4))


def campo(b, x0, y0, w, h, t, tipo, confirmada):
    caja(b, (x0, y0, x0 + w, y0 + h), (8, 30, 22), 22, 1.0, PLATA, 3)
    d = ImageDraw.Draw(b)
    ez = w * 0.14
    ImageDraw.Draw(b).rectangle((x0 + w - ez, y0 + 3, x0 + w - 3, y0 + h - 3), fill=MORADO + (255,))
    txt(b, "END ZONE", (ANTON, 34), x0 + w - ez / 2, y0 + h / 2, ORO, rot=90, sombra=False)
    for k in range(1, 10):
        x = x0 + (w - ez) * k / 10
        d.line([(x, y0 + 6), (x, y0 + h - 6)], fill=(255, 255, 255, 70), width=3)
    if not confirmada:
        txt(b, "?", (ANTON, 260), x0 + w / 2 - 40, y0 + h / 2, PLATA, alfa=0.5)
        return
    los = x0 + (w - ez) * 0.35
    d.line([(los, y0 + 6), (los, y0 + h - 6)], fill=AZUL + (255,), width=5)
    cy = y0 + h / 2
    qb0, rb0, wr0 = (los - 70, cy), (los - 150, cy + 10), (los - 10, y0 + 70)
    td = (x0 + w - ez / 2, y0 + 90)
    # defensa
    for k, (dx, dy) in enumerate([(60, -60), (60, 60), (150, 0), (260, -130), (300, 120)]):
        txt(b, "X", (ANTON, 44), los + dx, cy + dy, PLATA_CL, sombra=False, alfa=0.85)

    def pos(a, bb, s): return (lerp(a[0], bb[0], s), lerp(a[1], bb[1], s))
    s1, s2, s3 = prog(t, 0.6, 0.5), prog(t, 1.1, 0.5), prog(t, 1.6, 0.9)
    rb = pos(rb0, (los - 40, cy + 10), s1)
    wr = pos(wr0, td, out_cubic(prog(t, 0.6, 1.9)))
    if s1 < 1:
        balon = pos(qb0, rb, s1)
    elif s2 < 1:
        balon = pos(rb, qb0, s2)
    else:
        bx, by = pos(qb0, td, s3)
        balon = (bx, by - math.sin(s3 * math.pi) * 140)
    # trazos
    d.line([qb0, rb], fill=ORO + (200,), width=5)
    if s3 > 0:
        pts = [(lerp(qb0[0], td[0], u * s3), lerp(qb0[1], td[1], u * s3) - math.sin(u * s3 * math.pi) * 140)
               for u in np.linspace(0, 1, 30)]
        d.line(pts, fill=BLANCO + (230,), width=6)
    d.line([wr0, wr], fill=(160, 120, 230, 200), width=6)
    for (px, py), lab in ((qb0, "QB"), (rb, "RB"), (wr, "WR")):
        d.ellipse((px - 30, py - 30, px + 30, py + 30), fill=MORADO + (255,), outline=ORO + (255,), width=4)
        txt(b, lab, (ANTON, 26), px, py, BLANCO, sombra=False)
    d.ellipse((balon[0] - 14, balon[1] - 9, balon[0] + 14, balon[1] + 9), fill=(140, 75, 30, 255), outline=BLANCO + (255,), width=2)
    k = prog(t, 2.5, 0.3)
    if k > 0:
        txt(b, "TOUCHDOWN", (ANTON, 96), x0 + w * 0.6, y0 + h - 80, ORO, stroke=5, escala=lerp(2, 1, out_back(k)),
            alfa=k * (1 - prog(t, 3.6, 0.4)))


def esc_jugada(b, t, D, f, datos):
    i = f.get("jugada", 0)
    j = datos["jugadas"][i]
    pend = f.get("pendientes")
    q = out_back(prog(t, 0.0, 0.35))
    etiqueta = "JUGADAS 2 Y 3" if pend and len(pend) > 1 else f"JUGADA {i + 1}"
    caja(b, (W / 2 - 230, 320, W / 2 + 230, 410), AZUL, 45, q)
    txt(b, etiqueta, (ANTON, 60), W / 2, 365, BLANCO, alfa=q, escala=lerp(1.4, 1, q))
    titulo = j["titulo"] if j["confirmada"] else "LA REMONTADA"
    txt(b, titulo, (ANTON, 88), W / 2, 485, BLANCO, stroke=3, alfa=prog(t, 0.15, 0.3))
    campo(b, 70, 570, W - 140, 470, t, j["diagrama"], j["confirmada"])
    if j["confirmada"]:
        lineas = textwrap.wrap(j["detalle"], 34)
        for k, ln in enumerate(lineas):
            txt(b, ln, (OSW, 46, 500), W / 2, 1100 + k * 58, PLATA_CL, alfa=prog(t, 0.4 + 0.1 * k, 0.3))
        if j.get("marcador"):
            k2 = prog(t, 2.6, 0.3)
            caja(b, (W / 2 - 200, 1200, W / 2 + 200, 1280), MORADO, 20, k2)
            txt(b, j["marcador"], (ANTON, 56), W / 2, 1240, BLANCO, alfa=k2)
    else:
        txt(b, "Pendiente del box score oficial", (OSW, 46, 500), W / 2, 1110, PLATA_CL, alfa=prog(t, 0.4, 0.3))
        sello(b, W / 2, 800, t - 0.5)


def silueta(b, cx, cy, a):
    capa = Image.new("RGBA", b.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(capa)
    c = AZUL + (int(255 * a),)
    d.ellipse((cx - 85, cy - 230, cx + 85, cy - 60), fill=c)
    d.polygon([(cx - 250, cy + 170), (cx - 200, cy - 20), (cx - 90, cy - 70), (cx + 90, cy - 70), (cx + 200, cy - 20),
               (cx + 250, cy + 170)], fill=c)
    capa = capa.filter(ImageFilter.GaussianBlur(1))
    b.alpha_composite(capa)


def esc_jugador(b, t, D, f, datos):
    jc = datos["jugador_clave"]
    q = out_cubic(prog(t, 0, 0.4))
    caja(b, (90, 300, W - 90, 1340), (10, 22, 38), 36, q, AZUL, 6)
    g = Image.new("RGBA", b.size, (0, 0, 0, 0))
    ImageDraw.Draw(g).ellipse((W / 2 - 300, 360, W / 2 + 300, 860), fill=AZUL + (int(120 * q),))
    b.alpha_composite(g.filter(ImageFilter.GaussianBlur(70)))
    silueta(b, W / 2, 640, q)
    k = out_back(prog(t, 0.25, 0.4))
    txt(b, "FACTOR CLAVE", (OSW, 40, 600), W / 2, 380, ORO, alfa=k)
    txt(b, jc["nombre"], (ANTON, 116), W / 2, 900, BLANCO, stroke=4, escala=lerp(1.6, 1, k), alfa=min(1, k))
    txt(b, jc["posicion"], (OSW, 44, 500), W / 2, 990, PLATA, alfa=prog(t, 0.4, 0.3))
    for n, ln in enumerate(textwrap.wrap(jc["nota"], 38)):
        txt(b, ln, (OSW, 42, 500), W / 2, 1060 + n * 52, PLATA_CL, alfa=prog(t, 0.6 + 0.1 * n, 0.3))
    st = jc.get("estadisticas")
    if st:
        for n, (k2, v) in enumerate(st.items()):
            y = 1200 + n * 70
            txt(b, f"{v} {k2}", (ANTON, 60), W / 2, y, BLANCO, alfa=prog(t, 0.8 + 0.2 * n, 0.3))
    else:
        txt(b, "ESTADÍSTICAS FINALES", (OSW, 36, 600), W / 2, 1185, PLATA, alfa=prog(t, 1.0, 0.3))
        sello(b, W / 2, 1272, t - 1.2, "POR CONFIRMAR", 44)


def esc_nfc(b, t, D, f, datos):
    paso = f.get("paso", 1)
    txt(b, "NFC NORTE", (ANTON, 120), W / 2, 380, BLANCO, stroke=4, alfa=1 if paso == 2 else prog(t, 0, 0.3))
    filas_post = datos["nfc_norte"]
    pre = {"BEARS": "11-3", "LIONS": datos["partido"]["record_previo"]["DET"], "VIKINGS": datos["partido"]["record_previo"]["MIN"]}
    orden_pre = ["BEARS", "LIONS", "VIKINGS"]
    cambio = 1.0 if paso == 2 else out_cubic(prog(t, 1.1, 0.7))
    for idx, fila in enumerate(filas_post):
        eq = fila["equipo"]
        y_pre = 560 + orden_pre.index(eq) * 190
        y_post = 560 + idx * 190
        y = lerp(y_pre, y_post, cambio)
        ent = out_expo(prog(t, 0.1 + 0.08 * orden_pre.index(eq), 0.4)) if paso == 1 else 1
        x = lerp(W, 0, ent)
        col = EQUIPO[fila["color"]]
        top = eq == "LIONS"
        caja(b, (80 + x, y - 75, W - 80 + x, y + 75), col, 22, 0.95, PLATA_CL if top and cambio > 0.5 else (70, 70, 80),
             6 if top and cambio > 0.5 else 2)
        txt(b, str(idx + 1 if cambio > 0.5 else orden_pre.index(eq) + 1), (ANTON, 70), 150 + x, y, PLATA_CL)
        txt(b, eq, (ANTON, 80), 420 + x, y, BLANCO)
        rec = fila["record"] if cambio > 0.5 else pre[eq]
        flip = abs(math.cos(cambio * math.pi)) if rec != pre[eq] or cambio < 0.5 else 1
        colr = (ORO if eq == "LIONS" else (255, 140, 140) if eq == "VIKINGS" else BLANCO) if cambio > 0.5 and fila["record"] != pre[eq] else BLANCO
        txt(b, rec, (ANTON, 86), 860 + x, y, colr, escala=max(0.05, flip) if fila["record"] != pre[eq] else 1)
    if paso == 1:
        k = prog(t, 2.0, 0.4)
        txt(b, "IGUALA A CHICAGO · SIGUE SEGUNDO", (ANTON, 60), W / 2, 1180, AZUL, stroke=4, sf=BLANCO, alfa=k,
            escala=lerp(1.4, 1, out_back(k)))
    else:
        k = out_back(prog(t, 0.1, 0.4))
        caja(b, (110, 1120, W - 110, 1290), AZUL, 26, min(1, k), PLATA_CL, 4)
        txt(b, "SERIE 2-0 · DESEMPATE VS MIN", (ANTON, 62), W / 2, 1175, BLANCO, alfa=min(1, k))
        txt(b, "1 NOV: DET 19-15", (OSW, 40, 600), W / 2, 1245, PLATA_CL, alfa=prog(t, 0.4, 0.3))


def trofeo(b, cx, cy, a, esc=1.0):
    capa = Image.new("RGBA", b.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(capa)
    c = PLATA_CL + (int(255 * a),)
    s = esc
    d.polygon([(cx - 70 * s, cy - 160 * s), (cx + 70 * s, cy - 160 * s), (cx + 40 * s, cy - 20 * s), (cx - 40 * s, cy - 20 * s)], fill=c)
    d.ellipse((cx - 55 * s, cy - 260 * s, cx + 55 * s, cy - 150 * s), fill=c)
    d.rectangle((cx - 14 * s, cy - 20 * s, cx + 14 * s, cy + 60 * s), fill=c)
    d.polygon([(cx - 70 * s, cy + 60 * s), (cx + 70 * s, cy + 60 * s), (cx + 90 * s, cy + 110 * s), (cx - 90 * s, cy + 110 * s)], fill=c)
    capa.alpha_composite(Image.new("RGBA", b.size, (0, 0, 0, 0)))
    g = capa.filter(ImageFilter.GaussianBlur(25))
    b.alpha_composite(g)
    b.alpha_composite(capa)


def esc_super_bowl(b, t, D, f, datos):
    nodos = [("PLAYOFFS", 1150), ("CAMPEÓN NFC", 850), ("SUPER BOWL LXI", 520)]
    x = 300
    d = ImageDraw.Draw(b)
    d.line([(x, 1150), (x, 520)], fill=(50, 56, 64, 255), width=14)
    k = out_cubic(prog(t, 0.3, 1.8))
    yk = lerp(1150, 520, k)
    d.line([(x, 1150), (x, yk)], fill=AZUL + (255,), width=14)
    for i, (nom, y) in enumerate(nodos):
        on = yk <= y + 1
        d.ellipse((x - 34, y - 34, x + 34, y + 34), fill=(AZUL if on else (40, 44, 50)) + (255,), outline=PLATA_CL + (255,), width=5)
        txt(b, nom, (ANTON, 64 if i < 2 else 74), x + 70, y, BLANCO if on else PLATA, alfa=0.6 + 0.4 * on, sombra=True) if False else None
        im = texto_img(nom, (ANTON, 64 if i < 2 else 76), BLANCO if on else PLATA, 0, NEGRO, True)
        pegar(b, im, x + 70 + im.width / 2 - 30, y, alfa=0.55 + 0.45 * on)
    pegar(b, casco("det", True, 200), x, yk - 5)
    tr = prog(t, 1.9, 0.5)
    if tr > 0:
        trofeo(b, 900, 600, tr, 0.75)
    q = out_back(prog(t, 0.2, 0.4))
    caja(b, (120, 1250, W - 120, 1330), AZUL, 40, min(1, q))
    txt(b, "OFENSIVA #1 EN PUNTOS DE LA LIGA", (ANTON, 50), W / 2, 1290, BLANCO, alfa=min(1, q))
    destello(b, 0.5 * (1 - prog(t, 1.9, 0.2)) if t > 1.9 else 0)


def esc_cierre(b, t, D, f, datos):
    paso = f.get("paso", 1)
    if paso == 1:
        q = prog(t, 0.0, 0.35)
        txt(b, "NO QUIERE SOLO", (ANTON, 100), W / 2, 520, PLATA_CL, alfa=q, escala=lerp(1.3, 1, out_cubic(q)))
        txt(b, "LLEGAR A LOS PLAYOFFS", (ANTON, 92), W / 2, 630, PLATA_CL, alfa=prog(t, 0.2, 0.3))
        k = prog(t, D * 0.5, 0.35)
        txt(b, "QUIERE", (ANTON, 120), W / 2, 850, BLANCO, alfa=k, escala=lerp(1.8, 1, out_back(k)))
        txt(b, "CONQUISTAR", (ANTON, 170), W / 2, 990, AZUL, stroke=7, sf=BLANCO, alfa=k, escala=lerp(2, 1, out_back(k)))
        txt(b, "LA NFC", (ANTON, 170), W / 2, 1160, AZUL, stroke=7, sf=BLANCO, alfa=prog(t, D * 0.5 + 0.15, 0.3),
            escala=lerp(2, 1, out_back(prog(t, D * 0.5 + 0.15, 0.35))))
    else:
        pegar(b, casco("det", True, 380), W / 2, 560 + math.sin(t * 2) * 10)
        k = out_back(prog(t, 0.2, 0.4))
        txt(b, "¿PUEDE LLEGAR", (ANTON, 120), W / 2, 860, BLANCO, stroke=4, alfa=min(1, k), escala=lerp(1.6, 1, k))
        txt(b, "AL SUPER BOWL?", (ANTON, 130), W / 2, 990, AZUL, stroke=6, sf=BLANCO, alfa=min(1, k),
            escala=lerp(1.6, 1, k))
        p = prog(t, 0.9, 0.3)
        pul = 1 + 0.06 * math.sin(t * 8) * (t > 1.2)
        caja(b, (W / 2 - 260, 1120, W / 2 + 260, 1220), ORO, 50, p)
        txt(b, "COMENTA ABAJO", (ANTON, 62), W / 2, 1170, NEGRO, alfa=p, escala=pul, sombra=False)
        destello(b, 0.6 * (1 - prog(t, 0.25, 0.2)) if t > 0.25 else 0)


ESCENAS = {"gancho": esc_gancho, "contexto": esc_contexto, "marcador": esc_marcador,
           "intro_jugadas": esc_intro_jugadas, "jugada": esc_jugada, "jugador": esc_jugador,
           "nfc_norte": esc_nfc, "super_bowl": esc_super_bowl, "cierre": esc_cierre}


# ---------- subtitulos ----------
def preparar_subs(frases):
    """Reparte las palabras del texto en pantalla segun los tiempos de Whisper (voz real)."""
    trozos = []
    for f in frases:
        pal = f.get("palabras") or []
        palabras = f["texto"].split()
        if pal:
            t0, t1 = pal[0]["a"], pal[-1]["b"]
            # tiempo por fraccion de caracteres hablados
            hab = [(p["w"], p["a"], p["b"]) for p in pal]
            tot = sum(len(w) for w, _, _ in hab) or 1
            marcas, acc = [(0.0, t0)], 0
            for w, a, bb in hab:
                acc += len(w)
                marcas.append((acc / tot, bb))
        else:
            t0, t1 = 0, f["dur"]
            marcas = [(0.0, 0.0), (1.0, f["dur"])]

        def tiempo(fr):
            for (f0, a), (f1, bb) in zip(marcas, marcas[1:]):
                if fr <= f1:
                    return a + (bb - a) * ((fr - f0) / (f1 - f0) if f1 > f0 else 0)
            return marcas[-1][1]
        tot_d = sum(len(w) for w in palabras) or 1
        acc = 0
        tiempos = []
        for w in palabras:
            tiempos.append(f["inicio"] + tiempo(acc / tot_d))
            acc += len(w)
        # agrupar en bloques de <= 3 palabras / 20 caracteres
        grupo = []
        for k, w in enumerate(palabras):
            grupo.append((w, tiempos[k]))
            fin_frase = w[-1] in ".!?:,"
            if len(grupo) == 3 or sum(len(x) for x, _ in grupo) > 16 or fin_frase or k == len(palabras) - 1:
                trozos.append({"pal": grupo, "a": grupo[0][1]})
                grupo = []
    for i, tr in enumerate(trozos):
        tr["b"] = trozos[i + 1]["a"] if i + 1 < len(trozos) else tr["a"] + 2
    # no dejar un bloque en pantalla durante los silencios largos
    for f in frases:
        for tr in trozos:
            if f["inicio"] <= tr["a"] <= f["fin_voz"]:
                tr["b"] = min(tr["b"], f["fin_voz"] + 0.25)
    return trozos


def subtitulos(b, t, trozos):
    for tr in trozos:
        if tr["a"] <= t < tr["b"]:
            fnt = MONT(76)
            palabras = [w.upper() for w, _ in tr["pal"]]
            activa = max([i for i, (_, ta) in enumerate(tr["pal"]) if ta <= t] or [0])
            d0 = ImageDraw.Draw(b)
            anchos = [d0.textlength(w + " ", font=fnt) for w in palabras]
            total = sum(anchos) - d0.textlength(" ", font=fnt)
            esc = min(1.0, (W - 160) / total)
            pop = 1 + 0.12 * (1 - out_cubic(prog(t, tr["a"], 0.12)))
            capa = Image.new("RGBA", (int(total) + 60, 140), (0, 0, 0, 0))
            dc = ImageDraw.Draw(capa)
            x = 30
            for i, w in enumerate(palabras):
                if i == activa:
                    bb = dc.textbbox((x, 25), w, font=fnt)
                    dc.rounded_rectangle((bb[0] - 12, bb[1] - 10, bb[2] + 12, bb[3] + 12), 14, fill=AZUL + (255,))
                dc.text((x, 25), w, font=fnt, fill=BLANCO, stroke_width=7, stroke_fill=NEGRO)
                x += anchos[i]
            pegar(b, capa, W / 2, 1450, escala=esc * pop)
            break


# ---------- render ----------
ESTADO = {}


def init():
    frases, total = cargar()
    ESTADO.update(frases=frases, total=total, datos=cargar_datos(), subs=preparar_subs(frases))


def frame(t):
    frases, total, datos = ESTADO["frases"], ESTADO["total"], ESTADO["datos"]
    f = frases[0]
    for x in frases:
        if x["seg_ini"] <= t:
            f = x
    lt = t - (f["seg_ini"] if f["nueva_escena"] or f["escena"] != "nfc_norte" else f["seg_ini"])
    D = f["seg_fin"] - f["seg_ini"]
    b = fondo(t, 1.0)
    cabecera(b, t, total, datos)
    capa = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    ESCENAS[f["escena"]](capa, lt, D, f, datos)
    # entrada: zoom-punch
    if f["nueva_escena"] and lt < 0.25 and t > 0.1:
        e = 1 + 0.08 * (1 - out_cubic(lt / 0.25))
        capa = capa.resize((int(W * e), int(H * e)), Image.BILINEAR).crop(
            (int((W * e - W) / 2), int((H * e - H) / 2), int((W * e - W) / 2) + W, int((H * e - H) / 2) + H))
    b.alpha_composite(capa)
    # temblor de camara en impactos
    sacudida = 0
    for x in frases:
        imp = {"gancho": 0.4, "marcador": 0.3, "super_bowl": 1.9, "cierre": 0.25}.get(x["escena"])
        if imp is None or (x["escena"] == "cierre" and x.get("paso") != 2):
            continue
        if True:
            dt = t - (x["seg_ini"] + imp)
            if 0 <= dt < 0.4:
                sacudida = max(sacudida, 26 * (1 - dt / 0.4))
    if sacudida > 0:
        rnd = random.Random(int(t * 1000))
        dx, dy = rnd.uniform(-sacudida, sacudida), rnd.uniform(-sacudida, sacudida)
        b = b.transform(
            (W, H), Image.AFFINE, (1, 0, dx, 0, 1, dy), resample=Image.BILINEAR, fillcolor=NEGRO + (255,))
    # transicion: barrido diagonal azul
    if f["nueva_escena"] and t > 0.1 and lt < 0.3:
        k = lt / 0.3
        capa = Image.new("RGBA", (W, H), (0, 0, 0, 0))
        dd = ImageDraw.Draw(capa)
        xoff = lerp(-W * 0.2, W * 1.8, out_cubic(k)) - W
        dd.polygon([(xoff, 0), (xoff + 700, 0), (xoff + 300, H), (xoff - 400, H)], fill=AZUL + (235,))
        dd.polygon([(xoff + 700, 0), (xoff + 760, 0), (xoff + 360, H), (xoff + 300, H)], fill=PLATA_CL + (255,))
        b.alpha_composite(capa)
    subtitulos(b, t, ESTADO["subs"])
    b.alpha_composite(grano(int(t * FPS) % 4))
    return b.convert("RGB")


def render_tramo(args):
    i0, i1, salida = args
    init()
    p = subprocess.Popen(["ffmpeg", "-y", "-v", "error", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}",
                          "-r", str(FPS), "-i", "-", "-c:v", "libx264", "-preset", "medium", "-crf", "17",
                          "-pix_fmt", "yuv420p", str(salida)], stdin=subprocess.PIPE)
    for i in range(i0, i1):
        p.stdin.write(frame(i / FPS).tobytes())
    p.stdin.close()
    p.wait()
    return salida


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--frame", nargs=2, metavar=("SEG", "PNG"))
    ap.add_argument("--procesos", type=int, default=4)
    a = ap.parse_args()
    init()
    if a.frame:
        frame(float(a.frame[0])).save(a.frame[1])
        return
    n = int(ESTADO["total"] * FPS)
    out = RAIZ / "build" / "tramos"
    out.mkdir(parents=True, exist_ok=True)
    k = a.procesos
    cortes = [n * j // k for j in range(k + 1)]
    tareas = [(cortes[j], cortes[j + 1], out / f"t{j}.mp4") for j in range(k)]
    with Pool(k) as pool:
        partes = pool.map(render_tramo, tareas)
    lista = out / "lista.txt"
    lista.write_text("".join(f"file '{x}'\n" for x in partes))
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-f", "concat", "-safe", "0", "-i", str(lista), "-c", "copy",
                    str(RAIZ / "build" / "video_mudo.mp4")], check=True)
    print("video:", RAIZ / "build" / "video_mudo.mp4", f"{n} frames")


if __name__ == "__main__":
    sys.exit(main())
