import React from 'react';
import {useCurrentFrame} from 'remotion';
import {F} from '../theme';
import {Phone, StatusBar, Tap} from '../components/Devices';
import {lerp, sp} from '../util';
import {DemoShell, pressScale} from './DemoShell';

export const BARBER_LEN = 78;
export const BARBER_TAPS = [16, 32, 48];
const GOLD = '#D9B26F';

export const DemoBarber: React.FC = () => {
  const f = useCurrentFrame();
  const [t1, t2, t3] = BARBER_TAPS;
  const days = [
    ['Lun', 15],
    ['Mar', 16],
    ['Mié', 17],
    ['Jue', 18],
    ['Vie', 19],
  ] as const;
  const dayK = sp(f, t1, {damping: 16, stiffness: 220});
  const selX = lerp(dayK, [0, 1], [2, 3], (t) => t); // de Mié a Jue
  const slotsK = sp(f, t1 + 2, {damping: 18, stiffness: 160});
  const slotSel = f >= t2 ? sp(f, t2, {damping: 12, stiffness: 300, mass: 0.5}) : 0;
  const conf = sp(f, t3 + 3, {damping: 16, stiffness: 150});
  const ring = lerp(f, [t3 + 6, t3 + 20], [0, 1]);
  const slots = ['10:00', '11:30', '13:00', '15:00', '16:30', '17:30', '18:30', '19:00'];
  const off = [1, 3, 6];
  const PX = 318;
  const PY = 243;
  const dayW = (444 - 44 - 4 * 8) / 5;
  const slotW = (444 - 44 - 2 * 10) / 3;

  return (
    <DemoShell len={BARBER_LEN} idx="02" kind="Barbería" feature="citas automáticas">
      <Phone style={{left: 305, top: 230}} screenBg="#0F0F10">
        <StatusBar dark />
        <div style={{position: 'absolute', inset: 0, padding: '64px 22px 0', fontFamily: F.sans, color: '#F2F0EC'}}>
          <div style={{fontFamily: F.mono, fontSize: 13, letterSpacing: '0.2em', color: GOLD}}>NAVAJA · BARBER STUDIO</div>
          <div style={{fontFamily: F.serif, fontSize: 44, lineHeight: 1.05, marginTop: 6}}>Reserva tu cita</div>
          <div
            style={{
              marginTop: 18,
              borderRadius: 20,
              border: `1px solid ${GOLD}`,
              padding: '16px 18px',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              background: 'rgba(217,178,111,0.08)',
            }}
          >
            <div>
              <div style={{fontSize: 19, fontWeight: 600}}>Corte + barba</div>
              <div style={{fontSize: 14, opacity: 0.55, marginTop: 3}}>45 min · con Iván</div>
            </div>
            <div style={{fontSize: 20, fontWeight: 700, color: GOLD}}>$250</div>
          </div>
          <div style={{fontSize: 14, opacity: 0.55, margin: '22px 0 10px'}}>Diciembre</div>
          <div style={{position: 'relative', display: 'flex', gap: 8}}>
            <div
              style={{
                position: 'absolute',
                left: selX * (dayW + 8),
                top: 0,
                width: dayW,
                height: 84,
                borderRadius: 18,
                background: GOLD,
              }}
            />
            {days.map(([d, n], i) => {
              const sel = Math.round(selX) === i;
              return (
                <div
                  key={d}
                  style={{
                    position: 'relative',
                    width: dayW,
                    height: 84,
                    borderRadius: 18,
                    border: '1px solid rgba(255,255,255,0.1)',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: sel ? '#0F0F10' : '#F2F0EC',
                    transform: `scale(${i === 3 ? pressScale(f, t1) : 1})`,
                  }}
                >
                  <div style={{fontSize: 13, opacity: 0.7}}>{d}</div>
                  <div style={{fontSize: 24, fontWeight: 700}}>{n}</div>
                </div>
              );
            })}
          </div>
          <div style={{fontSize: 14, opacity: 0.55, margin: '22px 0 10px'}}>Horarios disponibles</div>
          <div style={{display: 'flex', flexWrap: 'wrap', gap: 10}}>
            {slots.map((s, i) => {
              const k = Math.max(0, Math.min(1, slotsK * 1.6 - i * 0.08));
              const isSel = s === '17:30' && slotSel > 0;
              const disabled = off.includes(i);
              return (
                <div
                  key={s}
                  style={{
                    width: slotW,
                    height: 54,
                    borderRadius: 14,
                    display: 'grid',
                    placeItems: 'center',
                    fontSize: 18,
                    fontWeight: 600,
                    fontVariantNumeric: 'tabular-nums',
                    border: `1px solid ${isSel ? GOLD : 'rgba(255,255,255,0.14)'}`,
                    background: isSel ? GOLD : 'transparent',
                    color: isSel ? '#0F0F10' : disabled ? 'rgba(255,255,255,0.25)' : '#F2F0EC',
                    textDecoration: disabled ? 'line-through' : 'none',
                    opacity: k,
                    transform: `translateY(${(1 - k) * 14}px) scale(${isSel ? 0.9 + 0.1 * slotSel : 1})`,
                  }}
                >
                  {s}
                </div>
              );
            })}
          </div>
          <div
            style={{
              marginTop: 26,
              height: 66,
              borderRadius: 20,
              background: f >= t2 ? '#F2F0EC' : 'rgba(255,255,255,0.12)',
              color: f >= t2 ? '#0F0F10' : 'rgba(255,255,255,0.4)',
              display: 'grid',
              placeItems: 'center',
              fontSize: 19,
              fontWeight: 700,
              transform: `scale(${pressScale(f, t3)})`,
            }}
          >
            Confirmar · Jue 18, 17:30
          </div>
        </div>
        {/* confirmación */}
        <div
          style={{
            position: 'absolute',
            inset: 0,
            background: '#0F0F10',
            clipPath: `circle(${conf * 150}% at 50% 88%)`,
            fontFamily: F.sans,
            color: '#F2F0EC',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            textAlign: 'center',
            padding: 30,
          }}
        >
          <svg width="130" height="130" viewBox="0 0 130 130">
            <circle cx="65" cy="65" r="58" fill="none" stroke={GOLD} strokeWidth="3" strokeDasharray="365" strokeDashoffset={365 * (1 - ring)} transform="rotate(-90 65 65)" />
            <path d="M42 67 l16 16 l32 -36" fill="none" stroke={GOLD} strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" strokeDasharray="80" strokeDashoffset={80 * (1 - lerp(f, [t3 + 12, t3 + 22], [0, 1]))} />
          </svg>
          <div style={{fontFamily: F.serif, fontSize: 46, marginTop: 20}}>Cita confirmada</div>
          <div style={{fontSize: 20, opacity: 0.7, marginTop: 8}}>Jueves 18 dic · 17:30 · Iván</div>
          <div
            style={{
              marginTop: 28,
              padding: '14px 20px',
              borderRadius: 16,
              background: 'rgba(217,178,111,0.12)',
              color: GOLD,
              fontSize: 16,
              display: 'flex',
              gap: 10,
              alignItems: 'center',
              opacity: lerp(f, [t3 + 16, t3 + 24], [0, 1]),
            }}
          >
            <svg width="18" height="18" viewBox="0 0 24 24">
              <path d="M12 3a6 6 0 00-6 6v4l-2 3h16l-2-3V9a6 6 0 00-6-6zm-2 15a2 2 0 004 0" stroke={GOLD} strokeWidth="2" fill="none" />
            </svg>
            Recordatorio automático 1 h antes
          </div>
        </div>
      </Phone>
      <Tap frame={f} at={t1} x={PX + 22 + 3 * (dayW + 8) + dayW / 2} y={PY + 64 + 18 + 48 + 18 + 82 + 22 + 17 + 10 + 42} dark />
      <Tap frame={f} at={t2} x={PX + 22 + 2 * (slotW + 10) + slotW / 2} y={PY + 64 + 18 + 48 + 18 + 82 + 49 + 84 + 49 + 64 + 27} dark />
      <Tap frame={f} at={t3} x={PX + 222} y={PY + 64 + 18 + 48 + 18 + 82 + 49 + 84 + 49 + 64 * 3 + 26 + 33 - 10} dark />
    </DemoShell>
  );
};
