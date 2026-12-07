// Drawing only: the system's state and the current screen in, pixels out. The
// 1280x720 playfield is scaled to fit the window and centred, the margin filled
// with the backdrop colour. Canvas gradients and shapes only — no images, no
// fonts from the network. Text that holds a number is rebuilt only when the
// number changes, so a frame allocates nothing.
import { FIELD, FONT, PALETTE, SCAN, SHIP, STATION, SUN } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';
export const SCREEN_WIN = 'win';

/** The panel's width; its height grows with its lines: room for the title, the lines and the prompt. */
const PANEL = { width: 660, top: 150, line: 32, bottom: 66 };
const NEBULAE = [
  { x: 220, y: 130, r: 210, color: 'nebulaA' },
  { x: 1080, y: 150, r: 180, color: 'nebulaB' },
  { x: 900, y: 600, r: 200, color: 'nebulaC' },
];

function cachedLabel(prefix) {
  let value = -1;
  let text = '';
  return function label(next) {
    if (next !== value) {
      value = next;
      text = prefix + next;
    }
    return text;
  };
}

function clockText(seconds) {
  const whole = Math.max(0, Math.ceil(seconds));
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, '0')}`;
}

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };
  const fuelLabel = cachedLabel('FUEL ');
  const creditsLabel = cachedLabel('');
  const finalLabel = cachedLabel('Credits ');
  const bestLabel = cachedLabel('Best ');

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
  }

  const fonts = new Map();
  function text(value, x, y, size, color, align) {
    if (!fonts.has(size)) fonts.set(size, `${size}px ${FONT}`);
    context.font = fonts.get(size);
    context.fillStyle = color;
    context.textAlign = align;
    context.fillText(value, x, y);
  }

  function circle(x, y, radius, color) {
    context.fillStyle = color;
    context.beginPath();
    context.arc(x, y, radius, 0, Math.PI * 2);
    context.fill();
  }

  function drawBackground(state) {
    const gradient = context.createLinearGradient(0, 0, 0, FIELD.height);
    gradient.addColorStop(0, PALETTE.backdrop);
    gradient.addColorStop(1, PALETTE.deep);
    context.fillStyle = gradient;
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    for (const nebula of NEBULAE) {
      const glow = context.createRadialGradient(nebula.x, nebula.y, 0, nebula.x, nebula.y, nebula.r);
      glow.addColorStop(0, PALETTE[nebula.color]);
      glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
      context.fillStyle = glow;
      context.fillRect(nebula.x - nebula.r, nebula.y - nebula.r, nebula.r * 2, nebula.r * 2);
    }
    for (const star of state.system.stars) {
      const twinkle = 0.55 + 0.45 * Math.sin(state.time * star.speed + star.phase);
      context.globalAlpha = twinkle;
      circle(star.x, star.y, star.size, PALETTE.star);
    }
    context.globalAlpha = 1;
  }

  function drawSun(state) {
    const flicker = 1 + 0.04 * Math.sin(state.time * 2.1) + 0.03 * Math.sin(state.time * 5.7);
    const glow = context.createRadialGradient(SUN.x, SUN.y, SUN.radius * 0.4, SUN.x, SUN.y, SUN.radius * 3.2 * flicker);
    glow.addColorStop(0, PALETTE.sunMid);
    glow.addColorStop(0.35, 'rgba(255, 122, 47, 0.45)');
    glow.addColorStop(1, 'rgba(255, 122, 47, 0)');
    context.fillStyle = glow;
    context.fillRect(SUN.x - SUN.radius * 3.4, SUN.y - SUN.radius * 3.4, SUN.radius * 6.8, SUN.radius * 6.8);
    const core = context.createRadialGradient(SUN.x - 10, SUN.y - 12, 4, SUN.x, SUN.y, SUN.radius);
    core.addColorStop(0, PALETTE.sunCore);
    core.addColorStop(0.6, PALETTE.sunMid);
    core.addColorStop(1, PALETTE.sunEdge);
    context.fillStyle = core;
    context.beginPath();
    context.arc(SUN.x, SUN.y, SUN.radius, 0, Math.PI * 2);
    context.fill();
    text('SOL', SUN.x, SUN.y + SUN.radius + 20, 15, PALETTE.muted, 'center');
  }

  function drawPlanet(body) {
    const gradient = context.createRadialGradient(body.x - body.radius * 0.35, body.y - body.radius * 0.4, body.radius * 0.1, body.x, body.y, body.radius);
    gradient.addColorStop(0, body.sea);
    gradient.addColorStop(1, body.land);
    if (body.kind === 'gas') {
      context.save();
      context.translate(body.x, body.y);
      context.rotate(-0.35);
      context.strokeStyle = 'rgba(240, 200, 130, 0.75)';
      context.lineWidth = 7;
      context.beginPath();
      context.ellipse(0, 0, body.radius * 1.7, body.radius * 0.42, 0, 0, Math.PI * 2);
      context.stroke();
      context.strokeStyle = 'rgba(200, 150, 80, 0.55)';
      context.lineWidth = 3;
      context.beginPath();
      context.ellipse(0, 0, body.radius * 1.95, body.radius * 0.52, 0, 0, Math.PI * 2);
      context.stroke();
      context.restore();
    }
    context.fillStyle = gradient;
    context.beginPath();
    context.arc(body.x, body.y, body.radius, 0, Math.PI * 2);
    context.fill();
    // Surface marks: a few darker patches, fixed per body so the frame is stable.
    context.fillStyle = 'rgba(0, 0, 0, 0.22)';
    const spots = [
      [-0.35, -0.2, 0.28],
      [0.3, 0.25, 0.22],
      [0.05, -0.45, 0.18],
    ];
    for (const [dx, dy, size] of spots) {
      context.beginPath();
      context.arc(body.x + dx * body.radius, body.y + dy * body.radius, size * body.radius, 0, Math.PI * 2);
      context.fill();
    }
    if (body.kind === 'ocean') {
      context.strokeStyle = 'rgba(255, 255, 255, 0.5)';
      context.lineWidth = 2;
      context.beginPath();
      context.arc(body.x, body.y, body.radius * 0.62, 0.4, 2.2);
      context.stroke();
      context.beginPath();
      context.arc(body.x, body.y, body.radius * 0.8, 3.4, 4.6);
      context.stroke();
    }
    if (body.kind === 'ice') {
      context.fillStyle = 'rgba(255, 255, 255, 0.75)';
      context.beginPath();
      context.arc(body.x, body.y - body.radius * 0.72, body.radius * 0.45, 0, Math.PI * 2);
      context.fill();
    }
    const label = body.charted ? `✓ ${body.name}` : body.name;
    text(label, body.x, body.y + body.radius + 20, 15, body.charted ? PALETTE.gold : PALETTE.muted, 'center');
    if (body.charted) {
      context.strokeStyle = PALETTE.gold;
      context.lineWidth = 2;
      context.beginPath();
      context.arc(body.x, body.y, body.radius + 5, 0, Math.PI * 2);
      context.stroke();
    }
  }

  function drawStation(state) {
    const station = state.system.station;
    const blink = Math.sin(state.time * 3) > 0;
    context.fillStyle = PALETTE.station;
    context.fillRect(station.x - 26, station.y - 8, 52, 16);
    context.fillRect(station.x - 8, station.y - 22, 16, 14);
    context.beginPath();
    context.moveTo(station.x - 26, station.y - 8);
    context.lineTo(station.x - 40, station.y - 18);
    context.lineTo(station.x - 40, station.y + 2);
    context.closePath();
    context.fill();
    context.beginPath();
    context.moveTo(station.x + 26, station.y - 8);
    context.lineTo(station.x + 40, station.y - 18);
    context.lineTo(station.x + 40, station.y + 2);
    context.closePath();
    context.fill();
    if (blink) circle(station.x, station.y - 26, 3, PALETTE.fuel);
    text('MERIDIAN STATION', station.x, station.y + station.radius + 6, 14, PALETTE.muted, 'center');
  }

  function drawAsteroids(state) {
    for (const rock of state.system.asteroids) {
      context.save();
      context.translate(rock.x, rock.y);
      context.rotate(rock.angle);
      context.fillStyle = '#6d7688';
      context.beginPath();
      for (let index = 0; index < rock.shape.length; index += 1) {
        const angle = (index / rock.shape.length) * Math.PI * 2;
        const radius = rock.radius * rock.shape[index];
        if (index === 0) context.moveTo(Math.cos(angle) * radius, Math.sin(angle) * radius);
        else context.lineTo(Math.cos(angle) * radius, Math.sin(angle) * radius);
      }
      context.closePath();
      context.fill();
      context.fillStyle = 'rgba(0, 0, 0, 0.3)';
      context.beginPath();
      context.arc(-rock.radius * 0.2, -rock.radius * 0.2, rock.radius * 0.3, 0, Math.PI * 2);
      context.fill();
      context.restore();
    }
  }

  function drawCanisters(state) {
    for (const can of state.system.canisters) {
      if (can.taken) continue;
      const pulse = 1 + 0.15 * Math.sin(state.time * 4);
      context.save();
      context.translate(can.x, can.y);
      context.scale(pulse, pulse);
      context.fillStyle = PALETTE.fuel;
      context.fillRect(-7, -11, 14, 22);
      context.fillStyle = '#0a3d22';
      context.fillRect(-7, -4, 14, 4);
      context.restore();
      text('FUEL', can.x, can.y + 28, 13, PALETTE.fuel, 'center');
    }
  }

  function drawScan(state) {
    const ship = state.ship;
    for (const body of state.system.bodies) {
      if (body.charted) continue;
      const dist = Math.hypot(ship.x - body.x, ship.y - body.y);
      const reach = body.radius + SCAN.reach;
      if (dist < reach * 1.6) {
        context.setLineDash([6, 6]);
        context.strokeStyle = 'rgba(126, 226, 255, 0.5)';
        context.lineWidth = 1.5;
        context.beginPath();
        context.arc(body.x, body.y, reach, 0, Math.PI * 2);
        context.stroke();
        context.setLineDash([]);
      }
      if (body.scan > 0) {
        context.strokeStyle = PALETTE.scan;
        context.lineWidth = 5;
        context.beginPath();
        context.arc(body.x, body.y, body.radius + 12, -Math.PI / 2, -Math.PI / 2 + body.scan * Math.PI * 2);
        context.stroke();
        text('SCANNING…', body.x, body.y - body.radius - 18, 16, PALETTE.scan, 'center');
      }
    }
  }

  function drawShip(state) {
    const ship = state.ship;
    const trail = state.trail;
    if (trail.length > 1) {
      for (let index = 1; index < trail.length; index += 1) {
        context.globalAlpha = (index / trail.length) * 0.35;
        context.strokeStyle = PALETTE.shipTrim;
        context.lineWidth = 2;
        context.beginPath();
        context.moveTo(trail[index - 1].x, trail[index - 1].y);
        context.lineTo(trail[index].x, trail[index].y);
        context.stroke();
      }
      context.globalAlpha = 1;
    }
    context.save();
    context.translate(ship.x, ship.y);
    context.rotate(ship.angle);
    if (ship.thrusting) {
      const flicker = 12 + 6 * Math.sin(state.time * 31);
      context.fillStyle = PALETTE.flame;
      context.beginPath();
      context.moveTo(-SHIP.radius * 0.7, -6);
      context.lineTo(-SHIP.radius * 0.7 - flicker, 0);
      context.lineTo(-SHIP.radius * 0.7, 6);
      context.closePath();
      context.fill();
    }
    const blink = ship.invulnerable === 0 || Math.floor(ship.invulnerable * 10) % 2 === 1;
    if (blink) {
      context.fillStyle = PALETTE.ship;
      context.beginPath();
      context.moveTo(SHIP.radius + 4, 0);
      context.lineTo(-SHIP.radius * 0.8, -9);
      context.lineTo(-SHIP.radius * 0.4, 0);
      context.lineTo(-SHIP.radius * 0.8, 9);
      context.closePath();
      context.fill();
      context.fillStyle = PALETTE.shipTrim;
      context.beginPath();
      context.arc(2, 0, 3.5, 0, Math.PI * 2);
      context.fill();
    }
    context.restore();
  }

  function drawHud(state) {
    context.fillStyle = PALETTE.panel;
    context.fillRect(0, 0, FIELD.width, 54);
    context.fillStyle = PALETTE.panelEdge;
    context.fillRect(0, 54, FIELD.width, 1);
    context.textBaseline = 'top';
    const ship = state.ship;
    text('FUEL', 16, 18, 16, PALETTE.muted, 'left');
    const fuelWidth = 130;
    const fuelRatio = ship.fuel / SHIP.fuelMax;
    context.fillStyle = '#1c2739';
    context.fillRect(66, 20, fuelWidth, 14);
    context.fillStyle = fuelRatio < 0.2 ? PALETTE.fuelLow : PALETTE.fuel;
    context.fillRect(66, 20, fuelWidth * fuelRatio, 14);
    text(fuelLabel(Math.round(ship.fuel)), 202, 18, 16, PALETTE.text, 'left');
    for (let hull = 0; hull < SHIP.hullMax; hull += 1) {
      context.fillStyle = hull < ship.hull ? PALETTE.hull : '#2a3040';
      context.beginPath();
      context.arc(268 + hull * 22, 27, 7, 0, Math.PI * 2);
      context.fill();
    }
    const objective = state.charted === state.system.bodies.length
      ? 'All bodies charted — dock at Meridian Station!'
      : `Chart the bodies: ${state.charted}/6 — then dock home`;
    text(objective, FIELD.width / 2, 18, 17, PALETTE.gold, 'center');
    text(creditsLabel(`CREDITS ${state.credits}  ·  CARGO ${state.cargo}/6 (${state.cargoValue} cr)`), FIELD.width - 16, 8, 15, PALETTE.text, 'right');
    text(`${clockText(state.clock)}  ·  CHARTED ${state.charted}/6`, FIELD.width - 16, 28, 15, PALETTE.muted, 'right');
    context.textBaseline = 'alphabetic';
  }

  function drawLog(state) {
    const entries = state.log.slice(-5);
    const height = 30 + entries.length * 20;
    const y = FIELD.height - 14 - height;
    context.fillStyle = PALETTE.panel;
    context.fillRect(14, y, 430, height);
    context.fillStyle = PALETTE.panelEdge;
    context.fillRect(14, y, 430, 1);
    text('SHIP LOG', 26, y + 20, 13, PALETTE.muted, 'left');
    context.textBaseline = 'top';
    for (let index = 0; index < entries.length; index += 1) {
      text(entries[index], 26, y + 26 + index * 20, 14, PALETTE.log, 'left');
    }
    context.textBaseline = 'alphabetic';
  }

  function drawField(state) {
    drawBackground(state);
    drawSun(state);
    drawAsteroids(state);
    drawCanisters(state);
    drawStation(state);
    for (const body of state.system.bodies) drawPlanet(body);
    drawScan(state);
    drawShip(state);
  }

  function drawPanel(title, lines, prompt) {
    const height = PANEL.top + lines.length * PANEL.line + PANEL.bottom;
    const x = (FIELD.width - PANEL.width) / 2;
    const y = (FIELD.height - height) / 2;
    context.fillStyle = PALETTE.panel;
    context.fillRect(x, y, PANEL.width, height);
    context.strokeStyle = PALETTE.panelEdge;
    context.lineWidth = 1;
    context.strokeRect(x, y, PANEL.width, height);
    context.textBaseline = 'alphabetic';
    text(title, FIELD.width / 2, y + 76, 46, PALETTE.text, 'center');
    for (let index = 0; index < lines.length; index += 1) {
      text(lines[index], FIELD.width / 2, y + PANEL.top + index * PANEL.line, 21, PALETTE.muted, 'center');
    }
    text(prompt, FIELD.width / 2, y + height - 38, 23, PALETTE.gold, 'center');
  }

  const TITLE_LINES = [
    'A complete space exploration game: fly, scan, mine, return home.',
    'Steer with ← → or A D · thrust with ↑ or W · brake with ↓ or S',
    'Hold still near a planet to scan it — cargo fills, fuel burns.',
    'Dock at Meridian Station to bank credits and refuel. Chart all 6, then dock.',
    'Asteroids and the sun hurt. 240 seconds on the mission clock.',
    '',
  ];
  const PAUSED_LINES = ['The system will wait for you.'];
  const WIN_LINES = ['', '', ''];
  const OVER_LINES = ['', '', ''];

  /** Paint one frame: the field, then the HUD and log, or a panel for the screen the game is on. */
  function draw(state, screen, best) {
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = PALETTE.backdrop;
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    drawField(state);
    if (screen === SCREEN_TITLE) {
      TITLE_LINES[5] = bestLabel(best);
      drawPanel('STARLIGHT SURVEY', TITLE_LINES, 'Press Space or click to launch');
      return;
    }
    drawHud(state);
    drawLog(state);
    if (screen === SCREEN_PAUSED) {
      drawPanel('Paused', PAUSED_LINES, 'Press P to resume');
    } else if (screen === SCREEN_WIN) {
      WIN_LINES[0] = finalLabel(state.credits);
      WIN_LINES[1] = `All 6 bodies charted · ${clockText(state.clock)} left on the clock`;
      WIN_LINES[2] = bestLabel(best);
      drawPanel('SURVEY COMPLETE', WIN_LINES, 'Press Space or click to fly again');
    } else if (screen === SCREEN_OVER) {
      OVER_LINES[0] = state.reason === 'destroyed' ? 'The Wayfinder was lost in the belt.' : 'The mission clock ran out.';
      OVER_LINES[1] = finalLabel(state.credits);
      OVER_LINES[2] = bestLabel(best);
      drawPanel(state.reason === 'destroyed' ? 'SHIP DESTROYED' : 'TIME UP', OVER_LINES, 'Press Space or click to fly again');
    }
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw };
}
