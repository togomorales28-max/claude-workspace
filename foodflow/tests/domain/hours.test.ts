import { describe, expect, it } from 'vitest';
import { describeOpenStatus, localTime, openStatus } from '@shared/hours.ts';
import type { OpeningHours } from '@shared/types.ts';

const TZ = 'America/Mexico_City'; // UTC-6 sin horario de verano desde 2022
// 2026-06-03 es miércoles (3).
const at = (local: string) => new Date(`${local}-06:00`);

const weekdays: OpeningHours[] = [1, 2, 3, 4, 5].map((d) => ({ weekday: d, opens_at: '09:00', closes_at: '22:00' }));
const lateFriday: OpeningHours[] = [{ weekday: 5, opens_at: '18:00', closes_at: '02:00' }];

describe('horarios', () => {
  it('convierte a la hora local del restaurante', () => {
    expect(localTime(at('2026-06-03T09:30:00'), TZ)).toEqual({ weekday: 3, minutes: 570 });
  });

  it('abierto dentro del horario', () => {
    const s = openStatus(weekdays, TZ, at('2026-06-03T13:00:00'));
    expect(s).toEqual({ open: true, closes_at: '22:00' });
    expect(describeOpenStatus(s)).toBe('Abierto · cierra a las 22:00');
  });

  it('cerrado antes de abrir: abre hoy', () => {
    const s = openStatus(weekdays, TZ, at('2026-06-03T07:00:00'));
    expect(describeOpenStatus(s)).toBe('Cerrado · abre hoy a las 09:00');
  });

  it('cerrado en la noche: abre mañana', () => {
    expect(describeOpenStatus(openStatus(weekdays, TZ, at('2026-06-03T23:00:00')))).toBe('Cerrado · abre mañana a las 09:00');
  });

  it('fin de semana: abre el lunes', () => {
    expect(describeOpenStatus(openStatus(weekdays, TZ, at('2026-06-06T12:00:00')))).toBe('Cerrado · abre el lunes a las 09:00');
  });

  it('turno que cruza la medianoche', () => {
    expect(openStatus(lateFriday, TZ, at('2026-06-06T01:30:00')).open).toBe(true); // sábado 01:30
    expect(openStatus(lateFriday, TZ, at('2026-06-06T02:30:00')).open).toBe(false);
  });

  it('turno de sábado que cruza a domingo', () => {
    const sat: OpeningHours[] = [{ weekday: 6, opens_at: '20:00', closes_at: '03:00' }];
    expect(openStatus(sat, TZ, at('2026-06-07T01:00:00')).open).toBe(true); // domingo 01:00
  });

  it('sin horario configurado: cerrado', () => {
    expect(describeOpenStatus(openStatus([], TZ))).toBe('Cerrado');
  });
});
