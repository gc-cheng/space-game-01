// The game's rules and state, with no drawing and no browser in it: the ship's
// thrust and drift, scanning and charting, cargo and credits, fuel and hull,
// the mission clock and the win. step() advances one fixed step and returns
// what happened as bit flags, so the caller can react without the world knowing
// about screens or sound. Nothing here allocates after createWorld returns.
import { FIELD, MISSION_SECONDS, SCAN, SHIP, STATION, SUN } from './config.js';
import { bodyById, createSystem } from './system.js';

export const EVENT_HIT = 1;
export const EVENT_CHART = 2;
export const EVENT_DOCK = 4;
export const EVENT_FUEL = 8;
export const EVENT_WIN = 16;
export const EVENT_OVER = 32;

function speedOf(ship) {
  return Math.hypot(ship.vx, ship.vy);
}

function distance(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}

export function createWorld(random) {
  const system = createSystem(random);
  const initialAsteroids = system.asteroids.map((rock) => ({ x: rock.x, y: rock.y, angle: rock.angle }));
  const ship = { x: 0, y: 0, vx: 0, vy: 0, angle: -Math.PI / 2, fuel: SHIP.fuelMax, hull: SHIP.hullMax, invulnerable: 0, thrusting: false };
  const trail = [];
  const state = {
    ship,
    system,
    trail,
    log: [],
    cargo: 0,
    cargoValue: 0,
    credits: 0,
    clock: MISSION_SECONDS,
    charted: 0,
    time: 0,
    over: false,
    won: false,
    reason: '',
    lowFuelWarned: false,
    repairTimer: 0,
  };

  function pushLog(text) {
    state.log.push(text);
    if (state.log.length > 6) state.log.shift();
  }

  function reset() {
    ship.x = STATION.x;
    ship.y = STATION.y - 72;
    ship.vx = 0;
    ship.vy = 0;
    ship.angle = -Math.PI / 2;
    ship.fuel = SHIP.fuelMax;
    ship.hull = SHIP.hullMax;
    ship.invulnerable = 0;
    ship.thrusting = false;
    trail.length = 0;
    for (const body of system.bodies) {
      body.charted = false;
      body.scan = 0;
      if (body.parent !== null) {
        const parent = bodyById(system.bodies, body.parent);
        body.angle = 0.8;
        body.x = parent.x + Math.cos(body.angle) * body.orbit;
        body.y = parent.y + Math.sin(body.angle) * body.orbit;
      }
    }
    for (let index = 0; index < system.asteroids.length; index += 1) {
      system.asteroids[index].x = initialAsteroids[index].x;
      system.asteroids[index].y = initialAsteroids[index].y;
      system.asteroids[index].angle = initialAsteroids[index].angle;
    }
    for (const can of system.canisters) can.taken = false;
    state.log.length = 0;
    pushLog('MISSION: chart all 6 bodies, then dock home.');
    pushLog('Thrust burns fuel — refuel at Meridian Station.');
    state.cargo = 0;
    state.cargoValue = 0;
    state.credits = 0;
    state.clock = MISSION_SECONDS;
    state.charted = 0;
    state.time = 0;
    state.over = false;
    state.won = false;
    state.reason = '';
    state.lowFuelWarned = false;
    state.repairTimer = 0;
  }

  function damageShip(events, cause) {
    ship.hull -= 1;
    ship.invulnerable = SHIP.invulnerable;
    pushLog(cause);
    events |= EVENT_HIT;
    if (ship.hull <= 0) {
      state.over = true;
      state.won = false;
      state.reason = 'destroyed';
      events |= EVENT_OVER;
    }
    return events;
  }

  /**
   * One fixed step. `controls` is { left, right, thrust, brake }. With `harmless`
   * set (the title screen's backdrop) the system drifts but nothing scores,
   * burns or breaks.
   */
  function step(dt, controls, harmless) {
    let events = 0;
    state.time += dt;

    for (const body of system.bodies) {
      if (body.parent === null) continue;
      const parent = bodyById(system.bodies, body.parent);
      body.angle += body.orbitSpeed * dt;
      body.x = parent.x + Math.cos(body.angle) * body.orbit;
      body.y = parent.y + Math.sin(body.angle) * body.orbit;
    }
    for (const rock of system.asteroids) {
      rock.angle += rock.spin * dt;
      rock.x += rock.drift * dt;
      rock.y += rock.drift * 0.4 * dt;
      if (rock.x < -20) rock.x = FIELD.width + 20;
      if (rock.x > FIELD.width + 20) rock.x = -20;
      if (rock.y < -20) rock.y = FIELD.height + 20;
      if (rock.y > FIELD.height + 20) rock.y = -20;
    }
    if (harmless) return events;

    state.clock -= dt;
    if (state.clock <= 0) {
      state.clock = 0;
      state.over = true;
      state.won = false;
      state.reason = 'time';
      return events | EVENT_OVER;
    }

    if (controls.left) ship.angle -= SHIP.turn * dt;
    if (controls.right) ship.angle += SHIP.turn * dt;

    ship.thrusting = false;
    if (controls.thrust && ship.fuel > 0) {
      ship.vx += Math.cos(ship.angle) * SHIP.accel * dt;
      ship.vy += Math.sin(ship.angle) * SHIP.accel * dt;
      ship.fuel = Math.max(0, ship.fuel - SHIP.thrustBurn * dt);
      ship.thrusting = true;
    }
    if (controls.brake && ship.fuel > 0 && speedOf(ship) > 1) {
      const speed = speedOf(ship);
      const nx = ship.vx / speed;
      const ny = ship.vy / speed;
      const cut = Math.min(speed, SHIP.brake * dt);
      ship.vx -= nx * cut;
      ship.vy -= ny * cut;
      ship.fuel = Math.max(0, ship.fuel - SHIP.brakeBurn * dt);
    }
    const drag = 1 - SHIP.drag * dt;
    ship.vx *= drag;
    ship.vy *= drag;
    const speed = speedOf(ship);
    if (speed > SHIP.maxSpeed) {
      ship.vx = (ship.vx / speed) * SHIP.maxSpeed;
      ship.vy = (ship.vy / speed) * SHIP.maxSpeed;
    }
    ship.x += ship.vx * dt;
    ship.y += ship.vy * dt;
    if (ship.x < SHIP.radius) { ship.x = SHIP.radius; ship.vx = Math.abs(ship.vx) * 0.4; }
    if (ship.x > FIELD.width - SHIP.radius) { ship.x = FIELD.width - SHIP.radius; ship.vx = -Math.abs(ship.vx) * 0.4; }
    if (ship.y < SHIP.radius) { ship.y = SHIP.radius; ship.vy = Math.abs(ship.vy) * 0.4; }
    if (ship.y > FIELD.height - SHIP.radius) { ship.y = FIELD.height - SHIP.radius; ship.vy = -Math.abs(ship.vy) * 0.4; }

    trail.push({ x: ship.x, y: ship.y });
    if (trail.length > 14) trail.shift();
    if (ship.invulnerable > 0) ship.invulnerable = Math.max(0, ship.invulnerable - dt);

    if (ship.fuel < 20 && !state.lowFuelWarned) {
      state.lowFuelWarned = true;
      pushLog('LOW FUEL — return to Meridian Station.');
    }
    if (ship.fuel > 30) state.lowFuelWarned = false;

    // Scanning: hold slow and steady inside a body's reach and the survey fills in.
    for (const body of system.bodies) {
      if (body.charted) continue;
      const near = distance(ship.x, ship.y, body.x, body.y) < body.radius + SCAN.reach;
      if (near && speedOf(ship) < SCAN.maxSpeed) {
        body.scan += dt / SCAN.seconds;
        if (body.scan >= 1) {
          body.scan = 1;
          body.charted = true;
          state.charted += 1;
          state.cargo += 1;
          state.cargoValue += body.value;
          pushLog(`CHARTED ${body.name} — ${body.resource} (+${body.value} cr cargo)`);
          events |= EVENT_CHART;
        }
      } else {
        body.scan = Math.max(0, body.scan - dt / SCAN.seconds);
      }
    }

    for (const can of system.canisters) {
      if (can.taken) continue;
      if (distance(ship.x, ship.y, can.x, can.y) < SHIP.radius + 18) {
        can.taken = true;
        ship.fuel = Math.min(SHIP.fuelMax, ship.fuel + can.fuel);
        pushLog(`FUEL CANISTER +${can.fuel}`);
        events |= EVENT_FUEL;
      }
    }

    if (ship.invulnerable === 0) {
      for (const rock of system.asteroids) {
        const rockDist = distance(ship.x, ship.y, rock.x, rock.y);
        if (rockDist < rock.radius + SHIP.radius) {
          if (speedOf(ship) > 60) {
            const nx = (ship.x - rock.x) / Math.max(1, rockDist);
            const ny = (ship.y - rock.y) / Math.max(1, rockDist);
            // Bounced clear slower than the damage speed, so the knock-on
            // cannot itself land hot on the next rock.
            ship.vx = nx * 55;
            ship.vy = ny * 55;
            events = damageShip(events, 'HULL HIT — asteroid field');
          } else {
            // A slow bump: pushed clear, no damage.
            const nx = (ship.x - rock.x) / Math.max(1, rockDist);
            const ny = (ship.y - rock.y) / Math.max(1, rockDist);
            const overlap = rock.radius + SHIP.radius - rockDist;
            ship.x += nx * overlap;
            ship.y += ny * overlap;
            ship.vx *= 0.5;
            ship.vy *= 0.5;
          }
          break;
        }
      }
      if (ship.invulnerable === 0 && distance(ship.x, ship.y, SUN.x, SUN.y) < SUN.hazard) {
        events = damageShip(events, 'HEAT DAMAGE — too close to the sun');
      }
    }

    // Docking at Meridian Station: offload cargo, refuel, repair — and win.
    const docked = distance(ship.x, ship.y, STATION.x, STATION.y) < STATION.dockRange && speedOf(ship) < STATION.dockSpeed;
    if (docked) {
      ship.fuel = Math.min(SHIP.fuelMax, ship.fuel + 40 * dt);
      if (ship.hull < SHIP.hullMax) {
        state.repairTimer += dt;
        if (state.repairTimer >= 5) {
          state.repairTimer = 0;
          ship.hull += 1;
          pushLog('HULL REPAIRED at Meridian Station.');
        }
      }
      if (state.cargo > 0) {
        const earned = state.cargoValue;
        state.credits += earned;
        pushLog(`DOCKED — offloaded ${state.cargo} samples, +${earned} cr`);
        state.cargo = 0;
        state.cargoValue = 0;
        events |= EVENT_DOCK;
      }
      if (state.charted === system.bodies.length && !state.over) {
        const bonus = Math.ceil(state.clock) * 2;
        state.credits += bonus;
        state.over = true;
        state.won = true;
        state.reason = 'complete';
        pushLog(`SURVEY COMPLETE — time bonus +${bonus} cr`);
        events |= EVENT_WIN | EVENT_OVER;
      }
    }

    return events;
  }

  reset();
  return { state, reset, step };
}
