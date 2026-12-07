// The Aurelia system itself: the sun, the six bodies worth charting, the home
// station, the fuel canisters, the asteroid belt and the starfield. Built once
// from a seed, then handed to the world; nothing here knows about screens or input.
import { BELT, BODIES, CANISTERS, FIELD, STATION, STRAYS, SUN } from './config.js';

function bodyById(bodies, id) {
  for (let index = 0; index < bodies.length; index += 1) {
    if (bodies[index].id === id) return bodies[index];
  }
  return null;
}

/** A jagged rock outline: radii around a circle, fixed per asteroid. */
function rockShape(random, points) {
  const shape = [];
  for (let index = 0; index < points; index += 1) {
    shape.push(0.72 + random() * 0.5);
  }
  return shape;
}

export function createSystem(random) {
  const bodies = BODIES.map((def) => ({
    id: def.id,
    name: def.name,
    kind: def.kind,
    x: def.x ?? 0,
    y: def.y ?? 0,
    radius: def.radius,
    resource: def.resource,
    value: def.value,
    sea: def.sea,
    land: def.land,
    parent: def.parent ?? null,
    orbit: def.orbit ?? 0,
    orbitSpeed: def.orbitSpeed ?? 0,
    angle: def.angle ?? 0,
    charted: false,
    scan: 0,
  }));
  // The moon rides its parent; its place is recomputed every step.
  for (const body of bodies) {
    if (body.parent !== null) {
      const parent = bodyById(bodies, body.parent);
      body.x = parent.x + Math.cos(body.angle) * body.orbit;
      body.y = parent.y + Math.sin(body.angle) * body.orbit;
    }
  }

  const asteroids = [];
  for (let index = 0; index < BELT.count; index += 1) {
    const angle = random() * Math.PI * 2;
    const radius = BELT.inner + random() * (BELT.outer - BELT.inner);
    const rock = BELT.radiusMin + random() * (BELT.radiusMax - BELT.radiusMin);
    asteroids.push({
      x: SUN.x + Math.cos(angle) * radius,
      y: SUN.y + Math.sin(angle) * radius,
      radius: rock,
      spin: (random() - 0.5) * 0.5,
      angle: random() * Math.PI * 2,
      drift: (random() - 0.5) * BELT.drift,
      shape: rockShape(random, 8),
    });
  }
  for (let index = 0; index < STRAYS; index += 1) {
    asteroids.push({
      x: 90 + random() * (FIELD.width - 180),
      y: 90 + random() * (FIELD.height - 180),
      radius: BELT.radiusMin + random() * 8,
      spin: (random() - 0.5) * 0.5,
      angle: random() * Math.PI * 2,
      drift: (random() - 0.5) * 6,
      shape: rockShape(random, 8),
    });
  }

  const canisters = CANISTERS.map((spot) => ({ x: spot.x, y: spot.y, fuel: spot.fuel, taken: false }));

  const stars = [];
  for (let index = 0; index < 170; index += 1) {
    stars.push({
      x: random() * FIELD.width,
      y: random() * FIELD.height,
      size: 0.6 + random() * 1.7,
      phase: random() * Math.PI * 2,
      speed: 0.4 + random() * 1.1,
    });
  }

  return {
    bodies,
    asteroids,
    canisters,
    stars,
    station: { x: STATION.x, y: STATION.y, radius: STATION.radius },
    sun: { x: SUN.x, y: SUN.y, radius: SUN.radius },
  };
}

export { bodyById };
