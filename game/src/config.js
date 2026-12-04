// Starlight Cartographer: every tuning number, name and colour in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it to the
// window, so no rule below depends on the screen size. All names are invented.

export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display rate. */
export const STEP = 1 / 60;

/** The sun at the heart of the Aurelia Reach. */
export const SUN = { x: 640, y: 392, radius: 46 };

export const SHIP = {
  radius: 11,
  thrust: 260,
  maxSpeed: 280,
  drag: 0.22,
  fuelMax: 100,
  fuelBurn: 6.5,
  hullMax: 100,
  scanRange: 86,
  /** Hold still this slowly to scan: faster than this and the beam will not lock. */
  scanMaxSpeed: 60,
  /** Seconds of holding the scan on one world to chart it; anomalies take less. */
  scanSeconds: 2.5,
  anomalySeconds: 1.5,
  scanCooldown: 1.0,
  invulnerable: 1.5,
};

/** Home station: a slow orbit close to the sun. Dock here to refuel and repair. */
export const STATION = {
  orbitRadius: 82,
  angle: -0.9,
  angularSpeed: 0.02,
  dockRange: 58,
  dockSpeed: 70,
  refuelRate: 26,
  repairRate: 6,
};

/**
 * The six worlds of the Aurelia Reach, innermost first. Each one is worth
 * 20 survey points the first time it is charted, and carries a short field
 * note for the ship's log.
 */
export const PLANETS = [
  { name: 'Vess', orbit: 112, radius: 25, angle: 0.4, speed: 0.055, colour: '#e2574c', dark: '#8e2f27', ring: false, note: 'Ember world. Rivers of cooling lava, no water, rich in rare metals.' },
  { name: 'Talune', orbit: 168, radius: 30, angle: 2.4, speed: 0.042, colour: '#3fb8a6', dark: '#1f6f66', ring: false, note: 'Ocean world. One continent, deep blue seas, storm bands at the poles.' },
  { name: 'Kestrel', orbit: 222, radius: 24, angle: 4.4, speed: 0.033, colour: '#e0a33c', dark: '#8a5f1c', ring: false, note: 'Dune world. Ancient riverbeds under the sand, wind-carved mesas.' },
  { name: 'Mirelle', orbit: 276, radius: 38, angle: 1.2, speed: 0.026, colour: '#8b6fd8', dark: '#4d3588', ring: true, note: 'Ringed gas giant. Its moons hide warm vents under the ice.' },
  { name: 'Ostran', orbit: 322, radius: 27, angle: 5.3, speed: 0.021, colour: '#7ec8f0', dark: '#3d6f96', ring: false, note: 'Ice world. Geysers on the night side, auroras over the caps.' },
  { name: 'Pyrrhos', orbit: 366, radius: 31, angle: 3.1, speed: 0.017, colour: '#7cc46a', dark: '#3f7034', ring: false, note: 'Jungle world. Canopy covers ninety percent of the surface.' },
];

/** Floating anomalies worth 10 survey points each when scanned up close. */
export const ANOMALIES = [
  { name: 'Derelict Probe', x: 210, y: 150, radius: 14, note: 'A silent probe from an earlier expedition. Its recorder still holds star charts.' },
  { name: 'Comet Halcyon', x: 1090, y: 130, radius: 16, note: 'A bright comet, tail streaming. Ice samples date back to the system birth.' },
  { name: 'Crystal Field', x: 1120, y: 610, radius: 16, note: 'A drifting field of singing crystals. They hum in the ship radio band.' },
];

export const ASTEROID_COUNT = 14;
export const POINTS_PER_PLANET = 20;
export const POINTS_PER_ANOMALY = 10;
export const POINTS_TO_WIN = 100;
export const COLLISION_DAMAGE = 12;

/** Where the best chart (most planets charted) is kept between visits. */
export const BEST_KEY = 'starlight-cartographer.best';

export const PALETTE = {
  backdrop: '#05070f',
  star: '#dfe6ff',
  panel: 'rgba(10, 16, 32, 0.82)',
  panelEdge: '#2c3a5e',
  text: '#eef1f5',
  muted: '#9aa7c2',
  accent: '#ffd166',
  good: '#7cc46a',
  warn: '#e0a33c',
  bad: '#e2574c',
  fuel: '#ffd166',
  hull: '#7cc46a',
  survey: '#7ec8f0',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';
