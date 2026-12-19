import { ThreeCanvas } from "@remotion/three";
import { Bloom, EffectComposer, SMAA, ToneMapping } from "@react-three/postprocessing";
import { ToneMappingMode } from "postprocessing";
import * as THREE from "three";
import { AbsoluteFill, Audio, Easing, interpolate, Sequence, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { AMARILLO, EQ, escena, frase, PROB, TL, tPalabra } from "./datos";
import { DUR_TOMA, momentos, Mundo } from "./three/Mundo";
import { BarraProb, Chip, Condicion, Record, TEXTO, TITULO, useEntrada, Vs } from "./ui/Graficos";
import { Subtitulos } from "./ui/Subtitulos";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const A = (f: string) => staticFile(`audio/${f}`);

const escenaEn = (t: number) => [6, 5, 4, 3, 2, 1].find((i) => t >= escena(i).inicio) ?? 1;

/* ---------------- capas de texto por escena ---------------- */
const Arriba: React.FC<{ children: React.ReactNode; top?: number }> = ({ children, top = 250 }) => (
  <div style={{ position: "absolute", top, left: 0, right: 0, display: "flex", flexDirection: "column", alignItems: "center", gap: 18 }}>{children}</div>
);
const Abajo: React.FC<{ children: React.ReactNode; top?: number }> = ({ children, top = 1400 }) => (
  <div style={{ position: "absolute", top, left: 0, right: 0, display: "flex", flexDirection: "column", alignItems: "center", gap: 16 }}>{children}</div>
);

const Escena1: React.FC<{ local: number; dur: number }> = ({ local, dur }) => {
  const e = escena(1);
  const n = Math.max(1, 10 - Math.floor((local / (dur - 0.2)) * 10));
  const sub = (local / (dur - 0.2)) * 10 - Math.floor((local / (dur - 0.2)) * 10);
  const tUna = tPalabra("ganado", e.inicio) - e.inicio;
  const tDiv = tPalabra("división", e.inicio) - e.inicio;
  return (
    <>
      <Arriba top={240}>
        <Chip local={local} t0={0.1} fondo="rgba(255,255,255,0.12)" color="#fff" tam={40}>
          Domingo 20 dic · Semana 15
        </Chip>
      </Arriba>
      {/* cuenta regresiva */}
      <div style={{ position: "absolute", top: 1380, left: 0, right: 0, display: "flex", justifyContent: "center" }}>
        <div style={{ position: "relative", width: 230, height: 230 }}>
          <svg width={230} height={230} style={{ position: "absolute", inset: 0, transform: "rotate(-90deg)" }}>
            <circle cx={115} cy={115} r={100} stroke="rgba(255,255,255,0.15)" strokeWidth={12} fill="rgba(0,0,0,0.5)" />
            <circle cx={115} cy={115} r={100} stroke={AMARILLO} strokeWidth={12} fill="none" strokeDasharray={628} strokeDashoffset={628 * sub} strokeLinecap="round" />
          </svg>
          <div
            style={{
              position: "absolute",
              inset: 0,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontFamily: TITULO,
              fontSize: 130,
              color: "#fff",
              transform: `scale(${1 + (1 - sub) * 0.25 * (sub < 0.2 ? 1 : 0)})`,
            }}
          >
            {n}
          </div>
        </div>
      </div>
      <Arriba top={360}>
        <Chip local={local} t0={tUna} tam={64}>
          1 sola victoria
        </Chip>
        <Chip local={local} t0={tDiv} fondo="#fff" tam={44}>
          ¿Decide una división?
        </Chip>
      </Arriba>
    </>
  );
};

const Escena2: React.FC<{ local: number }> = ({ local }) => {
  const e = escena(2);
  const tJax = tPalabra("Jaguars", e.inicio) - e.inicio;
  const tCond = tPalabra("vencer", e.inicio) - e.inicio;
  const tCamp = tPalabra("campeones", e.inicio) - e.inicio;
  return (
    <>
      <Arriba top={240}>
        <Chip local={local} t0={0.1} fondo="#006778" color="#fff" tam={42}>
          AFC Sur
        </Chip>
        <Record eq={EQ.JAX} local={local} t0={tJax} />
        <Vs local={local} t0={tJax + 0.3} />
        <Record eq={EQ.HOU} local={local} t0={tJax + 0.5} lado="der" />
      </Arriba>
      <Abajo>
        <Chip local={local} t0={tCond} tam={50}>
          Gana o empata = campeón
        </Chip>
        {local > tCamp && (
          <Chip local={local} t0={tCamp + 0.2} fondo="#D7A22A" color="#000" tam={40}>
            Corona de la AFC Sur
          </Chip>
        )}
      </Abajo>
    </>
  );
};

const Escena3: React.FC<{ local: number }> = ({ local }) => {
  const e = escena(3);
  const tDen = 0.25;
  const tC1 = tPalabra("derrotar", e.inicio) - e.inicio;
  const tC2 = tPalabra("Patriots", e.inicio) - e.inicio;
  return (
    <>
      <Arriba top={240}>
        <Record eq={EQ.DEN} local={local} t0={tDen} />
        <Vs local={local} t0={tDen + 0.3} />
        <Record eq={EQ.LV} local={local} t0={tDen + 0.5} lado="der" />
      </Arriba>
      <Abajo top={1380}>
        <Condicion local={local} t0={tC1} icono="1" texto="Vencer a los Raiders" color="#FB4F14" />
        <Condicion local={local} t0={tC2} icono="2" texto="Patriots pierden o empatan" color={AMARILLO} />
      </Abajo>
    </>
  );
};

const Escena4: React.FC<{ local: number }> = ({ local }) => {
  const m = momentos();
  const tRec = tPalabra("victoria", escena(4).inicio) - escena(4).inicio;
  const tAmigos = tPalabra("amigos", escena(4).inicio) - escena(4).inicio;
  const f11 = frase(11);
  const tGana = f11.ini - escena(4).inicio;
  const tNoche = tPalabra("noche", f11.ini) - escena(4).inicio;
  const ocultaAmigos = local > tGana;
  return (
    <>
      <Arriba top={250}>
        <Record eq={EQ.MIA} local={local} t0={tRec} grande />
        {local > m.gb && (
          <>
            <Vs local={local} t0={m.gb + 0.1} />
            <Record eq={EQ.GB} local={local} t0={m.gb + 0.25} lado="der" />
          </>
        )}
      </Arriba>
      <Abajo top={1390}>
        {!ocultaAmigos && (
          <Chip local={local} t0={tAmigos} fondo="#0076B6" color="#fff" tam={52}>
            ¿Mejores amigos de Detroit?
          </Chip>
        )}
        {ocultaAmigos && (
          <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
            <Chip local={local} t0={tGana + 0.6} fondo="#008E97" color="#fff" tam={46}>
              Miami gana
            </Chip>
            <div style={{ fontFamily: TITULO, fontSize: 70, color: AMARILLO, opacity: interpolate(local, [tGana + 1, tGana + 1.3], [0, 1], clamp) }}>→</div>
            <Chip local={local} t0={tGana + 1.3} fondo="#0076B6" color="#fff" tam={46}>
              Lions, a un paso
            </Chip>
          </div>
        )}
        {ocultaAmigos && (
          <Chip local={local} t0={tNoche} tam={42}>
            Podría ser esa misma noche
          </Chip>
        )}
      </Abajo>
    </>
  );
};

const Escena5: React.FC<{ local: number; dur: number }> = ({ local, dur }) => {
  const e = escena(5);
  const tMin = frase(14).ini - e.inicio;
  const tDet = frase(15).ini - e.inicio;
  const tTabla = frase(15).fin - e.inicio - 0.6;
  const tabla = local > tTabla;
  const ent = useEntrada(local, tTabla);
  return (
    <>
      {!tabla && (
        <>
          <Arriba top={240}>
            <Record eq={EQ.DET} local={local} t0={0.2} />
            <Vs local={local} t0={0.5} />
            <Record eq={EQ.MIN} local={local} t0={0.7} lado="der" />
          </Arriba>
          <Abajo top={1380}>
            <Condicion local={local} t0={tMin} icono="V" texto="Minnesota gana = playoffs" color="#b07bff" />
            <Condicion local={local} t0={tDet} icono="D" texto="Detroit gana + Green Bay no gana = playoffs" color="#3aa7ff" />
          </Abajo>
        </>
      )}
      {tabla && (
        <div style={{ position: "absolute", top: 300, left: 70, right: 70, transform: `translateY(${(1 - ent) * 80}px) scale(${0.92 + ent * 0.08})`, opacity: ent }}>
          <div style={{ background: "rgba(6,6,20,0.86)", border: "3px solid rgba(255,255,255,0.15)", borderRadius: 28, padding: "36px 40px 28px", boxShadow: "0 30px 80px rgba(0,0,0,0.6)" }}>
            <div style={{ fontFamily: TITULO, fontSize: 64, color: "#fff", textAlign: "center", lineHeight: 1 }}>¿QUIÉN GANA LA NFC NORTE?</div>
            <div style={{ fontFamily: TEXTO, fontWeight: 800, fontSize: 36, color: AMARILLO, textAlign: "center", letterSpacing: 3, marginBottom: 22 }}>
              PROBABILIDAD DE GANAR LA DIVISIÓN
            </div>
            {(
              [
                ["DET", "Detroit Lions", "#3aa7ff"],
                ["MIN", "Minnesota Vikings", "#b07bff"],
              ] as const
            ).map(([k, nombre, c], i) => (
              <div key={k} style={{ marginTop: i ? 26 : 0, borderLeft: `10px solid ${c}`, paddingLeft: 22 }}>
                <div style={{ fontFamily: TITULO, fontSize: 58, color: "#fff", textTransform: "uppercase" }}>{nombre}</div>
                <BarraProb local={local} t0={tTabla + 0.4 + i * 0.5} valor={PROB[k].victoria} etiqueta="Si gana" color={c} />
                <BarraProb local={local} t0={tTabla + 0.7 + i * 0.5} valor={PROB[k].derrota} etiqueta="Si pierde" color="#ff4d6d" />
              </div>
            ))}
            <div style={{ fontFamily: TEXTO, fontWeight: 600, fontSize: 30, color: "rgba(255,255,255,0.7)", marginTop: 26, textAlign: "center" }}>
              Proyecciones previas a la jornada · NFL Next Gen Stats
            </div>
          </div>
        </div>
      )}
      {/* indicador de tiempo restante de la tabla */}
      {tabla && <div style={{ position: "absolute", left: 70, bottom: 520, height: 6, width: 940 * Math.min(1, (local - tTabla) / (dur - tTabla)), background: AMARILLO, opacity: 0.5 }} />}
    </>
  );
};

const Escena6: React.FC<{ local: number }> = ({ local }) => {
  const m = momentos();
  const tFinal = frase(18).ini - escena(6).inicio;
  const tApoyar = tPalabra("apoyar", escena(6).inicio) - escena(6).inicio;
  const ent = useEntrada(local, tFinal - 0.1);
  const pulso = 1 + Math.sin(local * 6) * 0.02;
  return (
    <>
      {local < m.choque && (
        <Arriba top={260}>
          <Chip local={local} t0={tApoyar} fondo="#008E97" color="#fff" tam={58}>
            Millones con Miami
          </Chip>
        </Arriba>
      )}
      {local > m.choque && (
        <Arriba top={250}>
          <Chip local={local} t0={m.choque + 0.15} tam={44}>
            Partidazo de la noche
          </Chip>
        </Arriba>
      )}
      {local > tFinal - 0.1 && (
        <div style={{ position: "absolute", top: 1360, left: 0, right: 0, display: "flex", justifyContent: "center", transform: `scale(${ent * pulso})` }}>
          <div style={{ display: "flex", overflow: "hidden", borderRadius: 24, boxShadow: "0 20px 70px rgba(0,0,0,0.6)" }}>
            <div style={{ background: EQ.DET.c1, padding: "18px 34px", fontFamily: TITULO, fontSize: 76, color: "#fff" }}>DETROIT</div>
            <div style={{ background: "#000", padding: "18px 20px", fontFamily: TITULO, fontSize: 76, color: AMARILLO }}>O</div>
            <div style={{ background: EQ.MIN.c1, padding: "18px 34px", fontFamily: TITULO, fontSize: 76, color: "#fff" }}>MINNESOTA</div>
          </div>
        </div>
      )}
      {local > tFinal + 1.2 && (
        <div style={{ position: "absolute", top: 1530, left: 0, right: 0, display: "flex", justifyContent: "center" }}>
          <Chip local={local} t0={tFinal + 1.2} fondo="#fff" tam={46}>
            Comenta tu pick ↓
          </Chip>
        </div>
      )}
    </>
  );
};

/* ---------------- fotografía: viñeta, grano, destellos ---------------- */
const Grado: React.FC<{ frame: number }> = ({ frame }) => (
  <>
    <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 45%, rgba(0,0,0,0) 45%, rgba(0,0,0,0.75) 100%)" }} />
    <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(0,0,0,0.55) 0%, rgba(0,0,0,0) 18%, rgba(0,0,0,0) 62%, rgba(0,0,0,0.65) 100%)" }} />
    <AbsoluteFill style={{ opacity: 0.09, mixBlendMode: "overlay" }}>
      <svg width="1080" height="1920">
        <filter id="g">
          <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed={frame % 97} />
        </filter>
        <rect width="100%" height="100%" filter="url(#g)" />
      </svg>
    </AbsoluteFill>
  </>
);

const Cabecera: React.FC = () => (
  <div style={{ position: "absolute", top: 150, left: 0, right: 0, display: "flex", justifyContent: "center" }}>
    <div style={{ display: "flex", alignItems: "center", gap: 12, fontFamily: TEXTO, fontWeight: 900, fontSize: 32, color: "#fff", letterSpacing: 4 }}>
      <div style={{ width: 14, height: 14, borderRadius: 7, background: "#ff2d55", boxShadow: "0 0 12px #ff2d55" }} />
      CURIOSIDADES NFL
    </div>
  </div>
);

/* ---------------- sonido ---------------- */
type Sfx = { t: number; f: string; v: number };
const efectos = (): Sfx[] => {
  const m = momentos();
  const s: Sfx[] = [];
  const e = (i: number) => escena(i);
  // cortes de cámara cada 2 s: whoosh suave
  for (const sc of TL.escenas) {
    for (let k = DUR_TOMA; k < sc.fin - sc.inicio - 0.5; k += DUR_TOMA) {
      if (sc.id === 4 && k < 4) continue; // escena 4: silencio
      s.push({ t: sc.inicio + k - 0.25, f: k % 4 ? "whoosh.wav" : "whoosh_baja.wav", v: 0.22 });
    }
    if (sc.id !== 1 && sc.id !== 4) s.push({ t: sc.inicio, f: "impacto.wav", v: 0.55 });
  }
  s.push({ t: 0, f: "impacto.wav", v: 0.7 });
  s.push({ t: 0.05, f: "multitud.wav", v: 0.25 });
  // cuenta regresiva
  const d1 = e(1).fin - e(1).inicio - 0.2;
  for (let k = 0; k < 10; k++) s.push({ t: (k * d1) / 10, f: k === 9 ? "tic_agudo.wav" : "tic.wav", v: 0.5 });
  // escena 2
  s.push({ t: e(2).inicio + 0.1, f: "silbato.wav", v: 0.35 });
  s.push({ t: tPalabra("Jaguars", e(2).inicio), f: "contador.wav", v: 0.5 });
  s.push({ t: e(2).inicio + m.corona, f: "riser.wav", v: 0.3 });
  s.push({ t: e(2).inicio + m.corona + 1.0, f: "impacto.wav", v: 0.6 });
  s.push({ t: e(2).inicio + m.corona + 1.0, f: "destello.wav", v: 0.6 });
  s.push({ t: e(2).inicio + m.corona + 1.0, f: "multitud.wav", v: 0.35 });
  // escena 3
  s.push({ t: e(3).inicio + 0.25, f: "contador.wav", v: 0.5 });
  s.push({ t: e(3).inicio + 0.3, f: "choque_cascos.wav", v: 0.35 });
  s.push({ t: e(3).inicio + m.boleto, f: "destello.wav", v: 0.6 });
  s.push({ t: tPalabra("derrotar", e(3).inicio), f: "tic_agudo.wav", v: 0.5 });
  s.push({ t: tPalabra("Patriots", e(3).inicio), f: "tic_agudo.wav", v: 0.5 });
  // escena 4: la música se corta
  s.push({ t: e(4).inicio, f: "golpe_grave.wav", v: 0.8 });
  s.push({ t: tPalabra("victoria", e(4).inicio), f: "golpe_grave.wav", v: 0.7 });
  s.push({ t: tPalabra("victoria", e(4).inicio) + 0.15, f: "contador.wav", v: 0.45 });
  s.push({ t: e(4).inicio + m.gb, f: "whoosh.wav", v: 0.4 });
  s.push({ t: e(4).inicio + m.lions, f: "destello.wav", v: 0.5 });
  // escena 5
  s.push({ t: e(5).inicio, f: "multitud.wav", v: 0.35 });
  s.push({ t: e(5).inicio + 0.2, f: "contador.wav", v: 0.45 });
  s.push({ t: e(5).inicio + m.rugido, f: "rugido.wav", v: 0.35 });
  s.push({ t: e(5).inicio + m.hacha, f: "cuerno.wav", v: 0.22 });
  s.push({ t: frase(15).fin - 0.6, f: "whoosh.wav", v: 0.4 });
  s.push({ t: frase(15).fin - 0.2, f: "contador.wav", v: 0.45 });
  // escena 6
  s.push({ t: e(6).inicio + m.choque - 0.75, f: "whoosh.wav", v: 0.6 });
  s.push({ t: e(6).inicio + m.choque, f: "choque_cascos.wav", v: 0.95 });
  s.push({ t: e(6).inicio + m.choque, f: "impacto.wav", v: 0.7 });
  s.push({ t: e(6).inicio + m.choque + 0.1, f: "multitud.wav", v: 0.45 });
  // cierre: rugido de león + cuerno vikingo
  const fin = frase(18).fin;
  s.push({ t: fin + 0.25, f: "rugido.wav", v: 0.95 });
  s.push({ t: fin + 1.9, f: "cuerno.wav", v: 0.8 });
  return s;
};

const Musica: React.FC = () => {
  const { fps } = useVideoConfig();
  const vol = (f: number) => {
    const t = f / fps;
    const habla = TL.frases.some((x) => t > x.ini - 0.15 && t < x.fin + 0.1);
    return habla ? 0.34 : 0.55;
  };
  return <Audio src={A("musica.wav")} volume={vol} />;
};

/* ---------------- composición ---------------- */
export const Video: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const t = frame / fps;
  const id = escenaEn(t);
  const e = escena(id);
  const local = t - e.inicio;
  const dur = e.fin - e.inicio;

  // destello blanco en cada corte de cámara (cada 2 s) y más fuerte al cambiar de escena
  const enToma = local % DUR_TOMA;
  const corte = local > 0.1 && enToma < 0.1 && !(id === 4 && local < 4) ? 1 - enToma / 0.1 : 0;
  const cambio = id > 1 ? interpolate(local, [0, 0.25], [1, 0], clamp) : interpolate(local, [0, 0.6], [1, 0], clamp);
  const zoom = 1 + (id > 1 ? interpolate(local, [0, 0.35], [0.08, 0], { ...clamp, easing: Easing.out(Easing.cubic) }) : 0);
  const negro = id === 1 ? 1 : id === 4 ? 0 : 0;

  return (
    <AbsoluteFill style={{ background: "#03040a" }}>
      <AbsoluteFill style={{ transform: `scale(${zoom})` }}>
        <ThreeCanvas width={width} height={height} gl={{ antialias: false, powerPreference: "high-performance", toneMapping: THREE.NoToneMapping }} dpr={1} shadows={{ type: THREE.PCFSoftShadowMap }}>
          <Mundo t={t} />
          <EffectComposer multisampling={0}>
            <Bloom intensity={0.55} luminanceThreshold={0.9} luminanceSmoothing={0.2} mipmapBlur radius={0.6} />
            <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
            <SMAA />
          </EffectComposer>
        </ThreeCanvas>
      </AbsoluteFill>
      <Grado frame={frame} />
      <AbsoluteFill>
        {id === 1 && <Escena1 local={local} dur={dur} />}
        {id === 2 && <Escena2 local={local} />}
        {id === 3 && <Escena3 local={local} />}
        {id === 4 && <Escena4 local={local} />}
        {id === 5 && <Escena5 local={local} dur={dur} />}
        {id === 6 && <Escena6 local={local} />}
      </AbsoluteFill>
      <Cabecera />
      <Subtitulos t={t} />
      <AbsoluteFill style={{ background: "#fff", opacity: corte * 0.35 + (id === 4 ? 0 : cambio * 0.6), pointerEvents: "none" }} />
      <AbsoluteFill style={{ background: "#000", opacity: negro * interpolate(t, [0, 0.4], [1, 0], clamp) }} />
      {id === 4 && <AbsoluteFill style={{ background: "#000", opacity: interpolate(local, [0, 0.15, 0.6], [1, 1, 0], clamp) }} />}

      <Audio src={A("voz.wav")} />
      <Musica />
      {efectos().map((s, i) => (
        <Sequence key={i} from={Math.max(0, Math.round(s.t * fps))} layout="none">
          <Audio src={A(s.f)} volume={s.v} />
        </Sequence>
      ))}
    </AbsoluteFill>
  );
};
