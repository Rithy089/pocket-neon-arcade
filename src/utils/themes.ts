export type PaletteId = 'tokyo' | 'angkor' | 'bayon' | 'khmerRoyal' | 'sunset' | 'matrix';

export interface PaletteConfig {
  name: string;
  primary: string;
  secondary: string;
  background: string;
  cost: number;
  filter: string;
  tag?: string;
}

export const PALETTES: Record<PaletteId, PaletteConfig> = {
  tokyo: {
    name: 'Tokyo Midnight',
    primary: '#00f0ff',
    secondary: '#ff007f',
    background: '#050814',
    cost: 0,
    filter: 'none',
  },
  angkor: {
    name: 'Angkor Wat Gold',
    primary: '#f5b82e',
    secondary: '#ff2e63',
    background: '#120a05',
    cost: 0,
    filter: 'sepia(0.32) saturate(1.75) hue-rotate(-14deg)',
    tag: 'CAMBODIA',
  },
  bayon: {
    name: 'Bayon Temple Jade',
    primary: '#2ee6b8',
    secondary: '#f5c542',
    background: '#061210',
    cost: 120,
    filter: 'hue-rotate(-22deg) saturate(1.25)',
    tag: 'CAMBODIA',
  },
  khmerRoyal: {
    name: 'Phnom Penh Royal',
    primary: '#ff3b6b',
    secondary: '#ffd166',
    background: '#140814',
    cost: 180,
    filter: 'hue-rotate(115deg) saturate(1.25)',
    tag: 'CAMBODIA',
  },
  sunset: {
    name: 'Synthwave Sunset',
    primary: '#ff3cac',
    secondary: '#ff8a24',
    background: '#160917',
    cost: 150,
    filter: 'hue-rotate(70deg)',
  },
  matrix: {
    name: 'Cyber Matrix',
    primary: '#39ff14',
    secondary: '#c2ff48',
    background: '#070e0b',
    cost: 250,
    filter: 'grayscale(1) sepia(1) saturate(6) hue-rotate(45deg)',
  },
};
