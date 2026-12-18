import React from 'react';
import {Composition} from 'remotion';
import {Promo, PromoProps} from './Promo';

export const RemotionRoot: React.FC = () => (
  <Composition
    id="Promo"
    component={Promo}
    durationInFrames={1050}
    fps={30}
    width={1080}
    height={1920}
    defaultProps={{voice: 'ald', audio: false} as PromoProps}
  />
);
