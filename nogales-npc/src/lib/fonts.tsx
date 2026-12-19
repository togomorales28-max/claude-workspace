import React, {useEffect, useState} from 'react';
import {continueRender, delayRender, staticFile} from 'remotion';

const FONTS = [
  {family: 'Luckiest Guy', file: 'fonts/LuckiestGuy-Regular.ttf'},
  {family: 'Press Start 2P', file: 'fonts/PressStart2P-Regular.ttf'},
];

let loaded: Promise<void> | null = null;
const loadAll = () => {
  if (!loaded) {
    loaded = Promise.all(
      FONTS.map(async (f) => {
        const face = new FontFace(f.family, `url(${staticFile(f.file)})`);
        await face.load();
        document.fonts.add(face);
      }),
    ).then(() => undefined);
  }
  return loaded;
};

/** No renderiza nada hasta que las fuentes esten listas (los letreros 3D las usan) */
export const FontGate: React.FC<{children: React.ReactNode}> = ({children}) => {
  const [ok, setOk] = useState(false);
  const [handle] = useState(() => delayRender('fuentes'));
  useEffect(() => {
    loadAll().then(() => {
      setOk(true);
      continueRender(handle);
    });
  }, [handle]);
  return ok ? <>{children}</> : null;
};
