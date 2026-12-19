import { clamp, engineHealth, freshDamage, updateHeat } from './damageModel.js';
import { advanceWinch, cableDrag } from './winchPendulum.js';

export const FIXED_STEP = 1 / 60;

export function makePlane(aircraft, fuel, damage = freshDamage()) {
  return {
    x: 0,
    z: 0,
    altitude: 72,
    speed: aircraft.trimSpeed,
    vertical: 0,
    lateral: 0,
    bank: 0,
    pitch: 0,
    heading: 270,
    yaw: 0,
    throttle: 0.69,
    fuel: Math.min(fuel, aircraft.capacity),
    cht: 0.4,
    damage: { ...damage },
    grounded: false,
    stalled: false,
    extraMass: 0,
  };
}

function approach(value, destination, rate, dt) {
  return value + (destination - value) * Math.min(1, rate * dt);
}

function advanceGround(plane, aircraft, controls, dt) {
  const drag = controls.brake ? aircraft.brake * plane.damage.hull : 0.65;
  plane.speed = Math.max(0, plane.speed - drag * dt);
  plane.z += plane.speed * dt;
  plane.x += controls.yaw * plane.speed * dt * 0.13;
  plane.bank = approach(plane.bank, 0, 5, dt);
  plane.pitch = approach(plane.pitch, 0, 5, dt);
}

export function advanceFlight(plane, winch, aircraft, controls, weather, dt = FIXED_STEP) {
  plane.throttle = clamp(plane.throttle + controls.throttle * dt * 0.28, 0, 1.1);
  const throttle = plane.fuel > 0 ? plane.throttle : 0;
  plane.fuel = Math.max(0, plane.fuel - aircraft.burn * (0.12 + throttle ** 1.4) * cableDrag(winch) * dt);
  updateHeat(plane, weather, dt);
  if (plane.grounded) {
    advanceGround(plane, aircraft, controls, dt);
    return;
  }
  const response = aircraft.handling * (0.45 + plane.damage.controls * 0.55);
  plane.bank = approach(plane.bank, controls.bank * 0.64, 2.5 * response, dt);
  plane.pitch = approach(plane.pitch, controls.pitch * 0.24, 2 * response, dt);
  const asymmetry = aircraft.engines === 2 ? (plane.damage.port - plane.damage.starboard) * 0.08 : 0;
  const travel = 9.81 * Math.tan(plane.bank) / Math.max(plane.speed, 15);
  plane.yaw = clamp(plane.yaw + (travel + controls.yaw * 0.22 + asymmetry) * dt, -1.3, 1.3);
  plane.heading = (630 + plane.yaw * 180 / Math.PI) % 360;

  // Resolve thrust, air drag and gravity along the flight path.
  const mass = aircraft.mass + plane.fuel * 0.78 + winch.mass + plane.extraMass;
  const thrust = aircraft.thrust * throttle * engineHealth(plane, aircraft);
  const drag = aircraft.drag * plane.speed ** 2 * (1 + Math.abs(plane.bank) * 0.22);
  const forward = (thrust - drag) / mass - plane.pitch * 5 + winch.pullZ;
  plane.speed = clamp(plane.speed + forward * dt, 12, 89);
  const ratio = plane.speed / aircraft.stall;
  plane.stalled = ratio < 1.06;
  const lift = clamp((ratio - aircraft.trimSpeed / aircraft.stall) * aircraft.lift * aircraft.liftReserve,
    -6, 2.2);
  const sink = plane.stalled ? (1.06 - ratio) * 12 : 0;
  const vertical = plane.speed * (plane.pitch - Math.abs(plane.bank) * 0.025) + lift - sink + weather.updraft;
  const previous = plane.vertical;
  plane.vertical = approach(plane.vertical, vertical, 1.2, dt);
  const lateral = Math.sin(plane.yaw) * plane.speed + weather.crosswind + winch.pullX;
  const sideAcceleration = (lateral - plane.lateral) * 1.5;
  plane.lateral += sideAcceleration * dt;
  const acceleration = {
    x: sideAcceleration + Math.sin(plane.bank) * 11,
    y: (plane.vertical - previous) / dt,
    z: forward,
  };
  advanceWinch(winch, plane, aircraft, controls.winch, acceleration, dt);
  plane.x += plane.lateral * dt;
  plane.z += Math.cos(plane.yaw) * plane.speed * dt;
  plane.altitude += plane.vertical * dt;
}
