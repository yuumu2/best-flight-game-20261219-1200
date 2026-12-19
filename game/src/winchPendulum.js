import { clamp, damagePart } from './damageModel.js';

const GRAVITY = 9.81;
const SUBSTEPS = 8;

export function makeWinch(mass = 0, length = 0) {
  return {
    mass,
    length,
    sx: 0,
    sy: 1,
    sz: 0,
    vx: 0,
    vy: 0,
    vz: 0,
    tension: 0,
    heat: 0,
    peak: 0,
    snapped: false,
    pullX: 0,
    pullZ: 0,
  };
}

function integrateDirection(winch, acceleration, dt) {
  const length = Math.max(3, winch.length);
  const ax = -acceleration.x;
  const ay = GRAVITY + acceleration.y;
  const az = -acceleration.z;
  const radial = ax * winch.sx + ay * winch.sy + az * winch.sz;
  const damping = Math.exp(-dt * 0.48);
  winch.vx = (winch.vx + (ax - radial * winch.sx) * dt / length) * damping;
  winch.vy = (winch.vy + (ay - radial * winch.sy) * dt / length) * damping;
  winch.vz = (winch.vz + (az - radial * winch.sz) * dt / length) * damping;
  winch.sx += winch.vx * dt;
  winch.sy += winch.vy * dt;
  winch.sz += winch.vz * dt;
  const norm = Math.hypot(winch.sx, winch.sy, winch.sz) || 1;
  winch.sx /= norm;
  winch.sy /= norm;
  winch.sz /= norm;
  const parallel = winch.vx * winch.sx + winch.vy * winch.sy + winch.vz * winch.sz;
  winch.vx -= parallel * winch.sx;
  winch.vy -= parallel * winch.sy;
  winch.vz -= parallel * winch.sz;
  const swing = winch.vx ** 2 + winch.vy ** 2 + winch.vz ** 2;
  return Math.max(0, radial + length * swing);
}

export function advanceWinch(winch, airframe, aircraft, command, acceleration, dt) {
  if (winch.snapped) {
    return;
  }
  const speed = (command >= 0 ? 16 : 13) * (0.45 + airframe.damage.drum * 0.55);
  winch.length = clamp(winch.length + command * speed * dt, 0, 120);
  let load = 0;
  for (let step = 0; step < SUBSTEPS; step += 1) {
    load += integrateDirection(winch, acceleration, dt / SUBSTEPS);
  }
  const transient = Math.abs(Math.sin(airframe.bank)) * Math.abs(winch.vx) * winch.length * 0.42;
  const force = (winch.mass + winch.length * 0.12) * (load / SUBSTEPS + transient);
  const limit = aircraft.winch * (0.65 + airframe.damage.drum * 0.35);
  winch.tension = force / limit + Math.abs(command) * winch.mass / 4100;
  winch.peak = Math.max(winch.peak, winch.tension);
  winch.pullX = clamp(force * winch.sx / aircraft.mass, -2.5, 2.5);
  winch.pullZ = clamp(force * winch.sz / aircraft.mass, -2.5, 2.5);
  winch.heat = clamp(winch.heat + (winch.tension ** 2 * 0.11 - 0.032) * dt, 0, 1.2);
  if (winch.heat > 0.8) {
    damagePart(airframe, 'drum', dt * 0.012);
  }
  if (winch.tension >= 1) {
    winch.snapped = true;
    winch.mass = 0;
    winch.length = 0;
    winch.pullX = 0;
    winch.pullZ = 0;
    damagePart(airframe, 'drum', 0.24);
  }
}

export function hookPosition(plane, winch) {
  return {
    x: plane.x + winch.sx * winch.length,
    z: plane.z + winch.sz * winch.length,
    altitude: plane.altitude - winch.sy * winch.length,
  };
}

export function cableDrag(winch) {
  return 1 + 0.45 * (winch.length / 100) * ((winch.mass + 25) / 375);
}

export function steadyHookHeight(plane, winch) {
  const descent = winch.length * clamp(winch.sy, 0, 1);
  return plane.altitude - descent;
}
