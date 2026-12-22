import {EQ, type Equipo} from './equipos';

/** Orden y datos del episodio. Marcadores verificados en ESPN (scoreboard semana 15, 2026). */
export type Partido = {id: string; dia: string; a: Equipo; b: Equipo; pa: number; pb: number; tag?: string};

const p = (id: string, dia: string, a: Equipo, pa: number, b: Equipo, pb: number, tag?: string): Partido => ({id, dia, a, b, pa, pb, tag});

/** a = equipo a la izquierda */
export const PARTIDOS = {
  sf_lac: p('sf_lac', 'JUEVES POR LA NOCHE', EQ.SF, 31, EQ.LAC, 21),
  sea_phi: p('sea_phi', 'SÁBADO', EQ.SEA, 25, EQ.PHI, 17),
  buf_chi: p('buf_chi', 'SÁBADO POR LA NOCHE', EQ.BUF, 34, EQ.CHI, 28),
  car_cin: p('car_cin', 'DOMINGO', EQ.CAR, 45, EQ.CIN, 20),
  no_tb: p('no_tb', 'DOMINGO', EQ.NO, 32, EQ.TB, 20),
  gb_mia: p('gb_mia', 'DOMINGO', EQ.GB, 28, EQ.MIA, 7),
  jax_hou: p('jax_hou', 'DOMINGO', EQ.JAX, 16, EQ.HOU, 10),
  nyg_cle: p('nyg_cle', 'DOMINGO', EQ.NYG, 21, EQ.CLE, 13),
  bal_pit: p('bal_pit', 'DOMINGO', EQ.BAL, 13, EQ.PIT, 13, 'FINAL · TIEMPO EXTRA'),
  ten_ind: p('ten_ind', 'DOMINGO', EQ.TEN, 20, EQ.IND, 14),
  atl_wsh: p('atl_wsh', 'DOMINGO', EQ.ATL, 22, EQ.WSH, 21),
  nyj_ari: p('nyj_ari', 'DOMINGO POR LA TARDE', EQ.NYJ, 35, EQ.ARI, 14),
  dal_lar: p('dal_lar', 'DOMINGO POR LA TARDE', EQ.DAL, 23, EQ.LAR, 30),
  den_lv: p('den_lv', 'DOMINGO POR LA TARDE', EQ.DEN, 31, EQ.LV, 30),
  det_min: p('det_min', 'DOMINGO POR LA NOCHE', EQ.DET, 27, EQ.MIN, 24),
  ne_kc: p('ne_kc', 'LUNES POR LA NOCHE', EQ.NE, 16, EQ.KC, 20),
} as const;

export const ORDEN = ['gancho', ...(Object.keys(PARTIDOS) as (keyof typeof PARTIDOS)[]), 'despedida'] as const;
