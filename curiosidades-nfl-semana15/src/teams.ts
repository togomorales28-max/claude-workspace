// Colores de cada equipo (sin logos oficiales: identidad propia de Curiosidades NFL)
export type Team = {abbr: string; name: string; city: string; shell: string; mask: string; stripe: string; accent: string};
export const T: Record<string, Team> = {
  CAR: {abbr: 'CAR', name: 'Panthers', city: 'Carolina', shell: '#0085CA', mask: '#101820', stripe: '#BFC0BF', accent: '#0085CA'},
  CIN: {abbr: 'CIN', name: 'Bengals', city: 'Cincinnati', shell: '#FB4F14', mask: '#111111', stripe: '#111111', accent: '#FB4F14'},
  NO: {abbr: 'NO', name: 'Saints', city: 'New Orleans', shell: '#D3BC8D', mask: '#101820', stripe: '#101820', accent: '#D3BC8D'},
  TB: {abbr: 'TB', name: 'Buccaneers', city: 'Tampa Bay', shell: '#A71930', mask: '#34302B', stripe: '#FF7900', accent: '#D50A0A'},
  JAX: {abbr: 'JAX', name: 'Jaguars', city: 'Jacksonville', shell: '#101820', mask: '#006778', stripe: '#D7A22A', accent: '#00A3AD'},
  HOU: {abbr: 'HOU', name: 'Texans', city: 'Houston', shell: '#03202F', mask: '#A71930', stripe: '#A71930', accent: '#A71930'},
  BAL: {abbr: 'BAL', name: 'Ravens', city: 'Baltimore', shell: '#241773', mask: '#111111', stripe: '#9E7C0C', accent: '#6A4FD8'},
  PIT: {abbr: 'PIT', name: 'Steelers', city: 'Pittsburgh', shell: '#101820', mask: '#FFB612', stripe: '#FFB612', accent: '#FFB612'},
  GB: {abbr: 'GB', name: 'Packers', city: 'Green Bay', shell: '#FFB612', mask: '#203731', stripe: '#203731', accent: '#2E6B3E'},
  MIA: {abbr: 'MIA', name: 'Dolphins', city: 'Miami', shell: '#F4F4F4', mask: '#008E97', stripe: '#FC4C02', accent: '#008E97'},
  NYG: {abbr: 'NYG', name: 'Giants', city: 'New York', shell: '#0B2265', mask: '#A5ACAF', stripe: '#A71930', accent: '#1E4BC8'},
  CLE: {abbr: 'CLE', name: 'Browns', city: 'Cleveland', shell: '#FF3C00', mask: '#311D00', stripe: '#311D00', accent: '#FF3C00'},
  TEN: {abbr: 'TEN', name: 'Titans', city: 'Tennessee', shell: '#0C2340', mask: '#4B92DB', stripe: '#C8102E', accent: '#4B92DB'},
  IND: {abbr: 'IND', name: 'Colts', city: 'Indianapolis', shell: '#F4F4F4', mask: '#002C5F', stripe: '#002C5F', accent: '#2A6BC7'},
  ATL: {abbr: 'ATL', name: 'Falcons', city: 'Atlanta', shell: '#101820', mask: '#A71930', stripe: '#A71930', accent: '#E0162B'},
  WAS: {abbr: 'WAS', name: 'Commanders', city: 'Washington', shell: '#5A1414', mask: '#FFB612', stripe: '#FFB612', accent: '#A53030'},
  NYJ: {abbr: 'NYJ', name: 'Jets', city: 'New York', shell: '#125740', mask: '#F4F4F4', stripe: '#F4F4F4', accent: '#1F8A5F'},
  ARI: {abbr: 'ARI', name: 'Cardinals', city: 'Arizona', shell: '#F4F4F4', mask: '#97233F', stripe: '#97233F', accent: '#C8264F'},
  LAR: {abbr: 'LAR', name: 'Rams', city: 'Los Angeles', shell: '#003594', mask: '#FFA300', stripe: '#FFD100', accent: '#2A62D6'},
  DAL: {abbr: 'DAL', name: 'Cowboys', city: 'Dallas', shell: '#869397', mask: '#041E42', stripe: '#041E42', accent: '#2C5FA8'},
  DEN: {abbr: 'DEN', name: 'Broncos', city: 'Denver', shell: '#FB4F14', mask: '#002244', stripe: '#002244', accent: '#FB4F14'},
  LV: {abbr: 'LV', name: 'Raiders', city: 'Las Vegas', shell: '#A5ACAF', mask: '#000000', stripe: '#000000', accent: '#A5ACAF'},
};
// Resultados oficiales — domingo 20 de diciembre de 2026, semana 15 (sin juego nocturno)
export const RESULTADOS: [string, number, string, number][] = [
  ['CAR', 45, 'CIN', 20], ['NO', 32, 'TB', 20], ['JAX', 16, 'HOU', 10], ['BAL', 13, 'PIT', 13],
  ['GB', 28, 'MIA', 7], ['NYG', 21, 'CLE', 13], ['TEN', 20, 'IND', 14], ['ATL', 22, 'WAS', 21],
  ['NYJ', 35, 'ARI', 14], ['LAR', 30, 'DAL', 23], ['DEN', 31, 'LV', 30],
];
export const YELLOW = '#FFD60A';
