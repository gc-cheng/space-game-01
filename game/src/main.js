// Boot and the one loop: input is read every frame, the world advances in fixed
// 1/60 s steps (several in a slow frame, none in a fast one), and the renderer
// paints what is there. The game moves between five screens: title, play,
// paused, survey complete and game over. The pointer steers too: hold it and
// the ship turns toward it and thrusts.
//
// ?seed=N fixes the starfield and the belt. ?shot=start|play|end (with &seed=N)
// stages that scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot.
import { BEST_KEY, FIELD, STEP } from './config.js';
import { createRandom } from './random.js';
import { createWorld, EVENT_CHART, EVENT_DOCK, EVENT_FUEL, EVENT_HIT, EVENT_OVER, EVENT_WIN } from './world.js';
import { ACTION_CONFIRM, ACTION_MUTE, ACTION_PAUSE, createInput } from './input.js';
import { createAudio } from './audio.js';
import { createRenderer, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE, SCREEN_WIN } from './render.js';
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
const audio = createAudio();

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
    // Storage can be off (private windows): the best score then lasts this visit only.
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

/** Where the playfield sits inside the window, so a pointer maps onto the map. */
function fieldFromClient(clientX, clientY) {
  const scale = Math.min(window.innerWidth / FIELD.width, window.innerHeight / FIELD.height);
  const offsetX = (window.innerWidth - FIELD.width * scale) / 2;
  const offsetY = (window.innerHeight - FIELD.height * scale) / 2;
  return { x: (clientX - offsetX) / scale, y: (clientY - offsetY) / scale };
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();

  // Screen readers (and anyone watching the page's text) hear the screen changes and each hit.
  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    world.reset();
    accumulator = 0;
    screen = SCREEN_PLAY;
    announce('Playing. Chart all 6 bodies, then dock home.');
  }

  function endGame() {
    screen = world.state.won ? SCREEN_WIN : SCREEN_OVER;
    if (world.state.credits > best) {
      best = world.state.credits;
      saveBest(best);
    }
    announce(world.state.won
      ? `Survey complete. ${world.state.credits} credits. Best ${best}.`
      : `Game over. ${world.state.credits} credits. Best ${best}.`);
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_MUTE) {
      announce(audio.toggleMute() ? 'Sound off.' : 'Sound on.');
    }
    if (actions & ACTION_CONFIRM && (screen === SCREEN_TITLE || screen === SCREEN_OVER || screen === SCREEN_WIN)) startGame();
    else if (actions & ACTION_PAUSE && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    } else if (actions & (ACTION_PAUSE | ACTION_CONFIRM) && screen === SCREEN_PAUSED) {
      screen = SCREEN_PLAY;
      announce('Playing.');
    }
  }

  /** Keyboard controls, with the held pointer steering instead when it is down. */
  function controls() {
    const keys = input.controls();
    const pointer = input.heldPointer();
    if (pointer === null || screen !== SCREEN_PLAY) return keys;
    const ship = world.state.ship;
    const target = fieldFromClient(pointer.x, pointer.y);
    const wantAngle = Math.atan2(target.y - ship.y, target.x - ship.x);
    let error = wantAngle - ship.angle;
    while (error > Math.PI) error -= Math.PI * 2;
    while (error < -Math.PI) error += Math.PI * 2;
    return {
      left: error < -0.12,
      right: error > 0.12,
      thrust: Math.abs(error) < 0.6,
      brake: false,
    };
  }

  function step() {
    if (screen === SCREEN_TITLE) {
      world.step(STEP, { left: false, right: false, thrust: false, brake: false }, true);
      return;
    }
    const events = world.step(STEP, controls(), false);
    if (events & EVENT_CHART) audio.chart();
    if (events & EVENT_DOCK) audio.dock();
    if (events & EVENT_FUEL) audio.fuel();
    if (events & EVENT_HIT) {
      audio.hit();
      announce(world.state.ship.hull === 1 ? 'Hit. 1 hull left.' : `Hit. ${world.state.ship.hull} hull left.`);
    }
    if (events & EVENT_WIN) audio.win();
    if (events & EVENT_OVER) endGame();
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
    renderer.draw(world.state, screen, best);
  }

  // Leaving the tab pauses a running game rather than letting the clock run unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  canvas.addEventListener('pointerdown', () => audio.unlock(), { once: true });
  window.addEventListener('keydown', () => audio.unlock(), { once: true });

  // Test hooks: the keyboard smoke test reads the live world and screen.
  window.__world = world;
  window.__getScreen = () => screen;

  announce('Starlight Survey. Press Space or click to launch.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
