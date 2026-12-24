import {AbsoluteFill, Composition, Folder, Sequence} from 'remotion';
import './lib/marca';
import {ORDEN} from './data/episodio';
import {frames} from './lib/tiempo';
import {FPS} from './lib/marca';
import {Gancho} from './escenas/Gancho';
import {GbChi} from './escenas/GbChi';
import {BufDen} from './escenas/BufDen';
import {LarSea} from './escenas/LarSea';
import {Despedida} from './escenas/Despedida';

const ESCENAS: Record<(typeof ORDEN)[number], React.FC> = {gancho: Gancho, gb_chi: GbChi, buf_den: BufDen, lar_sea: LarSea, despedida: Despedida};

/** Episodio completo sin audio, para revisar en Remotion Studio. El render final une los segmentos (scripts/render.mjs). */
const Episodio: React.FC = () => {
  let ini = 0;
  return (
    <AbsoluteFill>
      {ORDEN.map((id) => {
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
    <Composition id="episodio" component={Episodio} width={1080} height={1920} fps={FPS} durationInFrames={ORDEN.reduce((n, id) => n + frames(id), 0)} />
    <Folder name="escenas">
      {ORDEN.map((id) => <Composition key={id} id={id.replace(/_/g, '-')} component={ESCENAS[id]} width={1080} height={1920} fps={FPS} durationInFrames={frames(id)} />)}
    </Folder>
  </>
);
