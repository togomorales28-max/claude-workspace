"""Genera varias tomas por frase con Chatterbox, las revisa con Whisper y mide el parecido con la referencia.
  python scripts/voz.py --voz mi_voz/referencia_15s.wav [--solo 1a,2c] [--parte 0/2] [--tomas 3] [--semilla 42]
Salida: voz/tomas/<id>_<semilla>.wav + .json   (scripts/tiempos.py elige la mejor)"""
import argparse, difflib, json, re, unicodedata
from pathlib import Path
from lineas import L
R = Path(__file__).resolve().parent.parent
NUM = {"1971": "milnovecientossetentayuno", "1993": "milnovecientosnoventaytres", "94": "noventaycuatro", "2014": "dosmilcatorce", "2020": "dosmilveinte", "31": "treintayuno", "26": "veintiseis", "24": "veinticuatro",
  "22": "veintidos", "21": "veintiun", "20": "veinte", "19": "diecinueve", "17": "diecisiete", "13": "trece", "12": "doce", "10": "diez", "7": "siete", "6": "seis", "5": "cinco", "4": "cuatro", "3": "tres", "2": "dos", "1": "una"}
ALIAS = {"nainers": "niners", "chifs": "chiefs", "siti": "city", "cansas": "kansas", "yo": "yo", "joe": "yo", "cuorterbac": "quarterback", "boul": "bowl", "bouls": "bowls", "bol": "bowl", "patrik": "patrick", "patric": "patrick",
  "majoms": "mahomes", "majons": "mahomes", "mahoms": "mahomes", "micoul": "mecole", "micol": "mecole", "nicole": "mecole", "miko": "mecole", "hartman": "hardman", "toj": "touch", "daun": "down", "rujed": "arrowhead", "tochdaun": "touchdown", "nicole": "mecole", "jardman": "hardman", "tochdaun": "touchdown", "arroujed": "arrowhead", "superbowl": "superbowl", "rrenta": "renta"}
def norm(t):
    t = unicodedata.normalize("NFD", t.lower()); t = "".join(c for c in t if unicodedata.category(c) != "Mn")
    t = t.replace("ene efe ele", "nfl")
    w = [ALIAS.get(x, NUM.get(x, x)) for x in re.findall(r"[a-z0-9]+", t)]
    return "".join(w).replace("v", "b")
def main():
    global librosa, np, torch, ta, AF
    import librosa, numpy as np, torch, torchaudio as ta, torchaudio.functional as AF
    p = argparse.ArgumentParser(); p.add_argument("--voz", default=str(R / "mi_voz/referencia_15s.wav")); p.add_argument("--solo", default="")
    p.add_argument("--parte", default="0/1"); p.add_argument("--tomas", type=int, default=3); p.add_argument("--semilla", type=int, default=42)
    a = p.parse_args(); torch.set_num_threads(2)
    from chatterbox.mtl_tts import ChatterboxMultilingualTTS
    from faster_whisper import WhisperModel
    m = ChatterboxMultilingualTTS.from_pretrained(device="cpu"); wh = WhisperModel("small", device="cpu", compute_type="int8", cpu_threads=2); sr = m.sr
    emb = lambda w: m.ve.embeds_from_wavs([w], sample_rate=16000)[0]
    ref = emb(librosa.load(a.voz, sr=16000)[0]); ref /= np.linalg.norm(ref)
    out = R / "voz/tomas"; out.mkdir(parents=True, exist_ok=True); i, n = map(int, a.parte.split("/"))
    sel = [l for l in L if not a.solo or l[0] in a.solo.split(",")][i::n]
    for t in range(a.tomas):
        for k, ver, habla, exa, cfg, _ in sel:
            s = a.semilla + 1000 * t; f = out / f"{k}_{s}.wav"
            if f.exists(): continue
            m.prepare_conditionals(a.voz, exaggeration=exa); torch.manual_seed(s)
            w = m.generate(habla, language_id="es", exaggeration=exa, cfg_weight=cfg).cpu()
            w16 = AF.resample(w, sr, 16000)[0].numpy()
            segs, _ = wh.transcribe(w16, language="es", beam_size=5, word_timestamps=True)
            ws = [(x.word.strip(), round(x.start, 3), round(x.end, 3)) for g in segs for x in g.words]
            oido = " ".join(x[0] for x in ws); e = emb(w16); e /= np.linalg.norm(e)
            r = difflib.SequenceMatcher(None, norm(ver.replace("*", "")), norm(oido), autojunk=False).ratio()
            ta.save(str(f), w, sr); d = dict(id=k, texto=habla, oido=oido, acierto=round(r, 3), parecido=round(float(e @ ref), 3), dur=round(w.shape[1] / sr, 2), words=ws)
            f.with_suffix(".json").write_text(json.dumps(d, ensure_ascii=False)); print(k, s, d["acierto"], d["parecido"], d["dur"], oido, flush=True)
if __name__ == "__main__":
    main()
