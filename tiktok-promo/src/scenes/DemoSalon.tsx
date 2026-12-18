import React from 'react';
import {useCurrentFrame} from 'remotion';
import {F} from '../theme';
import {Laptop, Phone, StatusBar, Tap} from '../components/Devices';
import {lerp, sp, easeIO} from '../util';
import {DemoShell, pressScale} from './DemoShell';

export const SALON_LEN = 80;
export const SALON_TAP = 58;
const ROSE = '#B4675A';
const INK = '#2A2220';

const Portrait: React.FC<{h: number; hue?: number; r?: number}> = ({h, hue = 0, r = 16}) => (
  <div
    style={{
      height: h,
      borderRadius: r,
      overflow: 'hidden',
      position: 'relative',
      background: `linear-gradient(170deg, hsl(${18 + hue},45%,82%) 0%, hsl(${12 + hue},38%,66%) 100%)`,
    }}
  >
    {/* silueta abstracta: cabello + rostro */}
    <div style={{position: 'absolute', left: '28%', top: '16%', width: '44%', height: '70%', borderRadius: '50% 50% 42% 42%', background: `hsl(${20 + hue},35%,28%)`}} />
    <div style={{position: 'absolute', left: '36%', top: '28%', width: '28%', height: '34%', borderRadius: '50%', background: `hsl(${24 + hue},48%,76%)`}} />
    <div style={{position: 'absolute', left: '18%', top: '72%', width: '64%', height: '40%', borderRadius: '50% 50% 0 0', background: `hsl(${10 + hue},25%,92%)`}} />
  </div>
);

const SitePage: React.FC<{scale: number; mobile?: boolean; f: number}> = ({scale: s, mobile, f}) => (
  <div style={{fontFamily: F.sans, color: INK, background: '#F7F1EC', width: '100%'}}>
    <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: `${18 * s}px ${28 * s}px`}}>
      <div style={{fontFamily: F.serif, fontSize: 26 * s, letterSpacing: '0.04em'}}>AURELIA</div>
      {!mobile ? (
        <div style={{display: 'flex', gap: 22 * s, fontSize: 13 * s, alignItems: 'center'}}>
          <span>Servicios</span>
          <span>Galería</span>
          <span>Equipo</span>
          <span
            style={{
              background: INK,
              color: '#fff',
              padding: `${6 * s}px ${14 * s}px`,
              borderRadius: 999,
              transform: `scale(${pressScale(f, SALON_TAP)})`,
              display: 'inline-block',
              boxShadow: f > SALON_TAP - 12 ? `0 0 0 ${4 * s}px rgba(180,103,90,0.35)` : 'none',
            }}
          >
            Reservar
          </span>
        </div>
      ) : (
        <div style={{width: 22 * s, height: 12 * s, borderTop: `${2 * s}px solid ${INK}`, borderBottom: `${2 * s}px solid ${INK}`}} />
      )}
    </div>
    <div style={{display: 'flex', flexDirection: mobile ? 'column' : 'row', gap: 26 * s, padding: `${10 * s}px ${28 * s}px ${30 * s}px`}}>
      <div style={{flex: 1, paddingTop: mobile ? 0 : 30 * s}}>
        <div style={{fontFamily: F.mono, fontSize: 11 * s, letterSpacing: '0.2em', color: ROSE}}>SALÓN DE BELLEZA · CDMX</div>
        <div style={{fontFamily: F.serif, fontSize: (mobile ? 50 : 66) * s, lineHeight: 0.98, marginTop: 10 * s}}>
          Belleza,
          <br />
          <i style={{color: ROSE}}>sin prisa.</i>
        </div>
        <div style={{fontSize: 14 * s, lineHeight: 1.5, opacity: 0.7, marginTop: 14 * s, maxWidth: 320 * s}}>
          Color, corte y cuidado con tiempo para ti. Agenda en línea en segundos.
        </div>
      </div>
      <div style={{flex: 1}}>
        <Portrait h={(mobile ? 230 : 310) * s} />
      </div>
    </div>
    <div style={{padding: `${10 * s}px ${28 * s}px`}}>
      <div style={{fontFamily: F.serif, fontSize: 34 * s, marginBottom: 12 * s}}>Servicios</div>
      {[
        ['Corte y peinado', '$450'],
        ['Color y balayage', '$1,200'],
        ['Tratamiento de keratina', '$950'],
        ['Manicure spa', '$320'],
      ].map(([n, p]) => (
        <div key={n} style={{display: 'flex', justifyContent: 'space-between', fontSize: 16 * s, padding: `${12 * s}px 0`, borderBottom: '1px solid rgba(42,34,32,0.12)'}}>
          <span>{n}</span>
          <span style={{fontFamily: F.mono}}>{p}</span>
        </div>
      ))}
    </div>
    <div style={{display: 'flex', gap: 12 * s, padding: `${24 * s}px ${28 * s}px`}}>
      {[10, -8, 22].map((h, i) => (
        <div key={i} style={{flex: 1}}>
          <Portrait h={170 * s} hue={h} r={12 * s} />
        </div>
      ))}
    </div>
  </div>
);

export const DemoSalon: React.FC = () => {
  const f = useCurrentFrame();
  const scroll = lerp(f, [10, 46], [0, 1], easeIO);
  const back = lerp(f, [46, 58], [0, 1], easeIO);
  const ph = sp(f, 6, {damping: 18, stiffness: 110});
  // cursor
  const cx = lerp(f, [8, 30, 50, SALON_TAP], [520, 640, 860, 888], easeIO);
  const cy = lerp(f, [8, 30, 50, SALON_TAP], [560, 500, 320, 288], easeIO);

  return (
    <DemoShell len={SALON_LEN} idx="03" kind="Salón de belleza" feature="sitio web">
      <Laptop w={900} style={{left: 90, top: 250}}>
        <div style={{transform: `translateY(${-scroll * 330 + back * 330}px)`}}>
          <SitePage scale={1} f={f} />
        </div>
      </Laptop>
      <Phone
        w={290}
        h={616}
        style={{left: 720, top: 640, transform: `translateY(${(1 - ph) * 500}px) rotate(${(1 - ph) * 10 + 2}deg)`}}
        screenBg="#F7F1EC"
      >
        <div style={{position: 'absolute', top: 0, left: 0, right: 0, height: 40, background: '#F7F1EC', zIndex: 30}} />
        <StatusBar time="9:41" />
        <div style={{position: 'absolute', top: 40, left: 0, right: 0, transform: `translateY(${-lerp(f, [14, 70], [0, 420], easeIO)}px)`}}>
          <SitePage scale={0.62} mobile f={f} />
        </div>
      </Phone>
      {/* cursor */}
      <svg
        width="34"
        height="34"
        viewBox="0 0 24 24"
        style={{position: 'absolute', left: cx, top: cy, transform: `scale(${pressScale(f, SALON_TAP)})`, filter: 'drop-shadow(0 4px 8px rgba(0,0,0,0.4))', zIndex: 60}}
      >
        <path d="M4 2l16 9-7 2-3 7z" fill="#fff" stroke="#111" strokeWidth="1.4" strokeLinejoin="round" />
      </svg>
      <Tap frame={f} at={SALON_TAP} x={900} y={296} />
    </DemoShell>
  );
};
