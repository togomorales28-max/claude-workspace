"""Convierte imágenes en foto + mapa de profundidad para src/three/Foto.tsx: python scripts/profundidad.py leon=/ruta/leon.png ..."""
import sys
from pathlib import Path
import numpy as np, torch
from PIL import Image, ImageFilter
from transformers import AutoImageProcessor, AutoModelForDepthEstimation
M = "depth-anything/Depth-Anything-V2-Small-hf"; pr = AutoImageProcessor.from_pretrained(M); mo = AutoModelForDepthEstimation.from_pretrained(M).eval()
LUZ = {"leon": ("#0076d6", "#0090ff"), "rugido": ("#0076d6", "#0090ff"), "oso": ("#ff5a10", "#ff7a20"), "duelo": ("#0084ff", "#ff5a10"), "estadio": ("#0076d6", "#ff5a10")}
O = Path(__file__).resolve().parent.parent / "public/fotos"
for x in sys.argv[1:]:
    k, f = x.split("="); im = Image.open(f).convert("RGB"); im = im.resize((1080, round(im.height * 1080 / im.width)), Image.LANCZOS); y = max(0, (im.height - 1920) // 2); im = im.crop((0, y, 1080, y + min(1920, im.height)))
    im = im.filter(ImageFilter.UnsharpMask(1.4, 60, 2)); im.save(O / f"{k}.jpg", quality=93)
    with torch.no_grad(): d = mo(**pr(images=im, return_tensors="pt")).predicted_depth[0].numpy()
    a, b = np.percentile(d, [1, 99]); d = np.clip((d - a) / (b - a), 0, 1)
    if k in LUZ:  # luz de equipo: tiñe el fondo y dibuja un contraluz en el borde de la figura
        A = np.asarray(im, np.float32) / 255; D = np.asarray(Image.fromarray((d * 255).astype("uint8")).resize(im.size, Image.BICUBIC).filter(ImageFilter.GaussianBlur(14)), np.float32) / 255
        X = np.linspace(-1, 1, im.width)[None, :]; g = np.gradient(D, axis=1); lz, lum = A.mean(-1), 0; T = np.zeros_like(A)
        for lado, col in zip((-1, 1), LUZ[k]):
            C = np.array([int(col[i:i + 2], 16) for i in (1, 3, 5)], np.float32) / 255; m = np.clip(.5 + lado * X * 1.6, 0, 1); borde = np.clip(lado * -g * 90, 0, 1) * np.clip((D - .35) * 3, 0, 1) * (.04 + 4 * lz)
            T += C * ((1 - D) ** 1.5 * .24 * m + borde * .9 + .45 * m ** 3 * lz)[..., None]
        A = 1 - (1 - A * .94) * (1 - np.clip(T, 0, .95)); im = Image.fromarray((np.clip(A, 0, 1) * 255).astype("uint8")); im.save(O / f"{k}.jpg", quality=93)
    Image.fromarray((d * 255).astype("uint8")).resize((540, round(im.height / 2)), Image.BICUBIC).filter(ImageFilter.GaussianBlur(4)).convert("RGB").save(O / f"{k}_p.jpg", quality=92); print(k, im.size)
