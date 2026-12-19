export const parts = [
  {
    key: 'port',
    name: 'PORT ENG',
    effect: 'Reduces available thrust',
  },
  {
    key: 'starboard',
    name: 'STBD ENG',
    effect: 'Reduces twin thrust and pulls yaw',
  },
  {
    key: 'drum',
    name: 'WINCH DRUM',
    effect: 'Lowers cable break threshold',
  },
  {
    key: 'controls',
    name: 'CONTROL SURFACES',
    effect: 'Slows pitch and bank response',
  },
  {
    key: 'hull',
    name: 'HULL / GEAR',
    effect: 'Reduces landing tolerance',
  },
];

export function freshDamage() {
  return { port: 1, starboard: 1, drum: 1, controls: 1, hull: 1 };
}

export function clamp(value, low, high) {
  return Math.min(high, Math.max(low, value));
}

export function damagePart(airframe, key, amount) {
  airframe.damage[key] = clamp(airframe.damage[key] - amount, 0.12, 1);
}

export function engineHealth(airframe, aircraft) {
  if (aircraft.engines === 1) {
    return airframe.damage.port;
  }
  return (airframe.damage.port + airframe.damage.starboard) * 0.5;
}

export function gearTolerance(airframe, aircraft) {
  return aircraft.gear * (0.5 + airframe.damage.hull * 0.5);
}

export function damageFromTouchdown(airframe, aircraft, contact, missed) {
  if (missed) {
    damagePart(airframe, 'hull', 0.45);
    damagePart(airframe, 'controls', 0.16);
    return;
  }
  const excess = Math.max(0, contact.sink - gearTolerance(airframe, aircraft) * 0.65);
  const sideLoad = Math.max(0, contact.crab - 8) / 240;
  damagePart(airframe, 'hull', excess * 0.07 + sideLoad);
}

export function updateHeat(airframe, weather, dt) {
  const overboost = Math.max(0, airframe.throttle - 1);
  const cooling = 0.025 + airframe.speed * 0.0004;
  airframe.cht = clamp(airframe.cht + (overboost * 1.8 - cooling) * dt, 0.25, 1.3);
  if (airframe.cht > 1) {
    damagePart(airframe, 'port', dt * 0.018);
    damagePart(airframe, 'starboard', dt * 0.012);
  }
  if (weather.storm > 0.8 && airframe.speed > 57) {
    damagePart(airframe, 'controls', dt * 0.004);
  }
}
