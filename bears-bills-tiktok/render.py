"""Video TikTok 1080x1920 · Bears en Buffalo (19 dic 2026).

Uso:  python render.py [--voz RUTA_voz.mp3] [--frases DIR_frases] [--salida video.mp4] [--preview 12.5]
Los datos del partido salen de datos_partido.json (null = 'POR CONFIRMAR').
"""
import argparse
import json
import math
import os
import random
import subprocess
from multiprocessing import Pool
from pathlib import Path

import numpy as np
from PIL import Image, ImageChops, ImageDraw, ImageFilter, ImageFont

AQUI = Path(__file__).parent
W, H, FPS, DUR = 1080, 1920, 30, 62.0

NAVY = (11, 22, 42)
NAVY2 = (20, 38, 70)
ORANGE = (232, 82, 20)
ORANGE2 = (255, 140, 40)
ICE = (190, 236, 255)
ICE2 = (120, 200, 235)
WHITE = (255, 255, 255)
GOLD = (245, 190, 60)
BUF_BLUE = (0, 51, 141)
BUF_RED = (198, 12, 48)
DET = (0, 118, 182)
MIN = (79, 38, 131)

# Texto que se ve en pantalla (subtítulos) — mismo orden que guion_tiempos.txt
SUBS = [
    "El Soldado del Invierno acaba de perder en su propia casa... contra el Hombre de Hielo.",
    "Los Chicago Bears llegaron a uno de los estadios más complicados de la NFL y consiguieron algo impresionante.",
    "Su novena victoria consecutiva.",
    "Buffalo llegaba como líder de la conferencia americana.",
    "Pero Chicago acaba de demostrar que también puede derrotar a los grandes fuera de casa.",
    "Con doce victorias y solamente dos derrotas, los Bears acaban de asegurar oficialmente su lugar en los playoffs.",
    "Y mientras Detroit y Minnesota tendrán que enfrentarse mañana,",
    "Chicago podrá observar tranquilamente cómo uno de sus dos perseguidores pierde terreno, salvo que terminen empatados.",
    "Nueve victorias consecutivas, clasificación asegurada y una victoria en Buffalo.",
    "Ahora la pregunta es... ¿estamos viendo al próximo campeón del Super Bowl?",
]
DESTACAR = {"BEARS", "CHICAGO", "NOVENA", "NUEVE", "PLAYOFFS", "DOCE", "CAMPEÓN", "SUPER", "BOWL?", "HIELO.",
            "INVIERNO", "BUFFALO.", "ASEGURADA", "IMPRESIONANTE."}

# ------------------------------------------------------------------ utilidades


def F(nombre, size):
    rutas = {"anton": "Anton-Regular.ttf", "bebas": "BebasNeue-Regular.ttf", "oswald": "Oswald%5Bwght%5D.ttf"}
    f = ImageFont.truetype(str(AQUI / "fuentes" / rutas[nombre]), size)
    if nombre == "oswald":
        try:
            f.set_variation_by_name("Bold")
        except Exception:
            pass
    return f


def clamp(x, a=0.0, b=1.0):
    return max(a, min(b, x))


def prog(t, t0, t1):
    return clamp((t - t0) / (t1 - t0))


def ease_out(x):
    return 1 - (1 - x) ** 3


def ease_in_out(x):
    return 4 * x ** 3 if x < 0.5 else 1 - (-2 * x + 2) ** 3 / 2


def back_out(x, s=1.7):
    x -= 1
    return x * x * ((s + 1) * x + s) + 1


def rgba(c, a):
    return (c[0], c[1], c[2], int(clamp(a) * 255))


def texto(draw, xy, s, font, fill, anchor="mm", stroke=0, stroke_fill=(0, 0, 0)):
    draw.text(xy, s, font=font, fill=fill, anchor=anchor, stroke_width=stroke, stroke_fill=stroke_fill)


def pegar(base, img, cx, cy, escala=1.0, alpha=1.0, rot=0.0):
    """alpha_composite de un RGBA centrado en (cx, cy)."""
    if alpha <= 0.01 or escala <= 0.01:
        return
    if escala != 1.0:
        img = img.resize((max(1, int(img.width * escala)), max(1, int(img.height * escala))), Image.BILINEAR)
    if rot:
        img = img.rotate(rot, resample=Image.BILINEAR, expand=True)
    if alpha < 1.0:
        a = img.getchannel("A").point(lambda v: int(v * alpha))
        img = img.copy()
        img.putalpha(a)
    x, y = int(cx - img.width / 2), int(cy - img.height / 2)
    if x >= base.width or y >= base.height or x + img.width <= 0 or y + img.height <= 0:
        return
    base.alpha_composite(img, (max(0, x), max(0, y)), (max(0, -x), max(0, -y)))


def con_brillo(img, color, radio, fuerza=1.0):
    """Añade halo de color detrás de un RGBA."""
    pad = radio * 2
    lienzo = Image.new("RGBA", (img.width + 2 * pad, img.height + 2 * pad), (0, 0, 0, 0))
    a = Image.new("L", lienzo.size, 0)
    a.paste(img.getchannel("A"), (pad, pad))
    a = a.filter(ImageFilter.GaussianBlur(radio)).point(lambda v: min(255, int(v * fuerza)))
    halo = Image.new("RGBA", lienzo.size, color + (255,))
    halo.putalpha(a)
    lienzo.alpha_composite(halo)
    lienzo.alpha_composite(img, (pad, pad))
    return lienzo


def gradiente_v(w, h, c1, c2):
    t = np.linspace(0, 1, h)[:, None, None]
    arr = (np.array(c1)[None, None, :] * (1 - t) + np.array(c2)[None, None, :] * t)
    return np.repeat(arr, w, axis=1).astype(np.uint8)


def relleno_mascara(mask, arr_rgb):
    img = Image.fromarray(arr_rgb, "RGB").convert("RGBA")
    img.putalpha(mask)
    return img


# ------------------------------------------------------------------ recursos


def hacer_oso(boca_abierta):
    S = 2
    w, h = 1000 * S, 1050 * S
    im = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    k = lambda *v: [x * S for x in v]
    piel, piel2, morro = (24, 30, 52), (40, 50, 82), (58, 66, 96)
    # orejas
    for cx in (230, 770):
        d.ellipse(k(cx - 125, 110, cx + 125, 360), fill=piel)
        d.ellipse(k(cx - 70, 165, cx + 70, 310), fill=(70, 45, 40))
    # cabeza + mejillas
    d.ellipse(k(120, 170, 880, 900), fill=piel)
    d.ellipse(k(80, 430, 420, 860), fill=piel)
    d.ellipse(k(580, 430, 920, 860), fill=piel)
    d.ellipse(k(200, 230, 800, 650), fill=piel2)
    if boca_abierta:
        d.ellipse(k(300, 560, 700, 1030), fill=piel)  # mandíbula
    # morro
    d.ellipse(k(300, 520, 700, 820), fill=morro)
    # boca
    if boca_abierta:
        d.ellipse(k(340, 700, 660, 1000), fill=(90, 10, 18))
        d.ellipse(k(400, 850, 600, 990), fill=(170, 40, 60))  # lengua
        for x in (360, 600):  # colmillos superiores
            d.polygon(k(x, 720, x + 45, 720, x + 22, 830), fill=(245, 245, 235))
        for x in (380, 580):  # inferiores
            d.polygon(k(x, 985, x + 40, 985, x + 20, 900), fill=(245, 245, 235))
    else:
        d.line(k(500, 690, 500, 760), fill=(10, 10, 18), width=10 * S)
        d.arc(k(400, 700, 500, 790), 20, 160, fill=(10, 10, 18), width=10 * S)
        d.arc(k(500, 700, 600, 790), 20, 160, fill=(10, 10, 18), width=10 * S)
    # nariz
    d.ellipse(k(415, 560, 585, 680), fill=(6, 6, 12))
    d.ellipse(k(450, 575, 500, 605), fill=(90, 100, 130))
    # ojos furiosos
    for sx, ex in ((1, 345), (-1, 655)):
        d.polygon(k(ex - 70 * sx, 410, ex + 70 * sx, 450, ex + 55 * sx, 500, ex - 60 * sx, 470), fill=ORANGE2)
        d.ellipse(k(ex - 18, 440, ex + 18, 482), fill=(255, 245, 200))
        # ceja
        d.polygon(k(ex - 95 * sx, 360, ex + 90 * sx, 420, ex + 85 * sx, 445, ex - 95 * sx, 395), fill=(8, 10, 20))
    im = im.resize((w // S, h // S), Image.LANCZOS)
    return con_brillo(im, ORANGE, 28, 1.6)


def hacer_casco(concha, franja, rejilla, escarcha=False, mirando=1):
    S = 2
    w, h = 1300 * S, 1000 * S
    im = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    k = lambda *v: [x * S for x in v]
    m = Image.new("L", (w, h), 0)
    dm = ImageDraw.Draw(m)
    dm.ellipse(k(80, 60, 1040, 980), fill=255)
    dm.rectangle(k(0, 800, 640, 1000), fill=0)          # corte inferior trasero
    dm.polygon(k(640, 800, 880, 800, 980, 940, 640, 940), fill=255)  # protector mandíbula
    dm.rectangle(k(0, 940, 1300, 1000), fill=0)
    brillo = gradiente_v(w, h, tuple(min(255, c + 70) for c in concha), tuple(max(0, c - 40) for c in concha))
    im.alpha_composite(relleno_mascara(m, brillo))
    # reflejo
    ref = Image.new("L", (w, h), 0)
    ImageDraw.Draw(ref).ellipse(k(250, 140, 700, 380), fill=70)
    ref = ImageChops.multiply(ref.filter(ImageFilter.GaussianBlur(30 * S)), m)
    im.alpha_composite(Image.merge("RGBA", (Image.new("L", (w, h), 255),) * 3 + (ref,)))
    # franja central
    d.arc(k(100, 80, 1020, 960), 200, 300, fill=franja, width=48 * S)
    d.arc(k(130, 110, 990, 930), 200, 300, fill=WHITE, width=12 * S)
    # oreja
    d.ellipse(k(560, 560, 640, 640), fill=(10, 10, 20))
    # rejilla
    gw = 26 * S
    for a, b in [((930, 470), (1250, 500)), ((960, 680), (1250, 690)), ((900, 860), (1250, 860)),
                 ((1240, 480), (1240, 880)), ((1110, 490), (1110, 870)), ((860, 470), (940, 860)), ((800, 500), (960, 470))]:
        d.line(k(*a, *b), fill=rejilla, width=gw)
    if escarcha:
        rng = np.random.default_rng(3)
        ruido = (rng.random((h // 4, w // 4)) ** 6 * 255).astype(np.uint8)
        ruido = Image.fromarray(ruido).resize((w, h), Image.BILINEAR).filter(ImageFilter.GaussianBlur(2))
        capa = Image.new("RGBA", (w, h), (225, 245, 255, 0))
        capa.putalpha(ImageChops.multiply(ImageChops.add(ruido.point(lambda v: v // 3), Image.new("L", (w, h), 45)), m))
        im.alpha_composite(capa)
        # carámbanos
        rr = random.Random(5)
        for x in range(120, 1000, 38):
            y0 = 760 if x < 640 else 930
            if x < 640 and math.hypot(x - 560, y0 - 520) > 470:
                continue
            L = rr.randint(40, 140)
            d.polygon(k(x - 14, y0 - 10, x + 14, y0 - 10, x + rr.randint(-4, 4), y0 + L), fill=(215, 240, 255, 235))
        cont = m.filter(ImageFilter.FIND_EDGES).filter(ImageFilter.MaxFilter(9))
        borde = Image.new("RGBA", (w, h), (235, 250, 255, 0))
        borde.putalpha(cont)
        im.alpha_composite(borde)
    im = im.resize((w // S, h // S), Image.LANCZOS)
    if mirando < 0:
        im = im.transpose(Image.FLIP_LEFT_RIGHT)
    return im


def hacer_trofeo():
    S = 2
    w, h = 560 * S, 1120 * S
    m = Image.new("L", (w, h), 0)
    d = ImageDraw.Draw(m)
    k = lambda *v: [x * S for x in v]
    # balón inclinado
    balon = Image.new("L", (w, h), 0)
    ImageDraw.Draw(balon).ellipse(k(110, 40, 450, 250), fill=255)
    balon = balon.rotate(28, center=(280 * S, 150 * S), resample=Image.BICUBIC)
    m = ImageChops.lighter(m, balon)
    d = ImageDraw.Draw(m)
    d.polygon(k(250, 250, 310, 250, 340, 820, 220, 820), fill=255)  # columna
    d.polygon(k(200, 820, 360, 820, 420, 900, 140, 900), fill=255)
    d.rectangle(k(120, 900, 440, 1100), fill=255)                      # base
    x = np.linspace(0, 1, w)[None, :]
    plata = 150 + 95 * np.exp(-((x - 0.38) ** 2) / 0.006) - 60 * x
    plata = np.clip(np.repeat(plata, h, axis=0), 0, 255)
    arr = np.stack([plata, plata + 5, plata + 12], -1).clip(0, 255).astype(np.uint8)
    base_azul = np.array([20, 28, 48], np.uint8)
    arr[int(900 * S):, :, :] = (arr[int(900 * S):, :, :] * 0.25 + base_azul * 0.75).astype(np.uint8)
    im = relleno_mascara(m, arr)
    dd = ImageDraw.Draw(im)
    dd.line(k(300, 115, 250, 190), fill=(90, 95, 110), width=6 * S)
    for i in range(5):
        cx, cy = 300 - 10 * i, 125 + 15 * i
        dd.line(k(cx - 18, cy - 8, cx + 14, cy + 10), fill=(90, 95, 110), width=4 * S)
    dd.text((280 * S, 1000 * S), "CAMPEÓN", font=F("bebas", 70 * S), fill=GOLD, anchor="mm")
    im = im.resize((w // S, h // S), Image.LANCZOS)
    return con_brillo(im, ICE, 30, 1.2)


def hacer_boleto():
    S = 2
    w, h = 900 * S, 440 * S
    k = lambda *v: [x * S for x in v]
    m = Image.new("L", (w, h), 0)
    d = ImageDraw.Draw(m)
    d.rounded_rectangle(k(0, 0, 900, 440), 40 * S, fill=255)
    for cy in (220,):
        d.ellipse(k(-50, cy - 50, 50, cy + 50), fill=0)
        d.ellipse(k(850, cy - 50, 950, cy + 50), fill=0)
    x = np.linspace(0, 1, w)[None, :]
    y = np.linspace(0, 1, h)[:, None]
    g = 0.75 + 0.25 * np.sin(x * 9 + y * 4)
    arr = np.stack([255 * g, 196 * g, 70 * g], -1).clip(0, 255).astype(np.uint8)
    im = relleno_mascara(m, arr)
    d = ImageDraw.Draw(im)
    d.rounded_rectangle(k(22, 22, 878, 418), 28 * S, outline=(120, 70, 10), width=5 * S)
    for yy in range(40, 420, 28):
        d.line(k(650, yy, 650, yy + 14), fill=(120, 70, 10), width=4 * S)
    d.text(k(340, 120), "PASE OFICIAL", font=F("bebas", 64 * S), fill=(90, 50, 5), anchor="mm")
    d.text(k(340, 230), "PLAYOFFS", font=F("anton", 130 * S), fill=NAVY, anchor="mm")
    d.text(k(340, 340), "NFC · TEMPORADA 2026", font=F("bebas", 56 * S), fill=(90, 50, 5), anchor="mm")
    d.text(k(775, 220), "CHI", font=F("anton", 96 * S), fill=ORANGE, anchor="mm")
    im = im.resize((w // S, h // S), Image.LANCZOS)
    return im


def hacer_candado(abierto):
    S = 2
    w, h = 260 * S, 340 * S
    im = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    k = lambda *v: [x * S for x in v]
    dy = -60 if abierto else 0
    d.arc(k(55, 20 + dy, 205, 190 + dy), 180, 360, fill=(190, 200, 215), width=30 * S)
    d.line(k(70, 105 + dy, 70, 160 + (0 if not abierto else -30)), fill=(190, 200, 215), width=30 * S)
    d.line(k(190, 105 + dy, 190, 160), fill=(190, 200, 215), width=30 * S)
    d.rounded_rectangle(k(20, 150, 240, 330), 26 * S, fill=(70, 80, 100), outline=(200, 210, 225), width=6 * S)
    d.ellipse(k(110, 200, 150, 240), fill=(10, 12, 20))
    d.rectangle(k(122, 230, 138, 285), fill=(10, 12, 20))
    return im.resize((w // S, h // S), Image.LANCZOS)


def hacer_muro_hielo():
    rng = np.random.default_rng(11)
    base = gradiente_v(W, H, (205, 240, 255), (90, 170, 215)).astype(np.float32)
    ruido = rng.random((H // 16, W // 16)).astype(np.float32)
    ruido = np.array(Image.fromarray((ruido * 255).astype(np.uint8)).resize((W, H), Image.BICUBIC)
                     .filter(ImageFilter.GaussianBlur(14)), np.float32) / 255
    vetas = np.array(Image.fromarray((rng.random((H // 3, W // 40)) * 255).astype(np.uint8))
                     .resize((W, H), Image.BICUBIC).filter(ImageFilter.GaussianBlur(3)), np.float32) / 255
    arr = base * (0.75 + 0.35 * ruido[..., None]) + 40 * (vetas[..., None] - 0.5)
    return Image.fromarray(arr.clip(0, 255).astype(np.uint8), "RGB")


def hacer_grietas(cx, cy, n=16, seed=4):
    rr = random.Random(seed)
    lineas = []

    def rama(x, y, ang, largo, grosor, nivel):
        pts = [(x, y)]
        pasos = int(largo / 30)
        for _ in range(pasos):
            ang += rr.uniform(-0.35, 0.35)
            x += math.cos(ang) * 30
            y += math.sin(ang) * 30
            pts.append((x, y))
            if nivel < 2 and rr.random() < 0.12:
                rama(x, y, ang + rr.choice([-1, 1]) * rr.uniform(0.5, 1.1), largo * 0.45, grosor * 0.6, nivel + 1)
        lineas.append((pts, grosor, nivel))

    for i in range(n):
        rama(cx, cy, i / n * 2 * math.pi + rr.uniform(-0.2, 0.2), rr.uniform(700, 1500), 9, 0)
    return lineas


def hacer_fragmentos(cx, cy, seed=8):
    rr = random.Random(seed)
    cols, filas = 7, 12
    pts = [[(c * W / (cols - 1) + (rr.uniform(-55, 55) if 0 < c < cols - 1 else 0),
             f * H / (filas - 1) + (rr.uniform(-55, 55) if 0 < f < filas - 1 else 0))
            for c in range(cols)] for f in range(filas)]
    tris = []
    for f in range(filas - 1):
        for c in range(cols - 1):
            a, b, cc, dd = pts[f][c], pts[f][c + 1], pts[f + 1][c], pts[f + 1][c + 1]
            for tri in ((a, b, dd), (a, dd, cc)) if rr.random() < 0.5 else ((a, b, cc), (b, dd, cc)):
                mx = sum(p[0] for p in tri) / 3
                my = sum(p[1] for p in tri) / 3
                dx, dy = mx - cx, my - cy
                dist = math.hypot(dx, dy) + 1
                tris.append(dict(pts=tri, c=(mx, my), dir=(dx / dist, dy / dist), v=rr.uniform(500, 1400),
                                 spin=rr.uniform(-300, 300), tono=rr.uniform(0.75, 1.1)))
    return tris


# ------------------------------------------------------------------ estado global (por proceso)
R = {}


def cargar_recursos(datos, tiempos_frases):
    R["datos"] = datos
    R["frases"] = tiempos_frases
    R["fondo"] = Image.fromarray(gradiente_v(W, H, (6, 12, 26), (16, 32, 60)), "RGB").convert("RGBA")
    yy, xx = np.mgrid[0:H, 0:W]
    r = np.hypot((xx - W / 2) / (W * 0.62), (yy - H / 2) / (H * 0.6))
    vig = (np.clip(r - 0.55, 0, 1) ** 1.4 * 255 * 0.95).clip(0, 255).astype(np.uint8)
    R["vineta"] = Image.merge("RGBA", (Image.new("L", (W, H), 0),) * 3 + (Image.fromarray(vig),))
    R["oso"] = hacer_oso(False)
    R["oso_ruge"] = hacer_oso(True)
    R["casco_buf"] = hacer_casco(BUF_BLUE, BUF_RED, (235, 235, 240), escarcha=True, mirando=-1)
    R["casco_chi"] = hacer_casco(NAVY2, ORANGE, (120, 125, 135))
    R["trofeo"] = hacer_trofeo()
    R["boleto"] = hacer_boleto()
    R["candado"] = hacer_candado(False)
    R["candado_ab"] = hacer_candado(True)
    R["muro"] = hacer_muro_hielo().convert("RGBA")
    R["grietas"] = hacer_grietas(540, 820)
    R["frag"] = hacer_fragmentos(540, 820)
    rr = random.Random(1)
    R["nieve"] = [(rr.uniform(0, W), rr.uniform(0, H), rr.uniform(30, 160), rr.uniform(1.5, 5.5), rr.uniform(0, 6.28))
                  for _ in range(170)]
    R["subs"] = trocear_subs(tiempos_frases)
    g = Image.new("RGBA", (800, 600), (0, 0, 0, 0))
    ImageDraw.Draw(g).ellipse((200, 150, 600, 450), fill=ORANGE2 + (200,))
    R["resplandor"] = g.filter(ImageFilter.GaussianBlur(70))
    # rayos dorados para el boleto
    rayos = Image.new("RGBA", (1400, 1400), (0, 0, 0, 0))
    d = ImageDraw.Draw(rayos)
    for i in range(18):
        a = i / 18 * 2 * math.pi
        a2 = a + 0.09
        d.polygon([(700, 700), (700 + 900 * math.cos(a), 700 + 900 * math.sin(a)),
                   (700 + 900 * math.cos(a2), 700 + 900 * math.sin(a2))], fill=GOLD + (60,))
    R["rayos"] = rayos.filter(ImageFilter.GaussianBlur(6))
    R["fuentes"] = {k: F(*k) for k in [("anton", 520), ("anton", 300), ("anton", 220), ("anton", 160), ("anton", 120),
                                        ("anton", 90), ("bebas", 110), ("bebas", 80), ("bebas", 64), ("bebas", 54),
                                        ("bebas", 46), ("oswald", 66), ("oswald", 40), ("oswald", 34)]}


def f(nombre, size):
    return R["fuentes"][(nombre, size)]


def trocear_subs(tiempos):
    """Divide cada frase en bloques de pocas palabras repartidos por su duración."""
    out = []
    for (t0, dur), frase in zip(tiempos, SUBS):
        palabras = frase.upper().split()
        bloques, act = [], []
        for p in palabras:
            if act and len(" ".join(act + [p])) > 20:
                bloques.append(act)
                act = []
            act.append(p)
        if act:
            bloques.append(act)
        total = sum(len(" ".join(b)) + 4 for b in bloques)
        t = t0
        for b in bloques:
            d = dur * (len(" ".join(b)) + 4) / total
            out.append((t, t + d, b))
            t += d
    return out


# ------------------------------------------------------------------ capas comunes


def dibujar_nieve(capa, t, intensidad=1.0):
    d = ImageDraw.Draw(capa)
    for (x0, y0, v, s, ph) in R["nieve"]:
        y = (y0 + v * t) % H
        x = (x0 + 25 * math.sin(t * 0.8 + ph)) % W
        a = int(150 * intensidad * (0.5 + 0.5 * s / 5.5))
        d.ellipse((x - s, y - s, x + s, y + s), fill=(220, 245, 255, a))


def dibujar_subs(capa, t):
    d = ImageDraw.Draw(capa)
    for (t0, t1, bloque) in R["subs"]:
        if t0 <= t < t1:
            p = prog(t, t0, t0 + 0.12)
            fnt = f("oswald", 66)
            y = 1545 - 20 * (1 - p)
            # medir palabras y colorear las destacadas
            anchos = [d.textlength(w + " ", font=fnt) for w in bloque]
            x = W / 2 - sum(anchos) / 2
            for w, aw in zip(bloque, anchos):
                col = ORANGE2 if w.strip(",.¿?") in DESTACAR or w in DESTACAR else WHITE
                d.text((x, y), w, font=fnt, fill=col + (int(255 * p),), anchor="lm", stroke_width=7,
                       stroke_fill=(0, 0, 0, int(230 * p)))
                x += aw
            break


def flash(capa, t, momentos, color=WHITE, dur=0.35, fuerza=0.85):
    for m in momentos:
        if m <= t < m + dur:
            a = fuerza * (1 - (t - m) / dur) ** 2
            capa.alpha_composite(Image.new("RGBA", (W, H), rgba(color, a)))


def sacudida(t, momentos, amp=26, dur=0.45):
    dx = dy = 0.0
    for m in momentos:
        if m <= t < m + dur:
            k = (1 - (t - m) / dur) ** 2
            dx += amp * k * math.sin(t * 91)
            dy += amp * k * math.cos(t * 77)
    return int(dx), int(dy)


def titulo_escena(d, t, t0, s, y=250, color=ICE):
    p = ease_out(prog(t, t0, t0 + 0.5))
    if p <= 0:
        return
    fnt = f("bebas", 80)
    ancho = d.textlength(s, font=fnt)
    d.rectangle((W / 2 - ancho / 2 - 30, y - 50, W / 2 - ancho / 2 - 30 + (ancho + 60) * p, y + 50), fill=NAVY2 + (230,))
    d.rectangle((W / 2 - ancho / 2 - 30, y + 44, W / 2 - ancho / 2 - 30 + (ancho + 60) * p, y + 52), fill=ORANGE)
    texto(d, (W / 2, y + 4), s, fnt, color + (int(255 * p),))


# ------------------------------------------------------------------ escenas


def escena1(img, t):
    d = ImageDraw.Draw(img)
    # oso detrás del muro
    p_oso = ease_out(prog(t, 1.15, 2.0))
    if t > 1.0:
        esc = 0.75 + 0.3 * p_oso - 0.04 * prog(t, 2.6, 5)
        y = 700 - 120 * prog(t, 2.6, 3.4)
        pegar(img, R["oso"], 540, y, esc, alpha=1.0 - 0.45 * prog(t, 2.6, 3.4))
    # casco de Buffalo con escarcha
    if t > 2.4:
        p = ease_out(prog(t, 2.4, 3.1))
        x = 540 + 500 * (1 - p)
        pegar(img, R["casco_buf"], x, 1130, 0.62 + 0.05 * prog(t, 3.1, 5), alpha=p, rot=-6)
        d = ImageDraw.Draw(img)
        texto(d, (540, 1430), "BUFFALO · EN CASA", f("bebas", 64), ICE + (int(255 * p),))
        # aliento helado alrededor
        dibujar_nieve(img, t * 1.6, 0.6 * p)
    # muro de hielo
    if t < 1.3:
        muro = R["muro"].copy()
        dm = ImageDraw.Draw(muro)
        frac = ease_out(prog(t, 0.35, 1.25))
        for pts, grosor, nivel in R["grietas"]:
            n = max(2, int(len(pts) * clamp(frac * (1.6 - 0.4 * nivel))))
            dm.line(pts[:n], fill=(255, 255, 255, 230), width=max(2, int(grosor)))
            dm.line(pts[:n], fill=(40, 90, 130, 140), width=max(1, int(grosor / 3)))
        img.alpha_composite(muro)
        if t > 0.45:  # brillo naranja de los ojos asomando por las grietas
            p = prog(t, 0.45, 1.3)
            pegar(img, R["resplandor"], 540, 820, 0.5 + 0.8 * p, alpha=0.9 * p)
    elif t < 3.2:
        s = t - 1.3
        capa = Image.new("RGBA", (W, H), (0, 0, 0, 0))
        dc = ImageDraw.Draw(capa)
        a = clamp(1 - s / 1.7)
        for fr in R["frag"]:
            cx = fr["c"][0] + fr["dir"][0] * fr["v"] * s * (1 + s)
            cy = fr["c"][1] + fr["dir"][1] * fr["v"] * s * (1 + s) + 600 * s * s
            esc = 1 + 1.2 * s
            ang = math.radians(fr["spin"] * s)
            pts = []
            for (px, py) in fr["pts"]:
                vx, vy = (px - fr["c"][0]) * esc, (py - fr["c"][1]) * esc
                pts.append((cx + vx * math.cos(ang) - vy * math.sin(ang), cy + vx * math.sin(ang) + vy * math.cos(ang)))
            col = tuple(int(clamp(c * fr["tono"] / 255) * 255) for c in ICE)
            dc.polygon(pts, fill=col + (int(220 * a),), outline=(255, 255, 255, int(255 * a)))
        img.alpha_composite(capa)


def escena2(img, t):
    d = ImageDraw.Draw(img)
    titulo_escena(d, t, 5.2, "RACHA DE LOS BEARS", 330)
    marcas = [5.7 + i * 0.66 for i in range(9)]
    n = sum(1 for m in marcas if t >= m)
    ult = marcas[n - 1] if n else 5.0
    pulso = 1 + 0.28 * (1 - ease_out(prog(t, ult, ult + 0.3))) if n else 1
    if n:
        s = str(n)
        fnt = f("anton", 520)
        num = Image.new("RGBA", (700, 760), (0, 0, 0, 0))
        dn = ImageDraw.Draw(num)
        dn.text((350, 380), s, font=fnt, fill=ORANGE if n < 9 else ORANGE2, anchor="mm", stroke_width=10, stroke_fill=WHITE)
        if n == 9:
            num = con_brillo(num, ORANGE, 40, 1.4 + 0.6 * math.sin(t * 6))
        pegar(img, num, 540, 800, pulso)
        d = ImageDraw.Draw(img)
    texto(d, (540, 1180), "VICTORIAS CONSECUTIVAS", f("bebas", 80), WHITE + (int(255 * prog(t, 5.5, 6)),))
    # casillas
    for i in range(9):
        x = 540 + (i - 4) * 104
        on = t >= marcas[i]
        col = ORANGE if on else (40, 60, 95)
        e = 1 + 0.25 * (1 - ease_out(prog(t, marcas[i], marcas[i] + 0.25))) if on else 1
        r = 40 * e
        d.regular_polygon((x, 1290, r), 6, rotation=30, fill=col + (255,), outline=ICE + (200,))
    if t > 11.0:
        p = back_out(prog(t, 11.0, 11.5))
        fnt = f("anton", 90)
        etiqueta = Image.new("RGBA", (900, 170), (0, 0, 0, 0))
        de = ImageDraw.Draw(etiqueta)
        de.rounded_rectangle((40, 20, 860, 150), 20, fill=ICE + (240,))
        de.text((450, 88), "¡NOVENA SEGUIDA!", font=fnt, fill=NAVY, anchor="mm")
        pegar(img, etiqueta, 540, 1405, max(0.01, p), rot=-3)


def tablero(equipo, marcador, color, acento, gana):
    t = Image.new("RGBA", (440, 600), (0, 0, 0, 0))
    d = ImageDraw.Draw(t)
    d.rounded_rectangle((0, 0, 440, 600), 30, fill=color + (245,), outline=(acento if gana else ICE) + (255,),
                        width=10 if gana else 4)
    d.rectangle((0, 0, 440, 120), fill=acento + (255,))
    d.text((220, 62), equipo, font=f("anton", 90), fill=WHITE, anchor="mm")
    d.text((220, 360), marcador, font=f("anton", 300), fill=WHITE, anchor="mm", stroke_width=6, stroke_fill=NAVY)
    return t


def perspectiva(img, lado):
    """Inclina el tablero como si se miraran entre sí (lado=-1 izquierda, 1 derecha)."""
    w, h = img.size
    enc = 70
    if lado < 0:  # borde interior (derecho) más alto
        quad = (0, enc, 0, h - enc, w, h, w, 0)
    else:
        quad = (0, 0, 0, h, w, h - enc, w, enc)
    # Image.transform QUAD: mapea el cuadrilátero de origen al rectángulo de destino → invertimos
    return img.transform((w, h), Image.QUAD, quad_inverso(quad, w, h), Image.BILINEAR)


def quad_inverso(quad, w, h):
    # Aproximación: usar transform con la "forma" deseada mediante coeficientes de perspectiva
    return (0, 0, 0, h, w, h, w, 0) if quad is None else _quad_src(quad, w, h)


def _quad_src(quad, w, h):
    # Para que el contenido rectangular se vea como `quad` hay que muestrear fuera del rectángulo en los bordes
    # comprimidos; invertimos el desplazamiento de cada esquina.
    ul, ll, lr, ur = (quad[0], quad[1]), (quad[2], quad[3]), (quad[4], quad[5]), (quad[6], quad[7])
    rect = [(0, 0), (0, h), (w, h), (w, 0)]
    out = []
    for (qx, qy), (rx, ry) in zip((ul, ll, lr, ur), rect):
        fy = (ry - qy) * (h / (h - 2 * 70))
        out += [rx, ry + fy]
    return tuple(out)


def escena3(img, t):
    datos = R["datos"]
    d = ImageDraw.Draw(img)
    titulo_escena(d, t, 15.1, "RESULTADO FINAL · HIGHMARK STADIUM", 250)
    mc, mb = datos.get("marcador_chi"), datos.get("marcador_buf")
    conocido = mc is not None and mb is not None
    p_roll = ease_out(prog(t, 16.2, 19.3))
    s_chi = str(int(round(mc * p_roll))) if conocido else "--"
    s_buf = str(int(round(mb * p_roll))) if conocido else "--"
    gana_chi = conocido and mc > mb and t > 19.5
    pi = ease_out(prog(t, 15.0, 15.8))
    tb = perspectiva(tablero("BUF", s_buf, (14, 40, 100), BUF_BLUE, False), -1)
    tc = perspectiva(tablero("CHI", s_chi, NAVY2, ORANGE, gana_chi), 1)
    if gana_chi:
        tc = con_brillo(tc, ORANGE, 30, 1.2 + 0.4 * math.sin(t * 5))
    pegar(img, tb, 270 - 600 * (1 - pi), 660, 1.0)
    pegar(img, tc, 810 + 600 * (1 - pi), 660, 1.0)
    d = ImageDraw.Draw(img)
    texto(d, (540, 660), "VS", f("anton", 120), ICE + (int(255 * pi),), stroke=6, stroke_fill=NAVY)
    if t > 19.5:
        p = back_out(prog(t, 19.5, 19.9))
        sello = Image.new("RGBA", (560 if conocido else 760, 160), (0, 0, 0, 0))
        ds = ImageDraw.Draw(sello)
        ds.rounded_rectangle((10, 10, sello.width - 10, 150), 20, outline=ORANGE2, width=10, fill=(0, 0, 0, 120))
        ds.text((sello.width // 2, 82), "FINAL" if conocido else "MARCADOR POR CONFIRMAR", font=f("anton", 90) if conocido else f("bebas", 64),
                fill=ORANGE2, anchor="mm")
        pegar(img, sello, 540, 990, max(0.01, 2.2 - 1.2 * p), alpha=clamp(p), rot=-8)
    # estadísticas + jugada decisiva
    if t > 21.6:
        d = ImageDraw.Draw(img)
        y0 = 1110
        texto(d, (190, y0), "CHI", f("bebas", 54), ORANGE2 + (int(255 * prog(t, 21.6, 22)),))
        texto(d, (890, y0), "BUF", f("bebas", 54), ICE + (int(255 * prog(t, 21.6, 22)),))
        for i, st in enumerate(datos.get("estadisticas", [])[:3]):
            p = ease_out(prog(t, 21.8 + 0.3 * i, 22.3 + 0.3 * i))
            y = y0 + 70 + i * 72
            d.rounded_rectangle((90 + 40 * (1 - p), y - 30, 990 - 40 * (1 - p), y + 30), 14, fill=NAVY2 + (int(220 * p),))
            texto(d, (540, y), st["etiqueta"], f("bebas", 46), WHITE + (int(255 * p),))
            texto(d, (190, y), "—" if st.get("chi") is None else str(st["chi"]), f("bebas", 54), ORANGE2 + (int(255 * p),))
            texto(d, (890, y), "—" if st.get("buf") is None else str(st["buf"]), f("bebas", 54), ICE + (int(255 * p),))
    if t > 23.6:
        p = ease_out(prog(t, 23.6, 24.1))
        jd = R["datos"].get("jugada_decisiva") or "Por confirmar con el box score oficial"
        d.rounded_rectangle((70, 1350 - 10 * (1 - p), 1010, 1465), 18, fill=ORANGE + (int(235 * p),))
        texto(d, (540, 1378), "JUGADA DECISIVA", f("bebas", 46), NAVY + (int(255 * p),))
        lineas = partir(jd, f("oswald", 34), 900, d)[:2]
        for i, l in enumerate(lineas):
            texto(d, (540, 1418 + 36 * i - (18 if len(lineas) > 1 else 0) + 8), l, f("oswald", 34), WHITE + (int(255 * p),))


def partir(s, fnt, ancho, d):
    out, act = [], ""
    for w in s.split():
        if d.textlength((act + " " + w).strip(), font=fnt) > ancho and act:
            out.append(act)
            act = w
        else:
            act = (act + " " + w).strip()
    return out + ([act] if act else [])


def escena4(img, t):
    d = ImageDraw.Draw(img)
    p_rec = ease_out(prog(t, 27.4, 28.0))
    texto(d, (540, 300), "12-2", f("anton", 220), ORANGE2 + (int(255 * p_rec),), stroke=8, stroke_fill=NAVY)
    texto(d, (540, 440), "12 VICTORIAS · 2 DERROTAS", f("bebas", 64), ICE + (int(255 * p_rec),))
    abrir = 31.6
    if t > abrir:
        rot = (t - abrir) * 12
        pegar(img, R["rayos"], 540, 860, 1.0 + 0.1 * math.sin(t * 2), alpha=ease_out(prog(t, abrir, abrir + 0.6)), rot=rot)
    pe = back_out(prog(t, 27.6, 28.4))
    flot = 10 * math.sin(t * 2.2)
    bol = R["boleto"]
    if t > abrir:
        bol = con_brillo(bol, GOLD, 30, 1.0 + 0.5 * math.sin(t * 4))
    pegar(img, bol, 540, 860 + flot, max(0.01, pe) * (1 + 0.06 * ease_out(prog(t, abrir, abrir + 0.3))),
          alpha=clamp(pe), rot=-4 + 4 * ease_out(prog(t, abrir, abrir + 0.5)))
    # cadenas de hielo + candado
    if t < abrir + 1.2:
        d = ImageDraw.Draw(img)
        a = 1 - prog(t, abrir, abrir + 0.5)
        if a > 0:
            for (x0, y0, x1, y1) in ((60, 640, 1020, 1080), (60, 1080, 1020, 640)):
                d.line((x0, y0 + flot, x1, y1 + flot), fill=ICE + (int(200 * a * clamp(pe)),), width=26)
        if t < abrir:
            tiembla = 6 * math.sin(t * 40) * prog(t, 30.4, abrir)
            pegar(img, R["candado"], 540 + tiembla, 860 + flot, 0.8, alpha=clamp(pe))
        else:
            s = t - abrir
            pegar(img, R["candado_ab"], 540 + 300 * s, 860 + flot - 500 * s + 900 * s * s, 0.8, alpha=1 - s / 1.2, rot=-200 * s)
    # casco de Chicago
    if t > 33.2:
        p = ease_out(prog(t, 33.2, 33.9))
        pegar(img, con_brillo(R["casco_chi"], ORANGE, 24, 1.0), 540 - 600 * (1 - p), 1330, 0.55, alpha=p)
        d = ImageDraw.Draw(img)
        texto(d, (540, 1500), "CLASIFICADOS", f("anton", 90), WHITE + (int(255 * prog(t, 33.6, 34.1)),),
              stroke=5, stroke_fill=ORANGE)


def escena5(img, t):
    d = ImageDraw.Draw(img)
    titulo_escena(d, t, 38.1, "NFC NORTE", 280)
    filas = R["datos"].get("tabla_nfc_norte", [])
    colores = {"CHICAGO": (ORANGE, NAVY2), "DETROIT": (DET, (10, 40, 70)), "MINNESOTA": (MIN, (35, 18, 60))}
    ys = [560, 810, 1060]
    for i, fila in enumerate(filas[:3]):
        p = ease_out(prog(t, 38.4 + 0.35 * i, 38.9 + 0.35 * i))
        if p <= 0:
            continue
        acento, fondo = colores.get(fila["equipo"], (ICE2, NAVY2))
        y = ys[i]
        # fila 3D: cara superior en perspectiva + canto
        hh = 190 * p
        prof = 34
        izq, der = 80 + 30 * i * 0, 1000
        temblor = 0
        if fila["equipo"] != "CHICAGO" and 44.5 < t < 48:
            temblor = 5 * math.sin(t * 50)
        if fila["equipo"] == "CHICAGO" and t > 44.5:
            y -= 12 * ease_out(prog(t, 44.5, 45.2))
        cara = [(izq + 40 + temblor, y - hh / 2), (der - 40 + temblor, y - hh / 2), (der + temblor, y + hh / 2),
                (izq + temblor, y + hh / 2)]
        canto = [(izq + temblor, y + hh / 2), (der + temblor, y + hh / 2), (der + temblor, y + hh / 2 + prof),
                 (izq + temblor, y + hh / 2 + prof)]
        d.polygon(canto, fill=tuple(int(c * 0.5) for c in acento) + (255,))
        d.polygon(cara, fill=fondo + (245,), outline=acento + (255,))
        d.polygon([cara[0], (cara[0][0] + 120, cara[0][1]), (cara[3][0] + 120, cara[3][1]), cara[3]], fill=acento + (255,))
        if p > 0.6:
            a = int(255 * prog(p, 0.6, 1))
            texto(d, (izq + 80 + temblor, y), str(i + 1), f("anton", 120), WHITE + (a,))
            texto(d, (izq + 170 + temblor, y), fila["equipo"], f("anton", 90), WHITE + (a,), anchor="lm")
            texto(d, (der - 60 + temblor, y), fila["record"], f("anton", 90), (acento if i else ORANGE2) + (a,), anchor="rm")
    if t > 39.5 and filas:
        p = ease_out(prog(t, 39.5, 40.0))
        d.rounded_rectangle((330, 400, 750, 455), 14, fill=ORANGE + (int(230 * p),))
        texto(d, (540, 429), "PLAYOFFS ASEGURADOS", f("bebas", 46), WHITE + (int(255 * p),))
    # duelo DET vs MIN mañana
    if t > 38.9 + 0.7:
        p = back_out(prog(t, 40.2, 40.7))
        if p > 0:
            d = ImageDraw.Draw(img)
            a = int(255 * clamp(p))
            d.line((60, 810, 30, 810, 30, 1060, 60, 1060), fill=ICE + (a,), width=8)
            ins = Image.new("RGBA", (620, 110), (0, 0, 0, 0))
            di = ImageDraw.Draw(ins)
            di.rounded_rectangle((0, 0, 620, 110), 55, fill=ICE + (250,), outline=WHITE, width=4)
            di.text((310, 58), "DET vs MIN · DUELO MAÑANA", font=f("bebas", 64), fill=NAVY, anchor="mm")
            pulso = 1 + 0.04 * math.sin(t * 7)
            pegar(img, ins, 540, 1240, max(0.01, p) * pulso)
    if t > 45.0:
        p = ease_out(prog(t, 45.0, 45.5))
        d = ImageDraw.Draw(img)
        texto(d, (540, 1390), "UNO DE LOS DOS PERDERÁ TERRENO", f("bebas", 64), ICE + (int(255 * p),))
        texto(d, (540, 1460), "(salvo empate)", f("oswald", 40), (200, 210, 230, int(220 * p)))


def escena6(img, t):
    rugido = 60.0
    # fragmentos de hielo orbitando (detrás)
    def orbita(delante):
        capa = ImageDraw.Draw(img)
        for i in range(22):
            a = t * (0.9 + 0.03 * i) + i * 2 * math.pi / 22
            z = math.sin(a)
            if (z > 0) != delante:
                continue
            x = 540 + 420 * math.cos(a)
            y = 780 + 120 * z + 60 * math.sin(i)
            s = 26 + 22 * (z + 1) + (i % 4) * 6
            ang = a * 3 + i
            pts = [(x + s * math.cos(ang + k * 2.2), y + s * 0.8 * math.sin(ang + k * 2.2)) for k in range(3)]
            capa.polygon(pts, fill=ICE + (int(150 + 90 * (z + 1) / 2),), outline=WHITE + (255,))
    orbita(False)
    p_tr = ease_out(prog(t, 50.0, 50.8))
    pegar(img, R["trofeo"], 540, 760 - 60 * (1 - p_tr), 0.78, alpha=p_tr)
    orbita(True)
    ruge = t >= rugido
    p_oso = ease_out(prog(t, 50.3, 51.1))
    esc = 0.95 + 0.02 * math.sin(t * 3) + (0.18 * ease_out(prog(t, rugido, rugido + 0.25)) if ruge else 0)
    pegar(img, R["oso_ruge"] if (ruge or (52.0 < t < 52.8)) else R["oso"], 540, 1350 + 300 * (1 - p_oso), esc,
          alpha=p_oso)
    d = ImageDraw.Draw(img)
    claves = [(50.4, "9 VICTORIAS SEGUIDAS"), (52.2, "CLASIFICACIÓN ASEGURADA"), (53.6, "VICTORIA EN BUFFALO")]
    if t < 54.9:
        for i, (tk, s) in enumerate(claves):
            p = ease_out(prog(t, tk, tk + 0.4))
            if p > 0:
                texto(d, (540 - 200 * (1 - p), 230 + i * 80), "✓ " + s if False else s, f("bebas", 64),
                      (ORANGE2 if i == 0 else WHITE) + (int(255 * p * (1 - prog(t, 54.5, 54.9))),))
    else:
        p = back_out(prog(t, 54.9, 55.4))
        pregunta = Image.new("RGBA", (1040, 300), (0, 0, 0, 0))
        dq = ImageDraw.Draw(pregunta)
        dq.text((520, 85), "¿PRÓXIMO CAMPEÓN", font=f("anton", 120), fill=WHITE, anchor="mm", stroke_width=6, stroke_fill=NAVY)
        dq.text((520, 215), "DEL SUPER BOWL?", font=f("anton", 120), fill=ORANGE2, anchor="mm", stroke_width=6,
                stroke_fill=NAVY)
        pegar(img, pregunta, 540, 300, max(0.01, p))
    # onda del rugido
    if ruge:
        s = t - rugido
        for k in range(3):
            r = 200 + 1500 * (s - 0.15 * k)
            if r > 200:
                a = clamp(1 - (s - 0.15 * k) / 1.2)
                d.ellipse((540 - r, 1300 - r, 540 + r, 1300 + r), outline=ORANGE2 + (int(200 * a),), width=18)


def final(img, t):
    """Transición cinematográfica: barrido de hielo y logo final."""
    s = prog(t, 60.5, 61.1)
    if s <= 0:
        return
    capa = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(capa)
    for fr in R["frag"]:
        cx, cy = fr["c"]
        orden = (cx / W + cy / H) / 2
        k = clamp(s * 2.2 - orden)
        if k <= 0:
            continue
        pts = [(cx + (px - cx) * k, cy + (py - cy) * k) for px, py in fr["pts"]]
        d.polygon(pts, fill=(6, 12, 26, 255), outline=ICE + (int(255 * (1 - k)),))
    img.alpha_composite(capa)
    if t > 60.8:
        p = ease_out(prog(t, 60.8, 61.3))
        d = ImageDraw.Draw(img)
        texto(d, (540, 900), "CHICAGO", f("anton", 160), ORANGE2 + (int(255 * p),))
        texto(d, (540, 1060), "BEARS", f("anton", 160), WHITE + (int(255 * p),))
        texto(d, (540, 1190), "19 · 12 · 2026", f("bebas", 64), ICE + (int(255 * p),))


ESCENAS = [(0, 5, escena1), (5, 15, escena2), (15, 27, escena3), (27, 38, escena4), (38, 50, escena5), (50, 62.01, escena6)]
CORTES = [5, 15, 27, 38, 50]


def frame(i):
    t = i / FPS
    img = R["fondo"].copy()
    # brillo ambiental naranja/azul que respira
    d = ImageDraw.Draw(img)
    for (t0, t1, fn) in ESCENAS:
        if t0 <= t < t1:
            fn(img, t)
            break
    nieve = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    dibujar_nieve(nieve, t, 0.8)
    img.alpha_composite(nieve)
    final(img, t)
    dibujar_subs(img, t)
    flash(img, t, [1.25] + CORTES, WHITE, 0.3, 0.8)
    flash(img, t, [31.6, 60.0], ORANGE2, 0.45, 0.6)
    img.alpha_composite(R["vineta"])
    dx, dy = sacudida(t, [0.5, 0.9, 1.25, 19.5, 31.6, 60.0])
    out = img.convert("RGB")
    if dx or dy:
        out = ImageChops.offset(out, dx, dy)
    return out.tobytes()


def duraciones_frases(dir_frases, guion):
    import re
    inicios = []
    for l in Path(guion).read_text(encoding="utf-8").splitlines():
        m = re.match(r"\s*\[(\d+(?:\.\d+)?)\]", l)
        if m:
            inicios.append(float(m.group(1)))
    out = []
    for n, t0 in enumerate(inicios, 1):
        wav = Path(dir_frases) / f"{n:02d}.wav"
        dur = 3.0
        if wav.exists():
            r = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(wav)],
                               capture_output=True, text=True)
            dur = float(r.stdout.strip())
        out.append((t0, dur))
    return out


def init(datos, tiempos):
    cargar_recursos(datos, tiempos)


def main():
    p = argparse.ArgumentParser()
    p.add_argument("--audio", help="mezcla final (voz + música) en wav/mp3")
    p.add_argument("--frases", required=True, help="carpeta con 01.wav, 02.wav... (para subtítulos)")
    p.add_argument("--guion", default=str(AQUI / "guion_tiempos.txt"))
    p.add_argument("--datos", default=str(AQUI / "datos_partido.json"))
    p.add_argument("--salida", default=str(AQUI / "bears_bills_tiktok.mp4"))
    p.add_argument("--preview", type=str, help="segundos separados por coma: guarda PNGs en vez de vídeo")
    a = p.parse_args()
    datos = json.loads(Path(a.datos).read_text(encoding="utf-8"))
    tiempos = duraciones_frases(a.frases, a.guion)
    if a.preview:
        init(datos, tiempos)
        for s in a.preview.split(","):
            Image.frombytes("RGB", (W, H), frame(int(float(s) * FPS))).save(f"{a.salida}_{s}.png")
        return
    n = int(DUR * FPS)
    cmd = ["ffmpeg", "-y", "-v", "error", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-"]
    if a.audio:
        cmd += ["-i", a.audio, "-c:a", "aac", "-b:a", "192k", "-shortest"]
    cmd += ["-c:v", "libx264", "-preset", "medium", "-crf", "18", "-pix_fmt", "yuv420p", "-movflags", "+faststart", a.salida]
    ff = subprocess.Popen(cmd, stdin=subprocess.PIPE)
    with Pool(os.cpu_count(), initializer=init, initargs=(datos, tiempos)) as pool:
        for k, buf in enumerate(pool.imap(frame, range(n), chunksize=4)):
            ff.stdin.write(buf)
            if k % 150 == 0:
                print(f"frame {k}/{n}", flush=True)
    ff.stdin.close()
    ff.wait()
    print("Listo:", a.salida)


if __name__ == "__main__":
    main()
