// The painter for Starlight Cartographer: a dark starfield, the sun, the
// six worlds with their rings and markings, the survey ship, the asteroids,
// and the HUD the fiction runs on — fuel, survey, hull, time and the log.
// One canvas, one logical size (1280x720), scaled to the window by CSS.

import { ANOMALIES, FIELD, PALETTE, PLANETS, SHIP, STATION, SUN } from './config.js';
import { chartedCount, planetPosition, stationPosition } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_WIN = 'win';
export const SCREEN_LOSE = 'lose';

function formatTime(seconds) {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function bar(ctx, x, y, w, h, frac, colour, label, valueText) {
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = colour;
  ctx.fillRect(x, y, Math.max(0, Math.min(1, frac)) * w, h);
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 0.5, y + 0.5, w, h);
  ctx.fillStyle = PALETTE.text;
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x, y - 9);
  ctx.textAlign = 'right';
  ctx.fillText(valueText, x + w, y - 9);
}

function wrapText(ctx, text, x, y, maxWidth, lineHeight) {
  const words = text.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const trial = line === '' ? word : `${line} ${word}`;
    if (ctx.measureText(trial).width > maxWidth && line !== '') {
      lines.push(line);
      line = word;
    } else {
      line = trial;
    }
  }
  if (line !== '') lines.push(line);
  for (const drawn of lines) {
    ctx.fillText(drawn, x, y);
    y += lineHeight;
  }
  return y;
}

function drawStars(ctx, state, time) {
  for (const star of state.stars) {
    const alpha = 0.45 + 0.4 * Math.sin(time * 1.5 + star.twinkle);
    ctx.globalAlpha = Math.max(0.15, Math.min(1, alpha));
    ctx.fillStyle = PALETTE.star;
    ctx.fillRect(star.x, star.y, star.size, star.size);
  }
  ctx.globalAlpha = 1;
}

function drawSun(ctx, time) {
  const pulse = 1 + 0.03 * Math.sin(time * 2);
  const glow = ctx.createRadialGradient(SUN.x, SUN.y, SUN.radius * 0.4, SUN.x, SUN.y, SUN.radius * 3.1);
  glow.addColorStop(0, 'rgba(255, 190, 80, 0.55)');
  glow.addColorStop(0.5, 'rgba(255, 140, 40, 0.14)');
  glow.addColorStop(1, 'rgba(255, 120, 30, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(SUN.x, SUN.y, SUN.radius * 3.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffb347';
  ctx.beginPath();
  ctx.arc(SUN.x, SUN.y, SUN.radius * pulse, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffe6a3';
  ctx.beginPath();
  ctx.arc(SUN.x - 8, SUN.y - 8, SUN.radius * 0.55, 0, Math.PI * 2);
  ctx.fill();
  // Left of the sun, not under it: the innermost world's name sweeps
  // across the space below the sun as it orbits.
  ctx.fillStyle = PALETTE.text;
  ctx.font = 'bold 14px system-ui, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText('AURELIA', SUN.x - SUN.radius - 10, SUN.y + 5);
}

function drawPlanet(ctx, planet, position, charted, time) {
  ctx.strokeStyle = 'rgba(255,255,255,0.10)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(SUN.x, SUN.y, planet.orbit, 0, Math.PI * 2);
  ctx.stroke();

  if (planet.ring) {
    ctx.save();
    ctx.translate(position.x, position.y);
    ctx.rotate(-0.4);
    ctx.strokeStyle = 'rgba(210, 190, 255, 0.75)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.ellipse(0, 0, planet.radius * 1.9, planet.radius * 0.55, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
  const shade = ctx.createRadialGradient(
    position.x - planet.radius * 0.4, position.y - planet.radius * 0.4, planet.radius * 0.2,
    position.x, position.y, planet.radius,
  );
  shade.addColorStop(0, planet.colour);
  shade.addColorStop(1, planet.dark);
  ctx.fillStyle = shade;
  ctx.beginPath();
  ctx.arc(position.x, position.y, planet.radius, 0, Math.PI * 2);
  ctx.fill();
  // Surface markings: a band and two craters, so each world reads as a place.
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath();
  ctx.ellipse(position.x, position.y + planet.radius * 0.25, planet.radius * 0.8, planet.radius * 0.22, 0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.22)';
  ctx.beginPath();
  ctx.arc(position.x - planet.radius * 0.35, position.y - planet.radius * 0.3, planet.radius * 0.18, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = PALETTE.text;
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(planet.name.toUpperCase(), position.x, position.y - planet.radius - 10);
  if (charted) {
    ctx.fillStyle = PALETTE.good;
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.fillText('CHARTED ✓', position.x, position.y + planet.radius + 18);
  }
}

function drawStation(ctx, position, docked) {
  ctx.strokeStyle = docked ? PALETTE.good : '#c8d4f0';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(position.x, position.y, 16, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#c8d4f0';
  ctx.fillRect(position.x - 2, position.y - 2, 4, 4);
  ctx.beginPath();
  ctx.moveTo(position.x - 26, position.y);
  ctx.lineTo(position.x - 12, position.y);
  ctx.moveTo(position.x + 12, position.y);
  ctx.lineTo(position.x + 26, position.y);
  ctx.stroke();
  ctx.fillStyle = PALETTE.text;
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('WAYFARER STATION', position.x, position.y + 32);
  if (docked) {
    ctx.fillStyle = PALETTE.good;
    ctx.fillText('DOCKED — REFUELLING', position.x, position.y + 48);
  }
}

function drawShip(ctx, ship, time) {
  ctx.save();
  ctx.translate(ship.x, ship.y);
  ctx.rotate(ship.heading + Math.PI / 2);
  if (ship.thrusting) {
    const flick = 14 + 6 * Math.sin(time * 40);
    ctx.fillStyle = '#ff9a3c';
    ctx.beginPath();
    ctx.moveTo(-6, 10);
    ctx.lineTo(0, 10 + flick);
    ctx.lineTo(6, 10);
    ctx.closePath();
    ctx.fill();
  }
  // A long survey hull with swept wings and a glass cockpit: one silhouette.
  ctx.fillStyle = '#e8eefc';
  ctx.beginPath();
  ctx.moveTo(0, -16);
  ctx.lineTo(8, 10);
  ctx.lineTo(3, 7);
  ctx.lineTo(0, 10);
  ctx.lineTo(-3, 7);
  ctx.lineTo(-8, 10);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#57c8f0';
  ctx.beginPath();
  ctx.arc(0, -5, 3.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  // Soft shield blink while invulnerable after a hit.
  if (Math.floor(time * 6) % 2 === 0 && ship.invulnerable > 0) {
    ctx.strokeStyle = 'rgba(255, 120, 90, 0.8)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(ship.x, ship.y, 20, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function drawScan(ctx, state) {
  if (state.scanProgress <= 0) return;
  const ship = state.ship;
  ctx.strokeStyle = 'rgba(255, 209, 102, 0.9)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(ship.x, ship.y, 26, -Math.PI / 2, -Math.PI / 2 + state.scanProgress * Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = PALETTE.accent;
  ctx.font = 'bold 14px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`SCANNING ${state.scanTarget.toUpperCase()}… ${Math.round(state.scanProgress * 100)}%`, ship.x, ship.y - 34);
}

function drawTarget(ctx, state, targetIndex) {
  const ship = state.ship;
  const planet = PLANETS[targetIndex];
  if (!planet) return;
  const p = planetPosition(planet, state.time);
  const d = Math.hypot(ship.x - p.x, ship.y - p.y);
  ctx.strokeStyle = 'rgba(255, 209, 102, 0.85)';
  ctx.lineWidth = 1.5;
  ctx.setLineDash([6, 6]);
  ctx.beginPath();
  ctx.arc(p.x, p.y, planet.radius + 12, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(ship.x, ship.y);
  ctx.lineTo(p.x, p.y);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = PALETTE.accent;
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(`TARGET ${planet.name.toUpperCase()} — ${Math.round(d)} km`, 470, 686);
}

function drawHud(ctx, state) {
  ctx.fillStyle = PALETTE.panel;
  ctx.fillRect(0, 0, FIELD.width, 58);
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(0, 58.5);
  ctx.lineTo(FIELD.width, 58.5);
  ctx.stroke();

  ctx.fillStyle = PALETTE.accent;
  ctx.font = 'bold 21px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('STARLIGHT CARTOGRAPHER', 16, 22);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillText('Aurelia Reach survey', 16, 44);

  bar(ctx, 330, 30, 170, 12, state.fuel / 100, PALETTE.fuel, 'FUEL', `${Math.round(state.fuel)}`);
  bar(ctx, 530, 30, 170, 12, state.survey / 120, PALETTE.survey, 'SURVEY', `${state.survey} pts`);
  bar(ctx, 730, 30, 170, 12, state.hull / 100, state.hull > 50 ? PALETTE.hull : PALETTE.bad, 'HULL', `${Math.round(state.hull)}`);

  ctx.fillStyle = PALETTE.text;
  ctx.font = 'bold 16px system-ui, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(`TIME ${formatTime(state.time)}`, 1264, 22);
  ctx.fillStyle = state.survey >= 100 ? PALETTE.good : PALETTE.muted;
  ctx.fillText(`CHARTED ${chartedCount(state)}/6`, 1264, 44);
  ctx.textAlign = 'left';
}

function drawLog(ctx, state) {
  const x = 16;
  const y = 508;
  const w = 430;
  const h = 196;
  ctx.fillStyle = PALETTE.panel;
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.strokeRect(x + 0.5, y + 0.5, w, h);
  ctx.fillStyle = PALETTE.accent;
  ctx.font = 'bold 14px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText("SHIP'S LOG", x + 14, y + 10);
  ctx.font = '13px system-ui, sans-serif';
  const entries = state.log.slice(-6);
  let ly = y + 34;
  for (const entry of entries) {
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText(formatTime(entry.time), x + 14, ly);
    ctx.fillStyle = PALETTE.text;
    ly = wrapText(ctx, entry.text, x + 62, ly, w - 76, 17) + 2;
  }
}

function drawHelp(ctx, state) {
  const x = 900;
  const y = 600;
  const w = 364;
  const h = 104;
  ctx.fillStyle = PALETTE.panel;
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.strokeRect(x + 0.5, y + 0.5, w, h);
  ctx.fillStyle = PALETTE.text;
  ctx.font = '13px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText('WASD / arrows — thrust    Hold Space — scan', x + 14, y + 12);
  ctx.fillText('Click a planet — target it    P — pause', x + 14, y + 34);
  ctx.fillText('Dock at the station to refuel.', x + 14, y + 56);
  const planet = PLANETS[state.target];
  if (planet) {
    ctx.fillStyle = state.charted[state.target] ? PALETTE.good : PALETTE.accent;
    ctx.fillText(`Next: ${planet.name} — ${planet.note.split('.')[0]}.`, x + 14, y + 78);
  }
}

function drawOverlay(ctx, title, lines, accent) {
  ctx.fillStyle = 'rgba(3, 5, 12, 0.72)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.fillStyle = PALETTE.panel;
  ctx.fillRect(290, 130, 700, 460);
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 2;
  ctx.strokeRect(290.5, 130.5, 700, 460);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillStyle = accent;
  ctx.font = 'bold 44px system-ui, sans-serif';
  ctx.fillText(title, 640, 160);
  ctx.fillStyle = PALETTE.text;
  ctx.font = '16px system-ui, sans-serif';
  let y = 232;
  for (const line of lines) {
    y = wrapText(ctx, line, 640, y, 620, 24);
    y += 6;
  }
  ctx.textAlign = 'left';
  return y;
}

export function createRenderer(canvas) {
  canvas.width = FIELD.width;
  canvas.height = FIELD.height;
  const ctx = canvas.getContext('2d');

  function draw(state, screen, best) {
    const time = state.time;
    ctx.fillStyle = PALETTE.backdrop;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    drawStars(ctx, state, time);
    drawSun(ctx, time);
    for (let i = 0; i < PLANETS.length; i += 1) {
      drawPlanet(ctx, PLANETS[i], planetPosition(PLANETS[i], time), state.charted[i], time);
    }
    const station = stationPosition(time);
    drawStation(ctx, station, state.docked);
    for (let i = 0; i < ANOMALIES.length; i += 1) {
      const a = ANOMALIES[i];
      ctx.save();
      ctx.translate(a.x, a.y);
      ctx.rotate(time * 0.4);
      ctx.strokeStyle = state.anomaliesFound[i] ? PALETTE.good : '#ffd166';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, -a.radius);
      ctx.lineTo(a.radius, 0);
      ctx.lineTo(0, a.radius);
      ctx.lineTo(-a.radius, 0);
      ctx.closePath();
      ctx.stroke();
      ctx.restore();
      ctx.fillStyle = PALETTE.text;
      ctx.font = '12px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(a.name.toUpperCase(), a.x, a.y - a.radius - 8);
    }
    for (const rock of state.asteroids) {
      ctx.save();
      ctx.translate(rock.x, rock.y);
      ctx.rotate(rock.angle);
      ctx.fillStyle = `rgba(${Math.round(140 * rock.shade)}, ${Math.round(140 * rock.shade)}, ${Math.round(150 * rock.shade)}, 1)`;
      ctx.beginPath();
      for (let k = 0; k < 7; k += 1) {
        const ang = (k / 7) * Math.PI * 2;
        const r = rock.radius * (k % 2 === 0 ? 1 : 0.72);
        const px = Math.cos(ang) * r;
        const py = Math.sin(ang) * r;
        if (k === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    if (screen === SCREEN_TITLE) {
      drawHud(ctx, state);
      drawLog(ctx, state);
      drawHelp(ctx, state);
      const y = drawOverlay(ctx, 'STARLIGHT CARTOGRAPHER', [
        'You are the survey pilot of the Wayfarer, first ship into the Aurelia Reach.',
        'Chart all six worlds, gather at least 100 survey points, and bring the charts home to Wayfarer Station.',
        'Thrust burns fuel. Asteroids and the sun hurt. Dock at the station to refuel and repair.',
        '',
        'WASD / arrows — thrust      Hold Space — scan      Click a planet — target it',
        'P — pause      R — restart',
        '',
        'Press Enter or click to launch.',
      ], PALETTE.accent);
      ctx.fillStyle = PALETTE.muted;
      ctx.font = '14px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`Best chart so far: ${best} / 6 worlds`, 640, y + 8);
      return;
    }

    drawShip(ctx, state.ship, time);
    drawScan(ctx, state);
    drawTarget(ctx, state, state.target);
    drawHud(ctx, state);
    drawLog(ctx, state);
    drawHelp(ctx, state);

    if (screen === SCREEN_PAUSED) {
      drawOverlay(ctx, 'PAUSED', [
        'The Wayfarer holds position. The Reach waits.',
        '',
        'Press P or Enter to keep flying.',
      ], PALETTE.text);
    } else if (screen === SCREEN_WIN) {
      drawOverlay(ctx, 'CHART COMPLETE', [
        `All six worlds of the Aurelia Reach are mapped. ${state.survey} survey points brought home in ${formatTime(state.time)}.`,
        `Fuel left: ${Math.round(state.fuel)}. Hull: ${Math.round(state.hull)}.`,
        '',
        'The Wayfarer is a legend of the Reach now. Press R or Enter to fly again.',
      ], PALETTE.good);
    } else if (screen === SCREEN_LOSE) {
      drawOverlay(ctx, 'SURVEY LOST', [
        state.loseReason,
        `Survey points: ${state.survey}. Worlds charted: ${chartedCount(state)} / 6. Time: ${formatTime(state.time)}.`,
        '',
        'Press R or Enter to try the Reach again.',
      ], PALETTE.bad);
    }
  }

  return { draw };
}
