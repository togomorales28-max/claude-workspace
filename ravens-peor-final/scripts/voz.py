"""Genera varias tomas por frase con Chatterbox, las revisa con Whisper y mide el parecido con la referencia.
  python scripts/voz.py --voz mi_voz/referencia.wav [--solo 1a,2c] [--parte 0/2] [--tomas 3] [--semilla 42]
Salida: voz/tomas/<id>_<semilla>.wav + .json   (scripts/tiempos.py elige la mejor)"""
import argparse, difflib, json, re, unicodedata
from pathlib import Path
from lineas import L, CORTE
R = Path(__file__).resolve().parent.parent
U = "cero uno dos tres cuatro cinco seis siete ocho nueve diez once doce trece catorce quince dieciseis diecisiete dieciocho diecinueve veinte veintiuno veintidos veintitres veinticuatro veinticinco veintiseis veintisiete veintiocho veintinueve".split()
def cifra(n):
    n = int(n)
    if n < 30: return U[n]
    if n < 100: return {3: "treinta", 4: "cuarenta", 5: "cincuenta", 6: "sesenta", 7: "setenta", 8: "ochenta", 9: "noventa"}[n // 10] + ("y" + U[n % 10] if n % 10 else "")
    if n < 1000: return {1: 'ciento', 2: 'doscientos'}.get(n // 100, str(n // 100)) + (cifra(n % 100) if n % 100 else '')
    if 2000 <= n < 3000: return 'dosmil' + (cifra(n - 2000) if n > 2000 else '')
    return str(n)
# lo que suele escribir Whisper al oír los nombres en inglés pronunciados en México
ALIAS = {"ravens": "reivens", "ravins": "reivens", "reibens": "reivens", "reivins": "reivens", "ja": "ya", "jamarr": "yamar", "yamarr": "yamar", "marr": "mar", "chase": "cheis", "chais": "cheis", "cheyce": "cheis", "chace": "cheis", "joe": "yo", "burrow": "barrou", "barrow": "barrou", "burro": "barrou", "barro": "barrou", "borrow": "barrou", "andrei": "andrei", "andre": "andrei", "iosivas": "yosivas", "dexter": "dekster", "lawrence": "lorens", "laurence": "lorens", "lorenz": "lorens", "lorence": "lorens", "touchdown": "tochdaun", "touchdowns": "tochdauns", "kg": "kilos", "yd": "yardas",
  "yets": "jets", "llets": "jets", "peitriots": "patriots", "patriotas": "patriots", "grin": "green", "bei": "bay", "vei": "bay", "jiuston": "houston", "filadelfia": "philadelphia", "pakers": "packers", "yosh": "josh", "alen": "allen", "bufalo": "buffalo",
  "siatel": "seattle", "siatol": "seattle", "seatol": "seattle", "yayants": "giants", "sains": "saints", "cincinati": "cincinnati", "sietel": "seattle", "cincinati": "cincinnati", "minesota": "minnesota", "pitsburg": "pittsburgh", "pitsburgh": "pittsburgh", "pittsburg": "pittsburgh", "baltimor": "baltimore", "clivland": "cleveland", "mayami": "miami", "seints": "saints", "sents": "saints",
  "tenesi": "tennessee", "tenessi": "tennessee", "cansas": "kansas", "siti": "city", "nainers": "niners", "yaksonvil": "jacksonville", "jaksonvil": "jacksonville", "dalas": "dallas", "cauboys": "cowboys", "ditroit": "detroit", "laions": "lions", "yaiants": "giants", "jaiants": "giants", "nfc": "enefece", "afc": "aefece", "acn": "aefece", "playoff": "playoffs", "pleiofs": "playoffs", "pleiof": "playoffs", "playof": "playoffs", "playofs": "playoffs", "pleyofs": "playoffs", "playos": "playoffs", "vengals": "bengals", "benguls": "bengals", "clivelan": "cleveland", "cliveland": "cleveland", "chifs": "chiefs", "chifas": "chiefs", "yaguars": "jaguars",
  "brauns": "browns", "browns": "browns", "bils": "bills", "charllers": "chargers", "charlers": "chargers", "charyers": "chargers", "nfl": "enefeele"}
def norm(t):
    t = unicodedata.normalize("NFD", t.lower()); t = "".join(c for c in t if unicodedata.category(c) != "Mn")
    w = [cifra(x) if x.isdigit() else ALIAS.get(x, x) for x in re.findall(r"[a-z]+|[0-9]+", re.sub(r"(\d+)\s*[-–]\s*(\d+)", r"\1 a \2", t))]
    return "".join(w).replace("v", "b").replace("h", "").replace("ll", "l").replace("tt", "t")
def main():
    global librosa, np, torch, ta, AF
    import librosa, numpy as np, torch, torchaudio as ta, torchaudio.functional as AF
    p = argparse.ArgumentParser(); p.add_argument("--voz", default=str(R / "mi_voz/referencia.wav")); p.add_argument("--solo", default="")
    p.add_argument("--parte", default="0/1"); p.add_argument("--tomas", type=int, default=3); p.add_argument("--semilla", type=int, default=42)
    # palabra previa que se genera y se corta: evita que la primera consonante salga comida (Seattle -> "Tiatol")
    p.add_argument("--arranque", default="")
    a = p.parse_args(); torch.set_num_threads(2)
    from chatterbox.mtl_tts import ChatterboxMultilingualTTS
    from faster_whisper import WhisperModel
    m = ChatterboxMultilingualTTS.from_pretrained(device="cpu"); wh = WhisperModel("small", device="cpu", compute_type="int8", cpu_threads=2); sr = m.sr
    emb = lambda w: m.ve.embeds_from_wavs([w], sample_rate=16000)[0]
    ref = emb(librosa.load(a.voz, sr=16000)[0]); ref /= np.linalg.norm(ref)
    out = R / "voz/tomas"; out.mkdir(parents=True, exist_ok=True); i, n = map(int, a.parte.split("/"))
    sel = [l for l in L if not a.solo or l[0] in a.solo.split(",")][i::n]
    for t in range(a.tomas):
        for k, ver, habla, exa, cfg, _, _ in sel:
            s = a.semilla + 1000 * t; f = out / f"{k}_{s}.wav"
            if f.exists(): continue
            m.prepare_conditionals(a.voz, exaggeration=exa); torch.manual_seed(s)
            w = m.generate(f"{a.arranque} {habla}" if a.arranque else habla, language_id="es", exaggeration=exa, cfg_weight=cfg).cpu()
            w16 = AF.resample(w, sr, 16000)[0].numpy()
            if a.arranque:
                q = 320; e = np.array([np.sqrt(np.mean(w16[i:i + q] ** 2)) for i in range(0, len(w16) - q, q)]); mudo = e < .012
                on = int(np.argmax(~mudo)); hue = [(i, j) for i in range(on, min(on + 100, len(e))) if mudo[i] and not mudo[i - 1] for j in [i + int(np.argmax(~mudo[i:]))] if j - i >= 6]
                if not hue: print(k, s, "sin pausa tras el arranque", flush=True); continue
                c = max(0, hue[0][1] * .02 - .05); w = w[:, int(c * sr):]; w16 = w16[int(c * 16000):]
            segs, _ = wh.transcribe(w16, language="es", beam_size=5, word_timestamps=True)
            ws = [(x.word.strip(), round(x.start, 3), round(x.end, 3)) for g in segs for x in g.words]
            oido = " ".join(x[0] for x in ws); e = emb(w16); e /= np.linalg.norm(e)
            r = difflib.SequenceMatcher(None, norm(habla), norm(oido), autojunk=False).ratio()
            ta.save(str(f), w, sr); d = dict(id=k, texto=habla, oido=oido, acierto=round(r, 3), parecido=round(float(e @ ref), 3), dur=round(w.shape[1] / sr, 2), words=ws)
            f.with_suffix(".json").write_text(json.dumps(d, ensure_ascii=False)); print(k, s, d["acierto"], d["parecido"], d["dur"], oido, flush=True)
if __name__ == "__main__":
    main()
