import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {C, F} from '../theme';
import {Phone, StatusBar} from '../components/Devices';
import {MetaLabel} from '../components/Atmosphere';
import {lerp, sp, rnd, easeIn} from '../util';

export const MSGS: {at: number; who: string; text: string; app: 'chat' | 'cal' | 'pay'; add: number}[] = [
  {at: 6, who: 'Carlos M.', text: 'Hola! Quiero 2 hamburguesas dobles para llevar', app: 'chat', add: 1},
  {at: 21, who: 'Ana Ruiz', text: '¿Tienes espacio hoy a las 5 para corte?', app: 'chat', add: 2},
  {at: 33, who: 'Mariana', text: '¿Me pasas el menú porfa?', app: 'chat', add: 3},
  {at: 43, who: '+52 55 3184 2290', text: '¿Cuánto cuesta el envío a la colonia Roma?', app: 'chat', add: 2},
  {at: 52, who: 'Luis', text: 'Ya hice la transferencia, ¿me confirmas?', app: 'pay', add: 4},
  {at: 60, who: 'Sofía', text: '¿Puedo cambiar mi cita al jueves?', app: 'cal', add: 3},
  {at: 67, who: 'Jorge', text: '¿Siguen abiertos? Nadie contesta', app: 'chat', add: 5},
  {at: 73, who: 'Pedido · Valeria', text: '3 tacos al pastor, 1 horchata grande', app: 'chat', add: 6},
  {at: 79, who: 'Daniel', text: '¿Hola?', app: 'chat', add: 4},
  {at: 84, who: 'Fer', text: 'Necesito cotización para 40 personas', app: 'chat', add: 6},
  {at: 89, who: 'Ana Ruiz', text: '??', app: 'chat', add: 5},
  {at: 93, who: 'Paola', text: 'Quiero reservar para el sábado', app: 'cal', add: 6},
];

const AppIcon: React.FC<{app: string}> = ({app}) => {
  const bg = app === 'chat' ? 'linear-gradient(160deg,#5BE37D,#1FAF4B)' : app === 'cal' ? '#fff' : 'linear-gradient(160deg,#6E8BFF,#3B55E6)';
  return (
    <div style={{width: 40, height: 40, borderRadius: 11, background: bg, display: 'grid', placeItems: 'center', flexShrink: 0}}>
      {app === 'chat' && (
        <svg width="24" height="24" viewBox="0 0 24 24">
          <path d="M12 3C6.9 3 3 6.5 3 10.8c0 2.4 1.2 4.5 3.2 5.9L5.5 21l4.1-2.4c.8.2 1.6.2 2.4.2 5.1 0 9-3.5 9-7.9S17.1 3 12 3z" fill="#fff" />
        </svg>
      )}
      {app === 'cal' && (
        <div style={{textAlign: 'center', lineHeight: 1}}>
          <div style={{fontSize: 8, color: C.warn, fontWeight: 700}}>JUE</div>
          <div style={{fontSize: 19, color: '#111', fontWeight: 600}}>18</div>
        </div>
      )}
      {app === 'pay' && <div style={{color: '#fff', fontWeight: 800, fontSize: 20}}>$</div>}
    </div>
  );
};

export const S1Hook: React.FC = () => {
  const f = useCurrentFrame();
  const arrived = MSGS.filter((m) => f >= m.at);
  const unread = arrived.reduce((a, m) => a + m.add, 0);
  // vibración háptica tras cada mensaje
  const last = arrived[arrived.length - 1];
  const since = last ? f - last.at : 99;
  const shake = since < 8 ? Math.sin(since * 2.6) * (8 - since) * 0.9 : 0;

  const push = lerp(f, [0, 110], [0.9, 1.0]);
  const out = lerp(f, [104, 124], [0, 1], easeIn);
  const camScale = push + out * 1.4;
  const rotY = lerp(f, [0, 110], [-14, -4]);
  const rotX = lerp(f, [0, 110], [10, 4]);
  const intro = sp(f, 0, {damping: 20, stiffness: 90});

  const bigN = sp(f, last ? last.at : 0, {damping: 10, stiffness: 300, mass: 0.4});

  return (
    <AbsoluteFill style={{background: C.ink, overflow: 'hidden'}}>
      <AbsoluteFill
        style={{
          background: `radial-gradient(circle at 50% 46%, rgba(255,91,54,${0.10 + arrived.length * 0.012}) 0%, rgba(11,11,13,0) 55%)`,
        }}
      />
      {/* contador gigante detrás */}
      <div
        style={{
          position: 'absolute',
          right: 40,
          top: 120,
          fontFamily: F.serif,
          fontStyle: 'italic',
          fontSize: 420,
          lineHeight: 1,
          color: C.paper,
          opacity: 0.07 + Math.min(arrived.length, 12) * 0.006,
          transform: `scale(${0.96 + bigN * 0.04})`,
          letterSpacing: '-0.04em',
        }}
      >
        {unread}
      </div>
      <MetaLabel style={{left: 70, top: 168, opacity: lerp(f, [4, 16], [0, 1]), fontFamily: F.mono}}>
        <span style={{color: C.coral}}>●</span>&nbsp; {String(unread).padStart(2, '0')} mensajes sin leer
      </MetaLabel>

      <AbsoluteFill
        style={{
          perspective: 1800,
          filter: out > 0 ? `blur(${out * 18}px)` : undefined,
          opacity: 1 - out * 0.9,
        }}
      >
        <Phone
          screenBg="#000"
          style={{
            left: 305,
            top: 230,
            transform: `translateX(${shake}px) translateY(${(1 - intro) * 220}px) scale(${camScale}) rotateY(${rotY}deg) rotateX(${rotX}deg)`,
            transformOrigin: '50% 40%',
          }}
        >
          {/* fondo de pantalla de bloqueo */}
          <AbsoluteFill
            style={{
              background:
                'radial-gradient(120% 70% at 20% 10%, #5a2e22 0%, rgba(0,0,0,0) 60%), radial-gradient(90% 60% at 90% 90%, #2a2240 0%, rgba(0,0,0,0) 60%), #121014',
            }}
          />
          <StatusBar dark time="12:47" />
          <div style={{position: 'absolute', top: 80, width: '100%', textAlign: 'center', color: '#fff', fontFamily: F.sans}}>
            <div style={{fontSize: 17, fontWeight: 500, opacity: 0.75}}>martes 17 de diciembre</div>
            <div style={{fontSize: 92, fontWeight: 600, letterSpacing: '-0.03em', lineHeight: 1.05}}>12:47</div>
          </div>
          {/* pila de notificaciones */}
          {arrived
            .slice()
            .reverse()
            .map((m, i) => {
              const k = sp(f, m.at, {damping: 15, stiffness: 200, mass: 0.7});
              // posición: las nuevas arriba, cada nueva empuja las demás
              const newer = arrived.filter((x) => x.at > m.at);
              let y = 0;
              newer.forEach((x) => {
                y += 92 * sp(f, x.at, {damping: 16, stiffness: 180, mass: 0.7});
              });
              const depth = i;
              const fade = depth > 5 ? Math.max(0, 1 - (depth - 5) * 0.35) : 1;
              return (
                <div
                  key={m.at}
                  style={{
                    position: 'absolute',
                    left: 14,
                    right: 14,
                    top: 250 + y,
                    height: 84,
                    borderRadius: 22,
                    background: 'rgba(48,44,48,0.78)',
                    border: '1px solid rgba(255,255,255,0.08)',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 12,
                    padding: '0 14px',
                    fontFamily: F.sans,
                    color: '#fff',
                    opacity: Math.min(1, k * 1.4) * fade,
                    transform: `translateY(${(1 - k) * -40}px) scale(${0.9 + k * 0.1 - Math.max(0, depth - 5) * 0.03})`,
                    boxShadow: '0 10px 30px rgba(0,0,0,0.35)',
                  }}
                >
                  <AppIcon app={m.app} />
                  <div style={{flex: 1, minWidth: 0}}>
                    <div style={{display: 'flex', justifyContent: 'space-between', fontSize: 15, fontWeight: 600}}>
                      <span>{m.who}</span>
                      <span style={{opacity: 0.5, fontWeight: 400, fontSize: 13}}>ahora</span>
                    </div>
                    <div style={{fontSize: 14.5, opacity: 0.85, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', marginTop: 2}}>
                      {m.text}
                    </div>
                  </div>
                </div>
              );
            })}
        </Phone>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
