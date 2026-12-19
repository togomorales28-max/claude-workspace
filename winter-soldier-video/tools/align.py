"""Alinea cada palabra del guion con la locución (faster-whisper, timestamps por palabra)
y genera src/data/captions.json con bloques de máximo 4 palabras."""
import numpy as np
import json, re, unicodedata, difflib, pathlib, subprocess
from faster_whisper import WhisperModel
ROOT = pathlib.Path(__file__).resolve().parent.parent
import importlib.util
spec = importlib.util.spec_from_file_location("n", ROOT/"tools/narration.py")
# Leer LINES sin ejecutar el generador
# Fuente del guion: voz clonada (tools/voz_clonada.py) o Piper (tools/narration.py)
import sys
SRC = "voz_clonada" if "--piper" not in sys.argv else "narration"
src = (ROOT/f"tools/{SRC}.py").read_text()
LINES = eval(src[src.index("LINES = {")+8: src.index("}\n", src.index("LINES = {"))+1])
LINES = {k: (v[0] if isinstance(v, tuple) else v) for k, v in LINES.items()}
OFFSETS = json.load(open(ROOT/"tools/offsets.json")) if (ROOT/"tools/offsets.json").exists() and SRC == "voz_clonada" else {"s1":0.05,"s2":4.25,"s3":10.02,"s4":18.45,"s5":27.65,"s6":36.10,"s7":44.0}
# Texto que se MUESTRA (igual nº de palabras que lo hablado). "" = se funde con la anterior.
DISPLAY = {
 "Búfalo":"Buffalo","Yosh":"Josh","Álen":"Allen","Amári":"Amari","Cúper,":"Cooper,","Búfalo.":"Buffalo.","Búfalo,":"Buffalo,",
 "Once":"11","dos":"2","ocho":"8","treinta":"30","trece":"13","cuarenta":"40","cinco":"5",
}
HIGHLIGHT = {"11","2","8","30","13","40","37","5","NFL","Super","Bowl...","Bowl.","playoffs.","playoffs"}
HL = {"1,96 m","100 kg","2024","NFL","Winter","Soldier","touchdown","17"}
MERGES = [
 (["un","metro","con","noventa","y","seis"], "1,96 m"),
 (["cien","kilos"], "100 kg"),
 (["dos","mil","veinticuatro"], "2024"),
 (["ene","efe","ele"], "NFL"),
 (["treinta","y","siete"], "37"),
]
def norm(w):
    x = re.sub(r"[^a-z0-9]","",unicodedata.normalize("NFD",w.lower()).encode("ascii","ignore").decode())
    return {"yosh":"josh","alen":"allen","cuper":"cooper"}.get(x, x)
model = WhisperModel("small", device="cpu", compute_type="int8")
blocks = []
for k, text in LINES.items():
    words = text.split()
    pcm = np.frombuffer(subprocess.check_output(["ffmpeg","-loglevel","error","-i",str(ROOT/f"public/audio/vo/{k}.wav"),"-ac","1","-ar","16000","-f","s16le","-"]), np.int16).astype(np.float32)/32768
    segs, _ = model.transcribe(pcm, language="es", word_timestamps=True)
    ww = [w for s in segs for w in s.words]
    print(k, " ".join(w.word.strip() for w in ww))
    a, b = [norm(w) for w in words], [norm(w.word) for w in ww]
    times = [None]*len(words)
    for blk in difflib.SequenceMatcher(None, a, b, autojunk=False).get_matching_blocks():
        for i in range(blk.size): times[blk.a+i] = (ww[blk.b+i].start, ww[blk.b+i].end)
    # interpolar huecos
    dur = float(subprocess.check_output(["ffprobe","-v","error","-show_entries","format=duration","-of","csv=p=0",str(ROOT/f"public/audio/vo/{k}.wav")]))
    for i in range(len(words)):
        if times[i] is None:
            prev = next((times[j][1] for j in range(i-1,-1,-1) if times[j]), 0.0)
            nxt = next((times[j][0] for j in range(i+1,len(words)) if times[j]), dur)
            gap = [j for j in range(i, len(words)) if times[j] is None]
            n = next((idx for idx,j in enumerate(gap) if j>i and gap[idx-1]!=j-1), len(gap))
            times[i] = (prev, prev + (nxt-prev)/max(1,n))
    # caso especial "treinta y siete" → "37"
    disp = []
    i = 0
    while i < len(words):
        w = words[i]
        # frases que se muestran como una cifra (palabras habladas -> texto en pantalla)
        merged = False
        for seq, shown in MERGES:
            n = len(seq)
            if [norm(x) for x in words[i:i+n]] == seq:
                tail = re.sub(r"[\wáéíóúñ]", "", words[i+n-1])
                disp.append((shown + tail, times[i][0], times[i+n-1][1])); i += n; merged = True; break
        if merged: continue
        disp.append((DISPLAY.get(w, w), times[i][0], times[i][1])); i += 1
    # bloques de ≤4 palabras, cortando en puntuación
    off, cur, groups = OFFSETS[k], [], []
    for d in disp:
        cur.append(d)
        if len(cur)==4 or re.search(r"[.?,…]$", d[0]):
            groups.append(cur); cur = []
    if cur: groups.append(cur)
    for g in groups:
        blocks.append({"scene": k, "start": round(off+g[0][1],3), "end": round(off+g[-1][2],3),
            "words": [{"t": w[0], "s": round(off+w[1],3), "hl": w[0].strip("¿?.,…") in HL} for w in g]})
json.dump({"offsets": OFFSETS, "blocks": blocks}, open(ROOT/"src/data/captions.json","w"), ensure_ascii=False, indent=1)
print(len(blocks), "bloques")
