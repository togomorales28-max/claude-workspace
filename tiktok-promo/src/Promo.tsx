import React from 'react';
import {AbsoluteFill, Audio, Sequence, staticFile} from 'remotion';
import {C, D, F, S, useLocalFonts} from './theme';
import {Grain} from './components/Atmosphere';
import {Captions} from './components/Captions';
import {S1Hook} from './scenes/S1Hook';
import {S2Problem} from './scenes/S2Problem';
import {S3Solution} from './scenes/S3Solution';
import {DemoFood} from './scenes/DemoFood';
import {DemoBarber} from './scenes/DemoBarber';
import {DemoSalon} from './scenes/DemoSalon';
import {DemoShop} from './scenes/DemoShop';
import {S5Close} from './scenes/S5Close';
import capsAld from './captions-ald.json';
import capsClaude from './captions-claude.json';
import capsMiVoz from './captions-mivoz.json';

export type PromoProps = {voice: 'ald' | 'claude' | 'mivoz'; audio: boolean};

export const Promo: React.FC<PromoProps> = ({voice, audio}) => {
  useLocalFonts();
  const caps = voice === 'mivoz' ? capsMiVoz : voice === 'claude' ? capsClaude : capsAld;
  return (
    <AbsoluteFill style={{background: C.ink, fontFamily: F.sans, ['--mono' as string]: F.mono}}>
      <Sequence from={S.hook[0]} durationInFrames={126}>
        <S1Hook />
      </Sequence>
      <Sequence from={S.problem[0]} durationInFrames={166}>
        <S2Problem />
      </Sequence>
      <Sequence from={S.solution[0]} durationInFrames={214}>
        <S3Solution />
      </Sequence>
      {/* demo: fondo común */}
      <Sequence from={D.food[0] - 4} durationInFrames={S.demo[1] - D.food[0] + 30}>
        <AbsoluteFill style={{background: 'radial-gradient(70% 45% at 50% 55%, #1b1a20 0%, #0B0B0D 75%)'}} />
      </Sequence>
      <Sequence from={D.food[0] - 4} durationInFrames={D.food[1] - D.food[0] + 16}>
        <DemoFood />
      </Sequence>
      <Sequence from={D.barber[0] - 4} durationInFrames={D.barber[1] - D.barber[0] + 16}>
        <DemoBarber />
      </Sequence>
      <Sequence from={D.salon[0] - 4} durationInFrames={D.salon[1] - D.salon[0] + 16}>
        <DemoSalon />
      </Sequence>
      <Sequence from={D.shop[0] - 4} durationInFrames={D.shop[1] - D.shop[0] + 26}>
        <DemoShop />
      </Sequence>
      <Sequence from={S.close[0]} durationInFrames={S.close[1] - S.close[0]}>
        <S5Close />
      </Sequence>
      <Captions words={caps.words} />
      <Grain />
      {audio && <Audio src={staticFile(`mix-${voice}.wav`)} />}
    </AbsoluteFill>
  );
};
