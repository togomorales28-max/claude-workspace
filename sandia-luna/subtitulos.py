"""Tiempos palabra a palabra de la narración (Whisper) con el texto exacto del guion."""
import json, re, difflib, sys
from faster_whisper import WhisperModel
sys.path.insert(0, '.')
from guion_video import leer_guion
from guion import normalizar

frases = leer_guion('guiones/sandia_luna.txt')
m = WhisperModel('small', device='cpu', compute_type='int8')
out = []
segs, _ = m.transcribe('voz/narracion.mp3', language='es', word_timestamps=True, beam_size=5)
oidas = [w for s in segs for w in s.words]
guion = [w for _, f in frases for w in f.split()]
key = lambda w: ''.join(normalizar(w)) or w
sm = difflib.SequenceMatcher(None, [key(w) for w in guion], [key(w.word) for w in oidas])
tiempos = [None] * len(guion)
for op, i1, i2, j1, j2 in sm.get_opcodes():
    if op == 'equal' or (i2 - i1) == (j2 - j1):
        for k in range(i2 - i1):
            tiempos[i1 + k] = (oidas[j1 + k].start, oidas[j1 + k].end)
    elif j2 > j1:  # reparte el tramo
        a, b = oidas[j1].start, oidas[j2 - 1].end
        n = i2 - i1
        for k in range(n):
            tiempos[i1 + k] = (a + (b - a) * k / n, a + (b - a) * (k + 1) / n)
# rellena huecos por interpolación
for i, tt in enumerate(tiempos):
    if tt is None:
        prev = tiempos[i - 1][1] if i else 0
        tiempos[i] = (prev, prev + 0.25)
json.dump([{'w': w, 's': round(a, 3), 'e': round(b, 3)} for w, (a, b) in zip(guion, tiempos)], open('src/captions.json', 'w'), ensure_ascii=False, indent=0)
print(len(guion), 'palabras;', sum(1 for op in sm.get_opcodes() if op[0] != 'equal'), 'tramos no exactos')
