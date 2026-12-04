// Boot and the one loop for Starlight Cartographer: input is read every
// frame, the world advances in fixed 1/60 s steps (several in a slow frame,
// none in a fast one), and the renderer paints what is there. The game moves
// between five screens: title, play, paused, chart complete and survey lost.
//
// ?seed=N fixes the starfield and asteroids. ?shot=start|play|scan|end
// (with &seed=N) stages that scene instead of running the loop, paints it
// twice and sets window.__shotReady for a screenshot.

import { BEST_KEY, PLANETS, STEP } from './config.js';
import { createRandom } from './random.js';
import { createWorld, EVENT_HIT, EVENT_LOSE, EVENT_WIN, chartedCount, log, planetPosition, stepWorld } from './world.js';
import { ACTION_CONFIRM, ACTION_PAUSE, ACTION_RESTART, createInput } from './input.js';
import { createRenderer, SCREEN_LOSE, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE, SCREEN_WIN } from './render.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped, not replayed. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best chart then lasts this visit only.
  }
}

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, scene.best);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();

  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    world.state.ship.x = 640;
    world.state.ship.y = 262;
    world.state.ship.vx = 0;
    world.state.ship.vy = 0;
    world.state.time = 0;
    world.state.fuel = 100;
    world.state.hull = 100;
    world.state.survey = 0;
    world.state.charted = world.state.charted.map(() => false);
    world.state.anomaliesFound = world.state.anomaliesFound.map(() => false);
    world.state.log.length = 0;
    world.state.over = false;
    world.state.won = false;
    world.state.target = 1;
    log(world, 'Survey ship Wayfarer launched. Chart all six worlds, then come home.');
    accumulator = 0;
    screen = SCREEN_PLAY;
    announce('Flying. Chart all six worlds, then come home.');
  }

  function endGame() {
    screen = world.state.won ? SCREEN_WIN : SCREEN_LOSE;
    const charted = chartedCount(world.state);
    if (charted > best) {
      best = charted;
      saveBest(best);
    }
    announce(world.state.won
      ? `Chart complete. ${world.state.survey} survey points brought home.`
      : `Survey lost. ${charted} worlds charted.`);
  }

  function handleClick() {
    const click = input.takeClick();
    if (!click) return;
    if (screen !== SCREEN_PLAY) return;
    const state = world.state;
    let nearest = -1;
    let nearestDistance = Infinity;
    for (let i = 0; i < PLANETS.length; i += 1) {
      const p = planetPosition(PLANETS[i], state.time);
      const d = Math.hypot(click.x - p.x, click.y - p.y);
      if (d < nearestDistance) {
        nearestDistance = d;
        nearest = i;
      }
    }
    // Clicking a planet targets it; holding the mouse on it runs the scan
    // beam (see input.scanHeld), so a click-and-hold charts a close world.
    if (nearest >= 0 && nearestDistance < 60) {
      state.target = nearest;
    }
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_RESTART && (screen === SCREEN_WIN || screen === SCREEN_LOSE)) {
      startGame();
      return;
    }
    if (actions & ACTION_CONFIRM && (screen === SCREEN_TITLE || screen === SCREEN_WIN || screen === SCREEN_LOSE)) {
      startGame();
    } else if (actions & ACTION_PAUSE && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    } else if (actions & (ACTION_PAUSE | ACTION_CONFIRM) && screen === SCREEN_PAUSED) {
      screen = SCREEN_PLAY;
      announce('Flying.');
    }
    handleClick();
  }

  function step() {
    if (screen === SCREEN_TITLE) {
      stepWorld(world, STEP, { x: 0, y: 0 }, false, true);
      return;
    }
    const scan = input.scanHeld() && screen === SCREEN_PLAY;
    const events = stepWorld(world, STEP, input.thrust(), scan, false);
    if (events & (EVENT_WIN | EVENT_LOSE)) endGame();
    else if (events & EVENT_HIT) announce(`Hit. Hull ${Math.round(world.state.hull)}.`);
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    if (screen === SCREEN_TITLE || screen === SCREEN_PLAY) {
      while (accumulator >= STEP && (screen === SCREEN_TITLE || screen === SCREEN_PLAY)) {
        step();
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    // When the targeted world is charted, move the marker to the nearest
    // world still uncharted, so the player always sees what is next.
    if (screen === SCREEN_PLAY && world.state.charted[world.state.target]) {
      let next = -1;
      let nextDistance = Infinity;
      for (let i = 0; i < PLANETS.length; i += 1) {
        if (world.state.charted[i]) continue;
        const p = planetPosition(PLANETS[i], world.state.time);
        const d = Math.hypot(world.state.ship.x - p.x, world.state.ship.y - p.y);
        if (d < nextDistance) {
          nextDistance = d;
          next = i;
        }
      }
      if (next >= 0) world.state.target = next;
    }
    renderer.draw(world.state, screen, best);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce('Starlight Cartographer. Press Enter or click to launch.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
