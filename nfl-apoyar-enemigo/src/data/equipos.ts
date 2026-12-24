/** Colores de equipo y marcas propias (iniciales). No se usan logotipos oficiales. */
export type Equipo = {
  id: string;
  ciudad: string;
  nombre: string;
  /** color del casco */
  casco: string;
  /** franja central y letras del casco */
  franja: string;
  letras: string;
  rejilla: string;
  /** color de panel y su tinta */
  panel: string;
  tinta: string;
};
const e = (id: string, ciudad: string, nombre: string, casco: string, franja: string, letras: string, rejilla: string, panel: string, tinta = '#ffffff'): Equipo =>
  ({id, ciudad, nombre, casco, franja, letras, rejilla, panel, tinta});

export const EQ = {
  SF: e('SF', 'San Francisco', '49ers', '#b3995d', '#aa0000', '#aa0000', '#8d8d8d', '#aa0000'),
  LAC: e('LAC', 'Los Ángeles', 'Chargers', '#f4f6f8', '#ffc20e', '#0080c6', '#ffc20e', '#0080c6'),
  SEA: e('SEA', 'Seattle', 'Seahawks', '#0b2545', '#69be28', '#c3cbd1', '#0b2545', '#0b2545'),
  PHI: e('PHI', 'Filadelfia', 'Eagles', '#004c54', '#a5acaf', '#e4e9ea', '#101417', '#004c54'),
  BUF: e('BUF', 'Buffalo', 'Bills', '#f4f6f8', '#c60c30', '#00338d', '#e9ecef', '#00338d'),
  CHI: e('CHI', 'Chicago', 'Bears', '#0b162a', '#c83803', '#e2510f', '#0b162a', '#c83803'),
  CAR: e('CAR', 'Carolina', 'Panthers', '#a9b0b5', '#101820', '#0085ca', '#101820', '#0085ca'),
  CIN: e('CIN', 'Cincinnati', 'Bengals', '#fb4f14', '#111111', '#111111', '#111111', '#fb4f14'),
  NO: e('NO', 'Nueva Orleans', 'Saints', '#cdb67f', '#101820', '#101820', '#101820', '#b39a5b', '#101820'),
  TB: e('TB', 'Tampa Bay', 'Buccaneers', '#6d6158', '#d50a0a', '#ff4a2e', '#1c1a19', '#b30b0b'),
  GB: e('GB', 'Green Bay', 'Packers', '#ffb612', '#203731', '#203731', '#203731', '#203731'),
  MIA: e('MIA', 'Miami', 'Dolphins', '#f4f6f8', '#fc4c02', '#008e97', '#e9ecef', '#008e97'),
  JAX: e('JAX', 'Jacksonville', 'Jaguars', '#101820', '#d7a22a', '#d7a22a', '#101820', '#006778'),
  HOU: e('HOU', 'Houston', 'Texans', '#03202f', '#a71930', '#f4f6f8', '#a71930', '#a71930'),
  NYG: e('NYG', 'Nueva York', 'Giants', '#0b2265', '#a71930', '#f4f6f8', '#9ba1a8', '#0b2f8a'),
  CLE: e('CLE', 'Cleveland', 'Browns', '#ff3c00', '#311d00', '#f4f6f8', '#311d00', '#4a2c08'),
  BAL: e('BAL', 'Baltimore', 'Ravens', '#15131c', '#5a3fb0', '#c9a24a', '#15131c', '#33208a'),
  PIT: e('PIT', 'Pittsburgh', 'Steelers', '#141414', '#ffb612', '#ffb612', '#141414', '#ffb612', '#141414'),
  TEN: e('TEN', 'Tennessee', 'Titans', '#f4f6f8', '#0c2340', '#4b92db', '#0c2340', '#2f78c4'),
  IND: e('IND', 'Indianápolis', 'Colts', '#f4f6f8', '#002c5f', '#002c5f', '#9ba1a8', '#002c5f'),
  ATL: e('ATL', 'Atlanta', 'Falcons', '#141414', '#a71930', '#e0304c', '#141414', '#a71930'),
  WSH: e('WSH', 'Washington', 'Commanders', '#5a1414', '#ffb612', '#ffb612', '#ffb612', '#5a1414'),
  NYJ: e('NYJ', 'Nueva York', 'Jets', '#125740', '#f4f6f8', '#f4f6f8', '#0d3b2c', '#125740'),
  ARI: e('ARI', 'Arizona', 'Cardinals', '#f4f6f8', '#97233f', '#97233f', '#2b2b2b', '#97233f'),
  DAL: e('DAL', 'Dallas', 'Cowboys', '#aeb6bd', '#003594', '#003594', '#8b939a', '#003594'),
  LAR: e('LAR', 'Los Ángeles', 'Rams', '#003594', '#ffd100', '#ffd100', '#003594', '#ffd100', '#003594'),
  DEN: e('DEN', 'Denver', 'Broncos', '#0a2343', '#fb4f14', '#fb4f14', '#0a2343', '#fb4f14'),
  LV: e('LV', 'Las Vegas', 'Raiders', '#b3b9bd', '#101010', '#101010', '#8b939a', '#1a1a1a'),
  DET: e('DET', 'Detroit', 'Lions', '#b0b7bc', '#0076b6', '#0076b6', '#0b4f78', '#0076b6'),
  MIN: e('MIN', 'Minnesota', 'Vikings', '#4f2683', '#ffc62f', '#ffc62f', '#d8d8d8', '#4f2683'),
  NE: e('NE', 'Nueva Inglaterra', 'Patriots', '#b0b7bc', '#c60c30', '#002244', '#c60c30', '#002244'),
  KC: e('KC', 'Kansas City', 'Chiefs', '#d3122f', '#ffb81c', '#f4f6f8', '#e9ecef', '#d3122f'),
} as const satisfies Record<string, Equipo>;
