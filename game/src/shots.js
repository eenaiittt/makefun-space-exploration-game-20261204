// The screenshot scenes behind ?shot=start|play|scan|end. Each one plays the
// real rules forward from a fresh world for a fixed time, steered by a simple
// autopilot (fly to the nearest uncharted world, scan it, refuel when low,
// then come home), so each frame is what a real game really looks like and
// the same seed always gives the same frame.

import { PLANETS, SHIP, STEP } from './config.js';
import { EVENT_LOSE, EVENT_WIN, chartedCount, planetPosition, stationPosition, stepWorld } from './world.js';
import { SCREEN_LOSE, SCREEN_PLAY, SCREEN_TITLE, SCREEN_WIN } from './render.js';

const SAMPLE = STEP;
const START_SECONDS = 6;
const PLAY_SECONDS = 16;
const SCAN_SECONDS = 150;
const END_LIMIT_SECONDS = 480;

/**
 * Steer the ship toward `point` with a capped approach speed: thrust along
 * the gap between the velocity we want and the velocity we have.
 */
function steerTo(state, point, approachSpeed) {
  const dx = point.x - state.ship.x;
  const dy = point.y - state.ship.y;
  const dist = Math.hypot(dx, dy) || 1;
  const wantVx = (dx / dist) * Math.min(approachSpeed, dist * 1.6);
  const wantVy = (dy / dist) * Math.min(approachSpeed, dist * 1.6);
  const ex = wantVx - state.ship.vx;
  const ey = wantVy - state.ship.vy;
  const len = Math.hypot(ex, ey);
  if (len < 12) return { x: 0, y: 0 };
  return { x: ex / len, y: ey / len };
}

/** The autopilot's next move: a thrust vector and whether to scan now. */
function autopilot(world) {
  const { state } = world;
  const station = stationPosition(state.time);
  const homeDist = Math.hypot(state.ship.x - station.x, state.ship.y - station.y);
  const allCharted = chartedCount(state) === PLANETS.length;

  // Come home when the chart is done, or when the tanks run low.
  if (allCharted || (state.fuel < 34 && chartedCount(state) > 0)) {
    if (state.docked) return { thrust: { x: 0, y: 0 }, scan: false };
    return { thrust: steerTo(state, station, 200), scan: false };
  }
  // Nearest world we have not charted yet, aimed at where it will be.
  let target = -1;
  let best = Infinity;
  for (let i = 0; i < PLANETS.length; i += 1) {
    if (state.charted[i]) continue;
    const p = planetPosition(PLANETS[i], state.time);
    const d = Math.hypot(state.ship.x - p.x, state.ship.y - p.y);
    if (d < best) {
      best = d;
      target = i;
    }
  }
  if (target === -1) return { thrust: { x: 0, y: 0 }, scan: false };
  state.target = target;
  const planet = PLANETS[target];
  const ahead = planetPosition(planet, state.time + Math.min(1.2, best / 220));
  // In scan range, brake to a near-hold and run the beam; the lock needs
  // slow flight, so a fast pass never charts anything.
  if (best <= SHIP.scanRange) {
    return { thrust: steerTo(state, planetPosition(planet, state.time), 30), scan: true };
  }
  return { thrust: steerTo(state, ahead, 250), scan: false };
}

/**
 * Set `world` to the named scene (start, play, scan or end; any other name
 * is start) and return the screen to draw over it and the best chart to show.
 */
export function stageShot(name, world) {
  if (name !== 'play' && name !== 'scan' && name !== 'end') {
    for (let i = 0; i < START_SECONDS / STEP; i += 1) {
      stepWorld(world, STEP, { x: 0, y: 0 }, false, true);
    }
    return { screen: SCREEN_TITLE, best: 0 };
  }
  const limit = name === 'end' ? END_LIMIT_SECONDS : name === 'scan' ? SCAN_SECONDS : PLAY_SECONDS;
  const wantCharted = name === 'scan' ? 3 : PLANETS.length;
  for (let i = 0; i < limit / STEP; i += 1) {
    const move = autopilot(world);
    const events = stepWorld(world, STEP, move.thrust, move.scan, false);
    if (events & (EVENT_WIN | EVENT_LOSE)) break;
    // Stop mid-lock on the third world, so the frame shows the scan beam
    // working (arc and percentage) instead of a finished chart.
    if (name === 'scan' && (chartedCount(world.state) >= wantCharted
      || (chartedCount(world.state) === 2 && world.state.scanProgress > 0.45))) break;
  }
  if (world.state.won) return { screen: SCREEN_WIN, best: PLANETS.length };
  if (world.state.over) return { screen: SCREEN_LOSE, best: chartedCount(world.state) };
  return { screen: SCREEN_PLAY, best: chartedCount(world.state) };
}
