import {Look} from './Character';

/** Reparto: apariencia fija para mantener continuidad entre escenas. */
export const BETO: Look = {
  skin: '#c68a5a',
  shirt: '#18a49a',
  sleeve: '#14897f',
  pants: '#2c3e66',
  shoes: '#f2f2f2',
  hair: '#1a1210',
  hairStyle: 'spiky',
  hat: 'cap_back',
  hatColor: '#d6322b',
  hoodieStrings: true,
};

export const CHUY: Look = {
  skin: '#b97a4e',
  shirt: '#8a5a3a',
  pants: '#3d3d3d',
  shoes: '#2a1b12',
  hair: '#d9d9d9',
  hairStyle: 'bald',
  mustache: '#e0e0e0',
  apron: '#f4efe6',
  belly: 1.25,
  npc: true,
};

export const DOGOS: Look = {
  skin: '#a86b42',
  shirt: '#c0392b',
  pants: '#2b2b2b',
  shoes: '#1d1d1d',
  hair: '#1a1210',
  hairStyle: 'short',
  hat: 'paper',
  hatColor: '#ffffff',
  mustache: '#1a1210',
  apron: '#ffffff',
  belly: 1.1,
  npc: true,
};

export const TIA: Look = {
  skin: '#c98d60',
  shirt: '#b04aa0',
  sleeve: '#9b3c8c',
  pants: '#b04aa0',
  skirt: '#8e3a82',
  shoes: '#3a2a20',
  hair: '#2b1a12',
  hairStyle: 'bun',
  apron: '#ffd34d',
  glasses: true,
  belly: 1.15,
  npc: true,
};

export const VAQUERO: Look = {
  skin: '#b5774a',
  shirt: '#4a78c2',
  pants: '#3a5a8a',
  shoes: '#5a3418',
  hair: '#1a1210',
  hairStyle: 'short',
  hat: 'texana',
  hatColor: '#e8d7b0',
  mustache: '#1a1210',
  npc: true,
};

export const DRIVER: Look = {
  skin: '#c08458',
  shirt: '#e0e0e0',
  pants: '#444',
  shoes: '#222',
  hair: '#8a8a8a',
  hairStyle: 'long',
  beard: '#9a9a9a',
  npc: true,
};

const SHIRTS = ['#e67e22', '#27ae60', '#8e44ad', '#2980b9', '#f1c40f', '#e74c3c', '#16a085', '#d35400', '#7f8c8d'];
const SKINS = ['#c68a5a', '#b5774a', '#d8a073', '#a86b42', '#c98d60'];
const HAIR: Look['hairStyle'][] = ['short', 'long', 'bun', 'short', 'spiky', 'bald'];

/** NPC generico determinista */
export const npcLook = (i: number): Look => ({
  skin: SKINS[i % SKINS.length],
  shirt: SHIRTS[i % SHIRTS.length],
  pants: i % 3 === 0 ? '#2c3e66' : i % 3 === 1 ? '#3b3b3b' : '#6b4f2e',
  shoes: '#222',
  hair: i % 4 === 0 ? '#3b2416' : '#1a1210',
  hairStyle: HAIR[i % HAIR.length],
  hat: i % 5 === 2 ? 'texana' : 'none',
  hatColor: '#d9c49a',
  npc: true,
  skirt: i % 6 === 3 ? '#c0392b' : undefined,
});
