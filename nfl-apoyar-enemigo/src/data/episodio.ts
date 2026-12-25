import {EQ, type Equipo} from './equipos';

/** Datos verificados en ESPN el 24/12/2026 (scoreboard semana 16 y standings). Horas del Centro de México (UTC-6). */
export type Partido = {id: string; visita: Equipo; local: Equipo; rv: [number, number]; rl: [number, number]; hora: string; ampm: string};

export const PARTIDOS = {
  gb_chi: {id: 'gb_chi', visita: EQ.GB, local: EQ.CHI, rv: [8, 6], rl: [11, 3], hora: '12:00', ampm: 'PM'},
  buf_den: {id: 'buf_den', visita: EQ.BUF, local: EQ.DEN, rv: [12, 2], rl: [11, 3], hora: '3:30', ampm: 'PM'},
  lar_sea: {id: 'lar_sea', visita: EQ.LAR, local: EQ.SEA, rv: [8, 6], rl: [9, 5], hora: '7:15', ampm: 'PM'},
} as const satisfies Record<string, Partido>;

export const ORDEN = ['gancho', 'gb_chi', 'buf_den', 'lar_sea', 'despedida'] as const;
export const ENTRADA: Record<(typeof ORDEN)[number], string> = {gancho: '#0076b6', gb_chi: '#203731', buf_den: '#00338d', lar_sea: '#003594', despedida: '#ffd21f'};
