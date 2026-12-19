import { line, polygon } from './palettes.js';

function seeded(index) {
  const value = Math.sin(index * 73.537) * 9344.24;
  return value - Math.floor(value);
}

export function renderVortices(ctx, mission, scene) {
  if (scene === 'cockpit') {
    return;
  }
  const x = scene === 'cover' ? 192 : 488;
  const y = scene === 'cover' ? 252 : 338;
  for (let index = 0; index < 10; index += 1) {
    const progress = (index / 10 + mission.elapsed * 0.15) % 1;
    const px = x - progress * 240;
    const py = y + Math.sin(progress * 7) * 16;
    polygon(ctx, [[px, py], [px - 33, py + 3], [px - 51, py + 12], [px - 14, py + 4]], '#d7e2dc59');
  }
}

export function renderWeather(ctx, mission, scene) {
  const cockpit = scene === 'cockpit' || scene === 'panel';
  const count = cockpit ? 178 : 20 + Math.round(mission.weather.storm * 100);
  const force = mission.weather.gust;
  for (let index = 0; index < count; index += 1) {
    const x = (seeded(index * 2 + 1) * 1450 + mission.elapsed * (95 + force * 80)) % 1450 - 80;
    const y = (seeded(index * 2 + 2) * 720 + mission.elapsed * 250) % 720;
    const cleared = ((x - 650) / 492) ** 2 + ((y - 460) / 370) ** 2 < 1;
    if (cockpit && (y > 462 || (cleared && index % 5 !== 0))) {
      continue;
    }
    const length = 9 + seeded(index + 8) * (18 + force * 22);
    const color = cockpit && !cleared ? '#e0edec87' : '#dbe9e64d';
    line(ctx, [[x, y], [x - length * 0.44, y + length]], color, index % 7 === 0 ? 1.7 : 0.75);
  }
  if (cockpit || mission.weather.storm > 0.65) {
    renderIceEdges(ctx, cockpit ? 0.54 : mission.weather.storm * 0.42);
  }
}

function renderIceEdges(ctx, alpha) {
  ctx.save();
  ctx.globalAlpha = alpha;
  for (let index = 0; index < 51; index += 1) {
    const side = index % 2 === 0 ? -1 : 1;
    const x = 640 + side * (640 - seeded(index + 82) * 76);
    const y = seeded(index + 170) * 420;
    const length = 8 + seeded(index + 12) * 27;
    line(ctx, [[x, y], [x - side * length, y + length * 0.65],
      [x - side * length * 0.6, y + length]], '#cad9d7a4', 0.7);
  }
  ctx.restore();
}
