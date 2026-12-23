import type * as THREE from 'three';
export type Element = 'fisico' | 'solar' | 'electrico' | 'agua' | 'roca' | 'vacio' | 'viento';
export interface Hit { dmg: number; from: THREE.Vector3; dir?: THREE.Vector3; knock?: number; launch?: number; stagger?: number; element?: Element; heavy?: boolean; crit?: boolean; unblockable?: boolean; at?: THREE.Vector3; silent?: boolean; source?: unknown }
export const ELEMENT_COLOR: Record<Element, number> = { fisico: 0xffffff, solar: 0xffa030, electrico: 0x66ccff, agua: 0x3aa0ff, roca: 0xff6a2a, vacio: 0xb070ff, viento: 0xbfe0ff };
