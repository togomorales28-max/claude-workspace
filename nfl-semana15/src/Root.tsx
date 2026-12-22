import {AbsoluteFill, Composition, Folder, Sequence} from 'remotion';
import './lib/marca';
import {ORDEN} from './data/episodio';
import {frames} from './lib/tiempo';
import {FPS} from './lib/marca';
import {Gancho} from './escenas/Gancho';
import {SfLac} from './escenas/SfLac';
import {SeaPhi} from './escenas/SeaPhi';
import {BufChi} from './escenas/BufChi';
import {CarCin} from './escenas/CarCin';
import {NoTb} from './escenas/NoTb';
import {GbMia} from './escenas/GbMia';
import {JaxHou} from './escenas/JaxHou';
import {NygCle} from './escenas/NygCle';
import {BalPit} from './escenas/BalPit';
import {TenInd} from './escenas/TenInd';
import {AtlWsh} from './escenas/AtlWsh';
import {NyjAri} from './escenas/NyjAri';
import {DalLar} from './escenas/DalLar';
import {DenLv} from './escenas/DenLv';
import {DetMin} from './escenas/DetMin';
import {LISTO, MondayNightFootball} from './escenas/MondayNightFootball';
import {Despedida} from './escenas/Despedida';

const ESCENAS: Record<(typeof ORDEN)[number], React.FC> = {
  gancho: Gancho, sf_lac: SfLac, sea_phi: SeaPhi, buf_chi: BufChi, car_cin: CarCin, no_tb: NoTb, gb_mia: GbMia, jax_hou: JaxHou,
  nyg_cle: NygCle, bal_pit: BalPit, ten_ind: TenInd, atl_wsh: AtlWsh, nyj_ari: NyjAri, dal_lar: DalLar, den_lv: DenLv, det_min: DetMin,
  ne_kc: MondayNightFootball, despedida: Despedida,
};
const activas = ORDEN.filter((id) => frames(id) > 0 && (id !== 'ne_kc' || LISTO));

/** Episodio completo sin audio, útil para revisar en Remotion Studio. El render final une los segmentos (scripts/render.mjs). */
const Episodio: React.FC = () => {
  let ini = 0;
  return (
    <AbsoluteFill>
      {activas.map((id) => {
        const C = ESCENAS[id];
        const from = ini;
        ini += frames(id);
        return <Sequence key={id} from={from} durationInFrames={frames(id)} name={id}><C /></Sequence>;
      })}
    </AbsoluteFill>
  );
};

export const Root: React.FC = () => (
  <>
    <Composition id="episodio" component={Episodio} width={1080} height={1920} fps={FPS} durationInFrames={activas.reduce((n, id) => n + frames(id), 0)} />
    <Folder name="escenas">
      {activas.map((id) => <Composition key={id} id={id.replace(/_/g, '-')} component={ESCENAS[id]} width={1080} height={1920} fps={FPS} durationInFrames={frames(id)} />)}
    </Folder>
  </>
);
