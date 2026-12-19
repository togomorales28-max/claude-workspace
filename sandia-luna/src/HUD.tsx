import React from 'react';
import {backOut, clamp, easeInOut, easeOut, lerp, range, smooth} from './lib';

type Fonts = {MONT: string; MONO: string};
const CYAN = '#7ff3ff';
const RED = '#ff4d5e';
const GREEN = '#7dff9a';

const PHASES = [
  {t0: 0, t1: 3, n: '00', name: 'HIPÓTESIS'},
  {t0: 3, t1: 9, n: '01', name: 'SIEMBRA'},
  {t0: 9, t1: 15, n: '02', name: 'EXPOSICIÓN AL VACÍO'},
  {t0: 15, t1: 23, n: '03', name: 'HÁBITAT PRESURIZADO'},
  {t0: 23, t1: 33, n: '04', name: 'CRECIMIENTO ACELERADO'},
  {t0: 33, t1: 40.3, n: '05', name: 'COSECHA'},
];

const fmt = (n: number, d = 1) => n.toFixed(d).replace('.', ',');

export const dayAt = (t: number) => {
  if (t < 23.6) return 0;
  if (t < 33) return Math.floor(70 * range(23.6, 32.8, t));
  return Math.floor(70 + 20 * easeOut(range(33, 36.8, t)));
};

const Row = ({k, v, color = '#e8f6ff', o = 1, mono}: {k: string; v: string; color?: string; o?: number; mono: string}) => (
  <div style={{display: 'flex', justifyContent: 'space-between', gap: 24, opacity: o, fontFamily: mono, fontSize: 25, lineHeight: '38px'}}>
    <span style={{color: 'rgba(200,235,255,0.65)'}}>{k}</span>
    <span style={{color, fontWeight: 700}}>{v}</span>
  </div>
);

export const HUD = ({t, fonts}: {t: number; fonts: Fonts}) => {
  const {MONT, MONO} = fonts;
  const intro = easeOut(range(0.0, 0.6, t));
  const outro = range(40.4, 41.2, t);
  const hudO = intro * (1 - 0.85 * outro);

  // lecturas físicas
  const pressure = t < 19.4 ? 0 : t < 40.4 ? 101.3 * easeInOut(range(19.4, 20.6, t)) : 101.3 * (1 - range(40.4, 41, t));
  let temp = 121;
  let tempLabel = 'T. SUPERFICIE';
  if (t > 5.5 && t < 15) {
    tempLabel = 'T. AGUA';
    temp = t < 9.3 ? 20 : t < 11.4 ? lerp(20, 2, range(9.3, 11.4, t)) : lerp(2, -18, range(11.4, 14, t));
  } else if (t >= 15 && t < 40.4) {
    tempLabel = 'T. INTERIOR';
    temp = t < 21.8 ? -20 : lerp(-20, 24, easeInOut(range(21.8, 22.6, t)));
  }
  let h2o = '—';
  let h2oC = '#e8f6ff';
  if (t > 5.5 && t < 9.3) h2o = 'LÍQUIDA';
  else if (t >= 9.3 && t < 11.4) (h2o = 'EBULLICIÓN'), (h2oC = RED);
  else if (t >= 11.4 && t < 15) (h2o = 'HIELO + VAPOR'), (h2oC = RED);
  else if (t >= 20 && t < 40.4) (h2o = 'ESTABLE'), (h2oC = GREEN);
  const germ = t < 23.7 ? 0 : Math.round(100 * range(23.7, 24.4, t));

  const phase = PHASES.find((p) => t >= p.t0 && t < p.t1);
  const pIn = phase ? backOut(range(phase.t0 + 0.05, phase.t0 + 0.5, t), 1.4) : 0;

  // advertencia (escena 3)
  const warn = t > 7.1 && t < 14.8 ? smooth(7.1, 7.4, t) * (1 - smooth(14.4, 14.8, t)) : 0;
  const blink = 0.65 + 0.35 * Math.abs(Math.sin(t * 5));

  // lista del invernadero (escena 4)
  const checks = [
    {at: 19.2, k: 'ESTRUCTURA SELLADA'},
    {at: 20.6, k: 'PRESIÓN 101 kPa'},
    {at: 20.9, k: 'AGUA'},
    {at: 21.4, k: 'NUTRIENTES'},
    {at: 21.8, k: 'ILUMINACIÓN'},
    {at: 22.6, k: 'TEMPERATURA 24 °C'},
  ];
  const listO = smooth(15.8, 16.3, t) * (1 - smooth(22.9, 23.3, t));

  const day = dayAt(t);
  const dayO = smooth(23.4, 23.9, t) * (1 - smooth(39.8, 40.3, t));
  const cost = Math.round(1_000_000 * Math.pow(easeOut(range(37.5, 39.6, t)), 1.6));
  const costO = smooth(37.4, 37.8, t) * (1 - smooth(40.0, 40.4, t));

  // título gancho (0-3 s)
  const titleIn = (i: number) => backOut(range(0.15 + i * 0.12, 0.6 + i * 0.12, t), 1.6);
  const titleO = 1 - smooth(2.4, 2.9, t);
  const words = ['¿QUÉ PASARÍA SI', 'PLANTARAS UNA', 'SANDÍA', 'EN LA LUNA?'];

  // cierre
  const endIn = backOut(range(41.3, 41.9, t), 1.5);

  const cardStyle: React.CSSProperties = {
    background: 'rgba(4,14,24,0.55)',
    border: '1.5px solid rgba(127,243,255,0.35)',
    borderRadius: 14,
    padding: '16px 22px',
    backdropFilter: 'blur(6px)',
    boxShadow: '0 0 30px rgba(0,180,255,0.12)',
  };

  const timeStr = `T+${String(Math.floor(t / 60)).padStart(2, '0')}:${fmt(t % 60, 2).padStart(5, '0')}`;

  return (
    <div style={{position: 'absolute', inset: 0, pointerEvents: 'none'}}>
      {/* viñeta + líneas de escaneo */}
      <div style={{position: 'absolute', inset: 0, background: 'radial-gradient(ellipse at 50% 45%, rgba(0,0,0,0) 55%, rgba(0,0,0,0.62) 100%)'}} />
      <div style={{position: 'absolute', inset: 0, opacity: 0.06, backgroundImage: 'repeating-linear-gradient(0deg, #fff 0px, #fff 1px, transparent 1px, transparent 4px)'}} />
      <div style={{position: 'absolute', inset: 0, opacity: 0.05 * hudO, backgroundImage: `linear-gradient(${CYAN} 1px, transparent 1px), linear-gradient(90deg, ${CYAN} 1px, transparent 1px)`, backgroundSize: '90px 90px'}} />

      <div style={{position: 'absolute', inset: 0, opacity: hudO}}>
        {/* esquinas */}
        {[
          {top: 40, left: 40, b: 'borderTop borderLeft'},
          {top: 40, right: 40, b: 'borderTop borderRight'},
          {bottom: 40, left: 40, b: 'borderBottom borderLeft'},
          {bottom: 40, right: 40, b: 'borderBottom borderRight'},
        ].map((c, i) => {
          const st: React.CSSProperties = {position: 'absolute', width: 70, height: 70, ...c};
          c.b.split(' ').forEach((k) => ((st as any)[k] = `4px solid ${CYAN}`));
          delete (st as any).b;
          return <div key={i} style={st} />;
        })}

        {/* barra superior */}
        <div style={{position: 'absolute', top: 72, left: 80, right: 80, display: 'flex', justifyContent: 'space-between', fontFamily: MONO, fontSize: 24, color: 'rgba(200,240,255,0.85)', letterSpacing: 2}}>
          <span>SIM·LUNA // CITRULLUS LANATUS</span>
          <span>
            <span style={{color: RED, opacity: 0.5 + 0.5 * Math.round((Math.sin(t * 4) + 1) / 2)}}>●</span> {timeStr}
          </span>
        </div>

        {/* fase */}
        {phase && t > 2.9 && (
          <div style={{position: 'absolute', top: 128, left: 80, transform: `translateX(${(1 - pIn) * -60}px)`, opacity: clamp(pIn), display: 'flex', alignItems: 'center', gap: 16}}>
            <div style={{background: CYAN, color: '#00131c', fontFamily: MONO, fontWeight: 700, fontSize: 24, padding: '4px 12px', borderRadius: 6}}>FASE {phase.n}</div>
            <div style={{fontFamily: MONT, fontWeight: 800, fontSize: 34, color: '#fff', letterSpacing: 1.5, textShadow: '0 2px 12px rgba(0,0,0,0.8)'}}>{phase.name}</div>
          </div>
        )}

        {/* panel de lecturas */}
        {t > 2.9 && (
          <div style={{position: 'absolute', top: 200, left: 80, width: 470, ...cardStyle, opacity: smooth(2.9, 3.4, t)}}>
            <Row mono={MONO} k="GRAVEDAD" v="1,62 m/s²" />
            <Row mono={MONO} k="PRESIÓN" v={`${fmt(pressure, 1)} kPa`} color={pressure < 50 ? RED : GREEN} />
            <Row mono={MONO} k={tempLabel} v={`${temp > 0 ? '+' : ''}${Math.round(temp)} °C`} color={t > 22.4 && t < 40.4 ? GREEN : '#ffd27f'} />
            <Row mono={MONO} k="H₂O" v={h2o} color={h2oC} />
            <Row mono={MONO} k="GERMINACIÓN" v={`${germ} %`} color={germ > 0 ? GREEN : 'rgba(232,246,255,0.8)'} />
          </div>
        )}

        {/* advertencia */}
        {warn > 0 && (
          <div style={{position: 'absolute', top: 470, left: 80, right: 80, opacity: warn, transform: `scale(${0.9 + 0.1 * backOut(range(7.1, 7.5, t))})`, transformOrigin: 'left center'}}>
            <div style={{...cardStyle, border: `2px solid ${RED}`, background: 'rgba(40,0,6,0.6)', boxShadow: `0 0 40px rgba(255,40,60,${0.35 * blink})`}}>
              <div style={{fontFamily: MONO, fontWeight: 700, fontSize: 28, color: RED, opacity: blink}}>⚠ ALERTA · SIN ATMÓSFERA</div>
              <div style={{fontFamily: MONT, fontWeight: 800, fontSize: 32, color: '#fff', marginTop: 6}}>
                {t < 9.3 ? 'PRESIÓN ≈ 0 kPa' : t < 11.4 ? 'EL AGUA HIERVE…' : '…Y LO QUE QUEDA SE CONGELA'}
              </div>
            </div>
          </div>
        )}

        {/* lista de comprobación del invernadero */}
        {listO > 0 && (
          <div style={{position: 'absolute', top: 470, left: 80, width: 520, ...cardStyle, opacity: listO}}>
            <div style={{fontFamily: MONO, fontSize: 22, color: CYAN, marginBottom: 8, letterSpacing: 2}}>SOPORTE VITAL</div>
            {checks.map((c, i) => {
              const ok = t >= c.at;
              const pop = backOut(range(c.at, c.at + 0.3, t), 2.2);
              return (
                <div key={i} style={{display: 'flex', alignItems: 'center', gap: 14, fontFamily: MONO, fontSize: 25, lineHeight: '40px', color: ok ? '#fff' : 'rgba(255,255,255,0.4)'}}>
                  <span style={{display: 'inline-flex', width: 30, height: 30, borderRadius: 7, border: `2px solid ${ok ? GREEN : 'rgba(255,255,255,0.35)'}`, alignItems: 'center', justifyContent: 'center', color: GREEN, fontWeight: 700, fontSize: 22, transform: `scale(${ok ? 0.6 + 0.4 * pop : 1})`, background: ok ? 'rgba(125,255,154,0.15)' : 'transparent'}}>
                    {ok ? '✓' : ''}
                  </span>
                  {c.k}
                </div>
              );
            })}
          </div>
        )}

        {/* contador de días */}
        {dayO > 0 && (
          <div style={{position: 'absolute', top: 200, right: 80, textAlign: 'right', opacity: dayO, ...cardStyle}}>
            <div style={{fontFamily: MONO, fontSize: 22, color: CYAN, letterSpacing: 3}}>TIMELAPSE ×86400</div>
            <div style={{fontFamily: MONT, fontWeight: 900, fontSize: 96, color: '#fff', lineHeight: '104px', fontVariantNumeric: 'tabular-nums'}}>
              DÍA {String(day).padStart(2, '0')}
            </div>
            <div style={{height: 8, background: 'rgba(255,255,255,0.15)', borderRadius: 4, overflow: 'hidden', marginTop: 6}}>
              <div style={{width: `${(day / 90) * 100}%`, height: '100%', background: `linear-gradient(90deg, ${GREEN}, #ffd84d)`}} />
            </div>
            <div style={{fontFamily: MONO, fontSize: 21, color: 'rgba(220,240,255,0.75)', marginTop: 8}}>
              {day < 8 ? 'GERMINACIÓN' : day < 35 ? 'RAÍCES + HOJAS' : day < 50 ? 'FLORACIÓN' : day < 58 ? 'POLINIZACIÓN MANUAL' : day < 88 ? 'FRUTO EN DESARROLLO' : 'LISTA PARA COSECHAR'}
            </div>
          </div>
        )}

        {/* costo */}
        {costO > 0 && (
          <div style={{position: 'absolute', top: 470, right: 80, textAlign: 'right', opacity: costO, ...cardStyle, border: '1.5px solid rgba(255,216,77,0.6)', transform: `scale(${backOut(range(37.4, 37.8, t), 1.6)})`, transformOrigin: 'right top'}}>
            <div style={{fontFamily: MONO, fontSize: 21, color: '#ffd84d', letterSpacing: 2}}>COSTO ESTIMADO*</div>
            <div style={{fontFamily: MONT, fontWeight: 900, fontSize: 62, color: '#fff', fontVariantNumeric: 'tabular-nums'}}>
              ${cost.toLocaleString('es-MX')}+
            </div>
            <div style={{fontFamily: MONO, fontSize: 18, color: 'rgba(255,255,255,0.55)'}}>*transporte + hábitat · cifra ilustrativa</div>
          </div>
        )}
      </div>

      {/* título gancho */}
      {titleO > 0 && (
        <div style={{position: 'absolute', top: 190, left: 0, right: 0, textAlign: 'center', opacity: titleO}}>
          {words.map((w, i) => (
            <div
              key={i}
              style={{
                fontFamily: MONT,
                fontWeight: 900,
                fontSize: w === 'SANDÍA' ? 150 : 74,
                lineHeight: w === 'SANDÍA' ? '150px' : '86px',
                color: w === 'SANDÍA' ? '#ff4f6d' : '#fff',
                letterSpacing: w === 'SANDÍA' ? 4 : 1,
                transform: `translateY(${(1 - clamp(titleIn(i))) * 40}px) scale(${0.7 + 0.3 * titleIn(i)})`,
                opacity: clamp(titleIn(i) * 1.5),
                textShadow: w === 'SANDÍA' ? '0 0 40px rgba(255,79,109,0.55), 0 6px 0 #6b0f20' : '0 4px 18px rgba(0,0,0,0.9)',
              }}
            >
              {w}
            </div>
          ))}
        </div>
      )}

      {/* cierre */}
      {t > 41.2 && (
        <div style={{position: 'absolute', top: 230, left: 0, right: 0, textAlign: 'center', transform: `scale(${endIn})`, opacity: clamp(endIn)}}>
          <div style={{fontFamily: MONT, fontWeight: 900, fontSize: 104, lineHeight: '112px', color: '#fff', textShadow: '0 6px 26px rgba(0,0,0,0.9)'}}>
            ¿TE LA
            <br />
            <span style={{color: '#ff4f6d', textShadow: '0 0 40px rgba(255,79,109,0.6), 0 6px 0 #6b0f20'}}>COMERÍAS?</span>
          </div>
          <div style={{fontFamily: MONO, fontSize: 30, color: CYAN, marginTop: 24, letterSpacing: 3, opacity: smooth(42, 42.5, t)}}>
            ↓ COMENTA ABAJO ↓
          </div>
        </div>
      )}
    </div>
  );
};
