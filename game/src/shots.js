// The screenshot scenes behind ?shot=start|play|end. Each one plays the real
// rules forward from a fresh world for a fixed number of steps, steered by a
// simple autopilot (seek the nearest uncharted body, brake to arrive slow
// enough to scan, refuel at the station when the tank runs low, dock home
// once everything is charted), so the frame is what a short game really looks
// like and the same seed always gives the same frame.
import { SCAN, SHIP, STATION } from './config.js';
import { EVENT_OVER } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE, SCREEN_WIN } from './render.js';

const START_SECONDS = 5;
const PLAY_SECONDS = 15;
const END_LIMIT_SECONDS = 600;
const SAMPLE = 1 / 60;
/** Below this fuel the pilot heads home to refuel before it strands itself. */
const REFUEL_AT = 30;

function angleDiff(target, current) {
  let diff = target - current;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  return diff;
}

/** The nearest body the survey has not charted yet, or null when all are done. */
function nearestUncharted(state) {
  let best = null;
  let bestDist = Infinity;
  for (const body of state.system.bodies) {
    if (body.charted) continue;
    const dist = Math.hypot(body.x - state.ship.x, body.y - state.ship.y);
    if (dist < bestDist) {
      bestDist = dist;
      best = body;
    }
  }
  return best;
}

/**
 * One step of the pilot: a seek controller. It aims the nose at the
 * acceleration the ship needs, thrusts when it is lined up, brakes when it
 * is coming in too hot, and cuts thrust to hold a scan.
 */
export function autopilot(state) {
  const ship = state.ship;
  const speed = Math.hypot(ship.vx, ship.vy);
  const controls = { left: false, right: false, thrust: false, brake: false };

  let target = null;
  let targetX = STATION.x;
  let targetY = STATION.y;
  const needFuel = ship.fuel < REFUEL_AT;
  const next = nearestUncharted(state);
  if (next !== null && !needFuel) {
    target = next;
    targetX = next.x;
    targetY = next.y;
  }

  const tdx = targetX - ship.x;
  const tdy = targetY - ship.y;
  const tdist = Math.hypot(tdx, tdy);

  // Holding a scan: stay slow and still inside the body's reach.
  if (target !== null && tdist < target.radius + SCAN.reach && speed < SCAN.maxSpeed) {
    if (speed > 55) controls.brake = true;
    return controls;
  }
  // Arriving at the station: come in slow enough to dock.
  if (target === null && tdist < STATION.dockRange * 1.4 && speed > STATION.dockSpeed * 0.8) {
    controls.brake = true;
    return controls;
  }

  // Steer around a rock that sits on the way: aim past its far side.
  let aimX = targetX;
  let aimY = targetY;
  const ux = tdx / Math.max(1, tdist);
  const uy = tdy / Math.max(1, tdist);
  for (const rock of state.system.asteroids) {
    const rx = rock.x - ship.x;
    const ry = rock.y - ship.y;
    const rockDist = Math.hypot(rx, ry);
    if (rockDist >= 280 || rockDist < 1) continue;
    const along = (rx * ux + ry * uy) / rockDist;
    const side = (rx * -uy + ry * ux) / rockDist;
    if (along > 0.3 && Math.abs(side) < 0.6) {
      const push = side >= 0 ? -1 : 1;
      aimX += -uy * push * 100;
      aimY += ux * push * 100;
      break;
    }
  }

  const dx = aimX - ship.x;
  const dy = aimY - ship.y;
  const dist = Math.hypot(dx, dy);

  // A rock close ahead, in the way of the ship's motion: brake to a bump
  // instead of a hull hit. Rocks off to the side do not slow the run.
  if (speed > 50) {
    const vx = ship.vx / speed;
    const vy = ship.vy / speed;
    for (const rock of state.system.asteroids) {
      const rx = rock.x - ship.x;
      const ry = rock.y - ship.y;
      const rockDist = Math.hypot(rx, ry);
      const ahead = (rx * vx + ry * vy) / Math.max(1, rockDist);
      if (rockDist < rock.radius + 200 && ahead > 0.5) {
        controls.brake = true;
        return controls;
      }
    }
  }

  const cruise = Math.min(SHIP.maxSpeed * 0.72, dist * 0.9);
  const wantVx = (dx / Math.max(1, dist)) * cruise;
  const wantVy = (dy / Math.max(1, dist)) * cruise;
  const ax = (wantVx - ship.vx) * 2.0;
  const ay = (wantVy - ship.vy) * 2.0;
  const accel = Math.hypot(ax, ay);
  if (accel < 15) return controls;

  const wantAngle = Math.atan2(ay, ax);
  const error = angleDiff(wantAngle, ship.angle);
  if (error > 0.12) controls.right = true;
  else if (error < -0.12) controls.left = true;
  if (Math.abs(error) < 0.7) controls.thrust = true;
  return controls;
}

/**
 * Set `world` to the named scene (start, play or end; any other name is start)
 * and return the screen to draw over it and the best score to show.
 */
export function stageShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'end') {
    for (let index = 0; index < START_SECONDS / SAMPLE; index += 1) {
      world.step(SAMPLE, { left: false, right: false, thrust: false, brake: false }, true);
    }
    return { screen: SCREEN_TITLE, best: 0 };
  }
  const limit = name === 'end' ? END_LIMIT_SECONDS : PLAY_SECONDS;
  for (let index = 0; index < limit / SAMPLE; index += 1) {
    if (world.step(SAMPLE, autopilot(world.state), false) & EVENT_OVER) break;
  }
  const over = world.state.over;
  const screen = !over ? SCREEN_PLAY : world.state.won ? SCREEN_WIN : SCREEN_OVER;
  return { screen, best: world.state.credits };
}
