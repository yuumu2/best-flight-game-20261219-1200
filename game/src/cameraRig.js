import { clamp } from './damageModel.js';

export function makeCamera() {
  return { roll: 0, pitch: 0, tug: 0, bankLag: 0 };
}

export function updateCamera(camera, mission, dt) {
  const blend = Math.min(1, dt * 7);
  camera.roll += (-mission.plane.bank * 0.7 - camera.roll) * blend;
  camera.pitch += (mission.plane.pitch * 340 - camera.pitch) * blend;
  camera.bankLag += (mission.plane.bank - camera.bankLag) * Math.min(1, dt * 3);
  camera.tug = Math.max(0, camera.tug - dt * 43);
}

export function worldTransform(ctx, camera, mission) {
  const stress = mission.winch.tension ** 2 * 2.5;
  const vibration = Math.sin(mission.elapsed * 73) * stress;
  ctx.translate(640 + vibration + camera.bankLag * 14, 360 + camera.pitch + camera.tug);
  ctx.rotate(camera.roll);
  ctx.translate(-640, -360);
}

export function projectTarget(mission, target) {
  const distance = target.z - mission.plane.z;
  const depth = Math.max(85, distance + 190);
  const span = clamp(860 / depth, 0.12, 4.1);
  return {
    x: 640 + (target.x - mission.plane.x) * span - mission.plane.yaw * 260,
    y: 285 + (mission.plane.altitude - target.altitude + 38) * span,
    scale: clamp(span / 1.6, 0.13, 1.65),
    distance,
  };
}
