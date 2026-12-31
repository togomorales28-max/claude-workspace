"""Voltea y junta los perfiles del león y del oso sobre el estadio: python scripts/duelo.py leonp.png osop.png estadio.png [xl yl el xo yo eo]  -> public/fotos/duelo(.jpg|_p.jpg)"""
import sys
from pathlib import Path
import numpy as np, torch
from PIL import Image, ImageFilter
from transformers import AutoImageProcessor, AutoModelForDepthEstimation
M = "depth-anything/Depth-Anything-V2-Small-hf"; pr = AutoImageProcessor.from_pretrained(M); mo = AutoModelForDepthEstimation.from_pretrained(M).eval(); O = Path(__file__).resolve().parent.parent / "public/fotos"; W, H = 1080, 1890
def prof(im):
    with torch.no_grad(): d = mo(**pr(images=im, return_tensors="pt")).predicted_depth[0].numpy()
    a, b = np.percentile(d, [1, 99]); return np.asarray(Image.fromarray((np.clip((d - a) / (b - a), 0, 1) * 255).astype("uint8")).resize(im.size, Image.BICUBIC), np.float32) / 255
xl, yl, el, xo, yo, eo = [float(x) for x in sys.argv[4:10]] if len(sys.argv) > 9 else (-215, 190, .74, 478, 302, .74)
fondo = Image.open(sys.argv[3]).convert("RGB").resize((W, H), Image.LANCZOS).filter(ImageFilter.GaussianBlur(5)); B = np.asarray(fondo, np.float32) / 255; B = B * .55; P = prof(fondo) * .25; X = np.linspace(0, 1, W)[None, :, None]
az, na = np.array([0, .5, 1.]), np.array([1, .36, .07]); B = 1 - (1 - B) * (1 - .38 * (az * np.clip(1 - X * 1.7, 0, 1) + na * np.clip(X * 1.7 - .7, 0, 1)))
for f, x, y, e, col, lado in ((sys.argv[1], xl, yl, el, az, -1), (sys.argv[2], xo, yo, eo, na, 1)):
    im = Image.open(f).convert("RGB").transpose(Image.FLIP_LEFT_RIGHT); im = im.resize((round(W * e), round(im.height * W * e / im.width)), Image.LANCZOS).filter(ImageFilter.UnsharpMask(1.4, 60, 2)); d = prof(im); A = np.asarray(im, np.float32) / 255
    m = np.clip((d - .30) / .16, 0, 1); m = np.asarray(Image.fromarray((m * 255).astype("uint8")).filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(1.6)), np.float32) / 255
    m = m * np.clip((1 - np.linspace(0, 1, im.height)) / .16, 0, 1)[:, None]  # el pecho se funde con la niebla
    lz = A.mean(-1, keepdims=True); xx = np.linspace(-1, 1, im.width)[None, :, None]; A = 1 - (1 - A * .92) * (1 - np.clip(col * (np.clip(lado * xx * 1.1 + .35, 0, 1) ** 1.6 * lz * 1.0 + .05), 0, .9))
    x, y = round(x), round(y); x0, y0, x1, y1 = max(0, x), max(0, y), min(W, x + im.width), min(H, y + im.height); s = (slice(y0 - y, y1 - y), slice(x0 - x, x1 - x)); t = (slice(y0, y1), slice(x0, x1)); a = m[s]
    B[t] = B[t] * (1 - a[..., None]) + A[s] * a[..., None]; P[t] = P[t] * (1 - a) + (.45 + .55 * d[s]) * a
Y = np.linspace(0, 1, H)[:, None, None]; B *= 1 - .8 * np.clip((Y - .62) / .3, 0, 1)
Image.fromarray((np.clip(B, 0, 1) * 255).astype("uint8")).save(O / "duelo.jpg", quality=93); Image.fromarray((np.clip(P, 0, 1) * 255).astype("uint8")).resize((540, 945)).filter(ImageFilter.GaussianBlur(4)).convert("RGB").save(O / "duelo_p.jpg", quality=92)
