/* Para onde a câmara olha em cada momento do texto e o que se mexe na
   gravura. Coordenadas da carta: 800 x 1200. */

export type Shot = [x: number, y: number, zoom: number];

export interface Scene {
  shots: Shot[]; // 0: plano geral; as outras acompanham a narrativa
  film?: boolean; // a gravura tem filme (filme.mp4); senão, tem mapa (mapa.webp)
  wind?: [strength: number, speed: number, vertical: number];
  flow?: [dx: number, dy: number, speed: number, ripple: number];
  light?: [strength: number, speed: number, flicker: number, warmth: number];
  wheel?: [x: number, y: number, radius: number, turnsPerSecond: number];
  flash?: boolean; // um único clarão, à chegada
}

const ALL: Shot = [400, 480, 1];

export const SCENES: Scene[] = [
  { film: true, shots: [ALL, [430, 330, 1.35], [520, 760, 1.1], [440, 420, 1.2]] },
  { film: true, shots: [ALL, [230, 260, 1.35], [330, 620, 1.2], [400, 420, 1.45]] },
  { film: true, shots: [ALL, [400, 370, 1.5], [400, 640, 1.22], [480, 1010, 1.4]] },
  { film: true, shots: [ALL, [370, 260, 1.5], [470, 460, 1.15], [440, 560, 1.05]] },
  { film: true, shots: [ALL, [400, 320, 1.5], [260, 520, 1.45], [400, 540, 1.08]] },
  { shots: [ALL, [370, 300, 1.5], [400, 700, 1.08], [600, 380, 1.5]], light: [0.35, 1.2, 0, 0.8] },
  { shots: [ALL, [395, 300, 1.4], [395, 520, 1.05], [395, 200, 1.5]], light: [0.4, 1.4, 0, 0.8], wind: [5, 1.1, 0.4] },
  { shots: [ALL, [400, 300, 1.5], [400, 650, 1.02], [400, 540, 1.1]], light: [0.6, 2.4, 0, 0.7], wind: [7, 1.7, 0.4] },
  { shots: [ALL, [300, 440, 1.5], [330, 680, 1.5], [520, 900, 1.3]], light: [0.3, 0.9, 0, 0.8], wind: [5, 1.2, 0.2] },
  { shots: [[290, 480, 1], [150, 370, 1.6], [330, 260, 1.55], [360, 600, 1.08]], light: [0.9, 3, 0.45, 1], wind: [4, 1.1, 0.2] },
  { shots: [ALL, [406, 663, 1.3], [400, 220, 1.45], [640, 700, 1.45], [400, 1000, 1.35]], wheel: [394, 654, 178, 0.04], wind: [5, 1, 0.5] },
  { shots: [ALL, [390, 430, 1.55], [180, 400, 1.5], [520, 560, 1.18]], light: [0.4, 1.1, 0, 0.8], wind: [6, 0.9, 0.3] },
  { shots: [ALL, [398, 960, 1.5], [398, 300, 1.35], [398, 640, 1.25]], light: [0.7, 1.3, 0, 1], wind: [8, 1.3, 0.4] },
  { shots: [ALL, [220, 330, 1.45], [500, 220, 1.5], [660, 560, 1.55]], light: [0.6, 1, 0, 1], wind: [11, 1.6, 0.5], flow: [14, 0, 0.18, 1.4] },
  { shots: [ALL, [430, 500, 1.5], [370, 230, 1.5], [330, 560, 1.12], [400, 620, 1.1]], light: [0.6, 1.1, 0, 1], wind: [6, 1.4, 0.2], flow: [-10, 22, 0.4, 2] },
  { shots: [ALL, [400, 270, 1.45], [390, 680, 1.1], [500, 620, 1.08]], light: [0.9, 3, 0.7, 1] },
  { shots: [ALL, [430, 220, 1.45], [240, 700, 1.45], [420, 1000, 1.3]], light: [0.8, 6, 0.6, 1], wind: [7, 2.4, 0.4], flash: true },
  { shots: [ALL, [400, 240, 1.35], [320, 780, 1.12], [670, 450, 1.5]], light: [0.6, 1.5, 0, 0.4], flow: [0, 24, 0.35, 2.2] },
  { shots: [ALL, [420, 330, 1.35], [400, 880, 1.35], [390, 1060, 1.5]], light: [0.5, 0.9, 0, 0.7], flow: [10, 0, 0.2, 2.6] },
  { shots: [ALL, [400, 330, 1.25], [570, 480, 1.4], [230, 560, 1.4]], light: [0.6, 1.2, 0, 1], wind: [9, 1.5, 0.3] },
  { shots: [ALL, [400, 270, 1.45], [350, 590, 1.45], [400, 640, 1.05]], light: [0.6, 1.6, 0, 1], wind: [8, 1.5, 0.5] },
  { shots: [ALL, [400, 320, 1.35], [180, 180, 1.55], [400, 600, 1]], wind: [5, 1, 0.5] },
];
