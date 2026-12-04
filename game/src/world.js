// The world of Starlight Cartographer: a survey ship, six orbiting planets,
// a home station, drifting asteroids and three anomalies. One fixed step
// advances physics, scanning, docking, damage and the win/lose checks.

import {
  ANOMALIES, ASTEROID_COUNT, COLLISION_DAMAGE, FIELD, PLANETS, POINTS_PER_ANOMALY,
  POINTS_PER_PLANET, POINTS_TO_WIN, SHIP, STATION, SUN,
} from './config.js';
import { range } from './random.js';

export const EVENT_SCAN = 1;
export const EVENT_HIT = 2;
export const EVENT_DOCK = 4;
export const EVENT_WIN = 8;
export const EVENT_LOSE = 16;

export function planetPosition(planet, time) {
  const angle = planet.angle + planet.speed * time;
  return {
    x: SUN.x + Math.cos(angle) * planet.orbit,
    y: SUN.y + Math.sin(angle) * planet.orbit,
  };
}

export function stationPosition(time) {
  const angle = STATION.angle + STATION.angularSpeed * time;
  return {
    x: SUN.x + Math.cos(angle) * STATION.orbitRadius,
    y: SUN.y + Math.sin(angle) * STATION.orbitRadius,
  };
}

function distance(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}

/** A fresh world for one run. The ship starts beside the home station. */
export function createWorld(random) {
  const stars = [];
  for (let i = 0; i < 190; i += 1) {
    stars.push({
      x: random() * FIELD.width,
      y: random() * FIELD.height,
      size: random() < 0.85 ? 1 : 2,
      twinkle: random() * Math.PI * 2,
    });
  }
  const asteroids = [];
  for (let i = 0; i < ASTEROID_COUNT; i += 1) {
    let x = 0;
    let y = 0;
    let clear = false;
    while (!clear) {
      x = range(random, 60, FIELD.width - 60);
      y = range(random, 90, FIELD.height - 40);
      clear = distance(x, y, SUN.x, SUN.y) > 130;
      for (const planet of PLANETS) {
        const p = planetPosition(planet, 0);
        if (distance(x, y, p.x, p.y) < planet.radius + 50) clear = false;
      }
    }
    asteroids.push({
      x, y,
      vx: range(random, -14, 14),
      vy: range(random, -10, 10),
      radius: range(random, 9, 21),
      spin: range(random, -0.6, 0.6),
      angle: random() * Math.PI * 2,
      shade: range(random, 0.45, 0.8),
    });
  }
  const state = {
    time: 0,
    ship: { x: SUN.x, y: SUN.y - 130, vx: 0, vy: 0, heading: -Math.PI / 2, thrusting: false },
    fuel: SHIP.fuelMax,
    hull: SHIP.hullMax,
    survey: 0,
    charted: PLANETS.map(() => false),
    anomaliesFound: ANOMALIES.map(() => false),
    scanCooldown: 0,
    scanProgress: 0,
    scanTarget: '',
    invulnerable: 0,
    docked: false,
    dockLogged: false,
    target: 1,
    log: [],
    over: false,
    won: false,
    loseReason: '',
    stars,
    asteroids,
  };
  const world = { state, random };
  log(world, 'Survey ship Wayfarer launched. Chart all six worlds, then come home.');
  return world;
}

export function log(world, text) {
  world.state.log.push({ time: world.state.time, text });
  if (world.state.log.length > 40) world.state.log.splice(0, world.state.log.length - 40);
}

/** The nearest chartable thing to the ship: a planet index, or -1 when none is close. */
export function nearestPlanet(state) {
  let best = -1;
  let bestDistance = Infinity;
  for (let i = 0; i < PLANETS.length; i += 1) {
    const p = planetPosition(PLANETS[i], state.time);
    const d = distance(state.ship.x, state.ship.y, p.x, p.y);
    if (d < bestDistance) {
      bestDistance = d;
      best = i;
    }
  }
  return best;
}

/**
 * The scan beam: holding Space (or the mouse) near a world while flying
 * slowly builds a lock. A lock takes scanSeconds on a planet, less on an
 * anomaly; drifting too fast or out of range bleeds the lock away. When a
 * lock completes, the world is charted. Returns an event bitmask.
 */
function tryScan(world, dt, scanning) {
  const { state } = world;
  if (state.scanCooldown > 0) {
    state.scanProgress = 0;
    state.scanTarget = '';
    return 0;
  }
  const speed = Math.hypot(state.ship.vx, state.ship.vy);
  let target = null;
  let seconds = SHIP.scanSeconds;
  let kind = '';
  for (let i = 0; i < PLANETS.length; i += 1) {
    if (state.charted[i]) continue;
    const p = planetPosition(PLANETS[i], state.time);
    if (distance(state.ship.x, state.ship.y, p.x, p.y) <= SHIP.scanRange) {
      target = { index: i, name: PLANETS[i].name };
      kind = 'planet';
      break;
    }
  }
  if (!target) {
    for (let i = 0; i < ANOMALIES.length; i += 1) {
      if (state.anomaliesFound[i]) continue;
      const a = ANOMALIES[i];
      if (distance(state.ship.x, state.ship.y, a.x, a.y) <= 52) {
        target = { index: i, name: a.name };
        kind = 'anomaly';
        seconds = SHIP.anomalySeconds;
        break;
      }
    }
  }
  if (!target || !scanning || speed > SHIP.scanMaxSpeed) {
    state.scanProgress = Math.max(0, state.scanProgress - dt * 0.5);
    if (state.scanProgress === 0) state.scanTarget = '';
    return 0;
  }
  state.scanTarget = target.name;
  state.scanProgress += dt / seconds;
  if (state.scanProgress < 1) return 0;
  state.scanProgress = 0;
  state.scanTarget = '';
  state.scanCooldown = SHIP.scanCooldown;
  if (kind === 'planet') {
    state.charted[target.index] = true;
    state.survey += POINTS_PER_PLANET;
    log(world, `Charted ${target.name} (+${POINTS_PER_PLANET} survey). ${PLANETS[target.index].note}`);
  } else {
    state.anomaliesFound[target.index] = true;
    state.survey += POINTS_PER_ANOMALY;
    log(world, `Scanned ${target.name} (+${POINTS_PER_ANOMALY} survey). ${ANOMALIES[target.index].note}`);
  }
  return EVENT_SCAN;
}

function chartedCount(state) {
  return state.charted.reduce((n, c) => n + (c ? 1 : 0), 0);
}

/**
 * Advance the world one fixed step. `thrust` is {x, y} in -1..1 (WASD/arrows),
 * `scan` requests a scan this step, `ambient` runs the title-screen drift
 * (planets orbit, asteroids drift, but the ship stays put and nothing is lost).
 * Returns an event bitmask.
 */
export function stepWorld(world, dt, thrust, scan, ambient) {
  const { state } = world;
  if (state.over) return 0;
  state.time += dt;
  let events = 0;

  for (const a of state.asteroids) {
    a.x += a.vx * dt;
    a.y += a.vy * dt;
    a.angle += a.spin * dt;
    if (a.x < -30) a.x = FIELD.width + 30;
    if (a.x > FIELD.width + 30) a.x = -30;
    if (a.y < -30) a.y = FIELD.height + 30;
    if (a.y > FIELD.height + 30) a.y = -30;
  }
  if (ambient) return 0;

  const ship = state.ship;
  const thrusting = (thrust.x !== 0 || thrust.y !== 0) && state.fuel > 0;
  ship.thrusting = thrusting;
  if (thrusting) {
    const len = Math.hypot(thrust.x, thrust.y) || 1;
    ship.vx += (thrust.x / len) * SHIP.thrust * dt;
    ship.vy += (thrust.y / len) * SHIP.thrust * dt;
    ship.heading = Math.atan2(thrust.y, thrust.x);
    state.fuel = Math.max(0, state.fuel - SHIP.fuelBurn * dt);
  }
  const drag = Math.exp(-SHIP.drag * dt);
  ship.vx *= drag;
  ship.vy *= drag;
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > SHIP.maxSpeed) {
    ship.vx = (ship.vx / speed) * SHIP.maxSpeed;
    ship.vy = (ship.vy / speed) * SHIP.maxSpeed;
  }
  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;
  // The Reach has an edge: the ship bounces softly off it instead of leaving.
  if (ship.x < 14) { ship.x = 14; ship.vx = Math.abs(ship.vx) * 0.5; }
  if (ship.x > FIELD.width - 14) { ship.x = FIELD.width - 14; ship.vx = -Math.abs(ship.vx) * 0.5; }
  if (ship.y < 70) { ship.y = 70; ship.vy = Math.abs(ship.vy) * 0.5; }
  if (ship.y > FIELD.height - 14) { ship.y = FIELD.height - 14; ship.vy = -Math.abs(ship.vy) * 0.5; }

  state.scanCooldown = Math.max(0, state.scanCooldown - dt);
  state.invulnerable = Math.max(0, state.invulnerable - dt);

  const station = stationPosition(state.time);
  const toStation = distance(ship.x, ship.y, station.x, station.y);
  const shipSpeed = Math.hypot(ship.vx, ship.vy);
  const wasDocked = state.docked;
  state.docked = toStation <= STATION.dockRange && shipSpeed <= STATION.dockSpeed;
  if (state.docked) {
    const before = state.fuel;
    state.fuel = Math.min(SHIP.fuelMax, state.fuel + STATION.refuelRate * dt);
    state.hull = Math.min(SHIP.hullMax, state.hull + STATION.repairRate * dt);
    if (!wasDocked) {
      events |= EVENT_DOCK;
      log(world, 'Docked at Wayfarer Station. Refuelling and patching the hull.');
    }
    if (state.fuel >= SHIP.fuelMax && before < SHIP.fuelMax && !state.dockLogged) {
      state.dockLogged = true;
      log(world, 'Tanks full. The Reach is yours again.');
    }
  } else {
    state.dockLogged = false;
  }

  events |= tryScan(world, dt, scan);

  // Asteroid impacts: a glancing hit costs hull and shoves the ship clear.
  if (state.invulnerable <= 0) {
    for (const a of state.asteroids) {
      if (distance(ship.x, ship.y, a.x, a.y) < a.radius + SHIP.radius) {
        state.hull -= COLLISION_DAMAGE;
        state.invulnerable = SHIP.invulnerable;
        const push = Math.hypot(ship.x - a.x, ship.y - a.y) || 1;
        ship.vx += ((ship.x - a.x) / push) * 140;
        ship.vy += ((ship.y - a.y) / push) * 140;
        a.vx -= ((ship.x - a.x) / push) * 30;
        a.vy -= ((ship.y - a.y) / push) * 30;
        log(world, `Asteroid strike! Hull down to ${Math.max(0, Math.round(state.hull))}.`);
        events |= EVENT_HIT;
        break;
      }
    }
  }

  // The sun is hot: brushing it scorches the hull.
  if (distance(ship.x, ship.y, SUN.x, SUN.y) < SUN.radius + SHIP.radius + 4 && state.invulnerable <= 0) {
    state.hull -= COLLISION_DAMAGE;
    state.invulnerable = SHIP.invulnerable;
    ship.vx += (ship.x - SUN.x) * 2.2;
    ship.vy += (ship.y - SUN.y) * 2.2;
    log(world, 'Solar flare graze! Hull scorched.');
    events |= EVENT_HIT;
  }

  if (state.hull <= 0) {
    state.hull = 0;
    state.over = true;
    state.won = false;
    state.loseReason = 'Hull breach. The Wayfarer broke apart among the asteroids.';
    log(world, 'Mayday. Hull breach. The survey ends here.');
    return events | EVENT_LOSE;
  }
  if (state.fuel <= 0 && shipSpeed < 6 && !state.docked) {
    state.over = true;
    state.won = false;
    state.loseReason = 'Out of fuel, adrift far from home. The survey ends here.';
    log(world, 'Fuel empty. The Wayfarer drifts, silent, among the stars.');
    return events | EVENT_LOSE;
  }
  if (chartedCount(state) === PLANETS.length && state.survey >= POINTS_TO_WIN && state.docked) {
    state.over = true;
    state.won = true;
    log(world, `Chart complete! All six worlds mapped, ${state.survey} survey points brought home.`);
    return events | EVENT_WIN;
  }
  return events;
}

export { chartedCount };
