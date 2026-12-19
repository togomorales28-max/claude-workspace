import timeline from '../data/timeline.json';

export const FPS = timeline.fps;
export const TOTAL_FRAMES = timeline.totalFrames;

export type SceneName = keyof typeof timeline.scenes;

export type TLItem = {
  id: string;
  scene: string;
  type: string;
  start: number;
  dur: number;
  speech?: number;
  speaker?: string;
  sub?: string;
  file?: string;
  startFrame: number;
  durFrames: number;
};

export const ITEMS = timeline.items as TLItem[];

export const scene = (name: SceneName) => timeline.scenes[name];

const byId: Record<string, TLItem> = Object.fromEntries(ITEMS.map((i) => [i.id, i]));

/** Item absoluto */
export const item = (id: string): TLItem => {
  const it = byId[id];
  if (!it) throw new Error('item no existe ' + id);
  return it;
};

/** Frame de inicio de un item relativo al inicio de su escena */
export const at = (id: string) => {
  const it = item(id);
  return it.startFrame - timeline.scenes[it.scene as SceneName].startFrame;
};
/** Frame de fin (fin de la voz) relativo a su escena */
export const end = (id: string) => at(id) + item(id).durFrames;

export const sceneLen = (name: SceneName) =>
  timeline.scenes[name].endFrame - timeline.scenes[name].startFrame;

/** Lineas habladas activas en un frame relativo a escena (para lip-sync) */
export const speaking = (sceneName: SceneName, f: number, speaker: string) => {
  const s0 = timeline.scenes[sceneName].startFrame;
  return ITEMS.some(
    (i) =>
      i.type === 'line' &&
      i.speaker?.startsWith(speaker) &&
      f + s0 >= i.startFrame &&
      f + s0 < i.startFrame + i.durFrames,
  );
};
