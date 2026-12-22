"""Mide el parecido con la voz real (coseno ECAPA, 1 = idéntica) y el tono medio.
  python scripts/parecido.py modelo_ecapa/ referencia.wav clip.wav [clip.wav ...]"""
import sys, numpy as np, torch, torchaudio.functional as AF, soundfile as sf


class Juez:
    def __init__(self, modelo, ref):
        from speechbrain.inference.speaker import EncoderClassifier
        self.m = EncoderClassifier.from_hparams(source=modelo, savedir=modelo)
        x, sr = sf.read(ref, dtype="float32")
        n = 5 * sr
        self.trozos = [x[i:i + n] for i in range(0, len(x) - n + 1, n)]
        e = [self.emb(t, sr) for t in self.trozos]
        self.ref = sum(e) / len(e)
        self.ref = self.ref / self.ref.norm()
        # techo real: un trozo de la voz auténtica contra el resto
        self.techo = float(np.mean([float(e[i] @ e[j]) for i in range(len(e)) for j in range(i)]))

    def emb(self, x, sr):
        w = AF.resample(torch.as_tensor(np.asarray(x, dtype=np.float32))[None], sr, 16000)
        v = self.m.encode_batch(w)[0, 0]
        return v / v.norm()

    def nota(self, x, sr):
        return float(self.emb(x, sr) @ self.ref)


def tono(x, sr):
    f = AF.detect_pitch_frequency(torch.as_tensor(np.asarray(x, dtype=np.float32))[None], sr, freq_low=70, freq_high=350)[0].numpy()
    return float(np.median(f)), float(np.percentile(f, 85) - np.percentile(f, 15))


if __name__ == "__main__":
    j = Juez(sys.argv[1], sys.argv[2])
    r, sr = sf.read(sys.argv[2], dtype="float32")
    print(f"techo (tu voz contra tu voz): {j.techo:.3f}  tono {tono(r, sr)}")
    ns = []
    for f in sys.argv[3:]:
        x, sr = sf.read(f, dtype="float32"); ns.append(j.nota(x, sr)); print(f"{f.split('/')[-1]:22s} {ns[-1]:.3f}  tono {tono(x, sr)}")
    print(f"media {np.mean(ns):.3f}")
