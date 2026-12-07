// Every tuning number, colour and place in the Aurelia system in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it to the
// window, so no rule below depends on the screen size.

export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** Seconds on the mission clock; charting all six bodies and docking home wins. */
export const MISSION_SECONDS = 240;

export const SHIP = {
  radius: 13,
  accel: 260,
  brake: 220,
  turn: 3.4,
  maxSpeed: 330,
  drag: 0.28,
  fuelMax: 100,
  thrustBurn: 4.5,
  brakeBurn: 2,
  hullMax: 3,
  invulnerable: 1.5,
  cargoMax: 6,
};

export const SCAN = {
  /** Scan range past a body's edge, in pixels. */
  reach: 60,
  /** The ship must be slower than this to hold a scan. */
  maxSpeed: 90,
  /** Seconds of steady scanning to chart a body. */
  seconds: 2.5,
};

export const STATION = { x: 640, y: 625, radius: 34, dockRange: 78, dockSpeed: 55 };

export const SUN = { x: 640, y: 360, radius: 46, hazard: 74 };

/** The six bodies worth charting: name, place, size, what they hold, what it is worth. */
export const BODIES = [
  { id: 'vesper', name: 'Vesper', kind: 'rocky', x: 300, y: 220, radius: 26, resource: 'Iron Ore', value: 100, sea: '#b0703a', land: '#7d4a22' },
  { id: 'nyx', name: 'Nyx', kind: 'ice', x: 820, y: 110, radius: 24, resource: 'Xenocrystals', value: 200, sea: '#9fd8e8', land: '#5d8fa8' },
  { id: 'thalassa', name: 'Thalassa', kind: 'ocean', x: 960, y: 190, radius: 30, resource: 'Water Ice', value: 120, sea: '#2f6fb2', land: '#3f9e6e' },
  { id: 'lumen', name: 'Lumen', kind: 'moon', parent: 'thalassa', orbit: 56, orbitSpeed: 0.16, angle: 0.8, radius: 13, resource: 'Organics', value: 150, sea: '#c9c2a8', land: '#8a7f5e' },
  { id: 'kestrel', name: 'Kestrel', kind: 'desert', x: 1060, y: 520, radius: 28, resource: 'Titanium', value: 140, sea: '#c98f4e', land: '#8a5a28' },
  { id: 'ionia', name: 'Ionia', kind: 'gas', x: 280, y: 540, radius: 42, resource: 'Helium-3', value: 180, sea: '#d8a05a', land: '#a86a2e' },
];

export const CANISTERS = [
  { x: 170, y: 400, fuel: 40 },
  { x: 1130, y: 380, fuel: 40 },
];

/** The asteroid belt: a ring around the sun, seeded at world creation. */
export const BELT = { inner: 315, outer: 430, count: 14, radiusMin: 7, radiusMax: 14, drift: 9 };
export const STRAYS = 4;

export const PALETTE = {
  backdrop: '#04060d',
  deep: '#0a1226',
  star: '#dfe8ff',
  nebulaA: 'rgba(124, 77, 196, 0.20)',
  nebulaB: 'rgba(46, 140, 160, 0.18)',
  nebulaC: 'rgba(198, 110, 60, 0.14)',
  sunCore: '#fff3c4',
  sunMid: '#ffb347',
  sunEdge: '#ff7a2f',
  ship: '#e8f2ff',
  shipTrim: '#ffb347',
  flame: '#ffcf5c',
  station: '#9fb4d8',
  panel: 'rgba(10, 18, 38, 0.82)',
  panelEdge: '#2a3a5c',
  text: '#eef3ff',
  muted: '#93a3c4',
  gold: '#f2c94c',
  fuel: '#58d68d',
  fuelLow: '#e5534b',
  hull: '#ff8a7a',
  scan: '#7ee2ff',
  log: '#b8c8e8',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best survey score is kept between visits (this browser only). */
export const BEST_KEY = 'starlight-survey.best';
