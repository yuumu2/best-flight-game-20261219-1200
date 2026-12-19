import { aluminum, ellipse, gradient, ink, line, polygon } from './palettes.js';

export function aircraftScreen(mission, scene) {
  if (scene === 'cover') {
    return { x: 379, y: 251, scale: 1.18, angle: -0.1 };
  }
  return {
    x: 640 + mission.plane.bank * 90,
    y: 345 - mission.plane.pitch * 75,
    scale: 0.73,
    angle: mission.plane.bank * 0.55,
  };
}

function renderWing(ctx) {
  const finish = gradient(ctx, 0, -62, 13, 30, [
    [0, '#ff9b72'],
    [0.24, '#df603f'],
    [0.49, '#ba412c'],
    [0.67, '#e16440'],
    [1, '#a54332'],
  ]);
  polygon(ctx, [[-45, -30], [-147, -100], [-126, -109], [25, -69], [113, -40],
    [208, 43], [183, 57], [55, 9], [-6, 4]], finish, '#332f32', 2);
  polygon(ctx, [[-147, -100], [-126, -109], [25, -69], [113, -40], [208, 43],
    [198, 45], [106, -30], [21, -60]], aluminum);
  polygon(ctx, [[-107, -83], [-42, -67], [14, -48], [-8, -39]], '#ef7751');
  polygon(ctx, [[70, -28], [100, -22], [173, 34], [147, 28]], '#ed7757');
  line(ctx, [[-117, -89], [-62, -68], [-35, -47]], '#a94b37', 1.5);
  line(ctx, [[68, -6], [140, 24], [178, 47]], '#983f32', 1.5);
  ellipse(ctx, -137, -101, 4, 2.6, '#fbede0');
  ellipse(ctx, 196, 47, 4, 2.6, '#f4f7d7');
}

function renderTail(ctx) {
  polygon(ctx, [[-181, 10], [-229, -16], [-212, -22], [-124, -4], [-99, 9],
    [-82, 35], [-103, 39]], '#df6648', '#50382e', 2);
  polygon(ctx, [[-229, -16], [-212, -22], [-124, -4], [-131, -1]], aluminum);
  polygon(ctx, [[-183, 5], [-190, -57], [-165, -64], [-138, -11], [-117, 9]],
    '#e47150', '#593e37', 2);
  polygon(ctx, [[-190, -57], [-165, -64], [-162, -57], [-187, -51]], '#f0d5bc');
  line(ctx, [[-171, -54], [-147, 0]], '#8f473c', 1.5);
}

function renderCabin(ctx, registry) {
  const enamel = gradient(ctx, 0, -42, 2, 43, [
    [0, '#f3b08c'],
    [0.19, '#f37a51'],
    [0.45, '#d55136'],
    [0.62, '#ef744d'],
    [1, '#9d4437'],
  ]);
  const body = [[-197, 9], [-126, -12], [-65, -27], [-23, -48], [41, -44], [78, -20],
    [134, -8], [147, 6], [126, 27], [73, 39], [-41, 39], [-142, 26]];
  polygon(ctx, body, enamel, '#4e3934', 2.5);
  polygon(ctx, [[-171, 13], [-66, -9], [42, 4], [111, 6], [121, 13], [41, 12],
    [-69, -1]], '#e9c1a8');
  polygon(ctx, [[-23, -43], [37, -40], [61, -25], [48, -15], [-28, -23]], '#243b47');
  polygon(ctx, [[-21, -39], [35, -37], [51, -30], [-24, -29]], '#91a6ab');
  polygon(ctx, [[64, -24], [84, -17], [96, -8], [62, -12]], '#263f4b');
  polygon(ctx, [[-54, -18], [-36, -21], [-39, 0], [-59, -3]], '#2f4651');
  line(ctx, [[-32, -19], [-36, 24], [41, 29], [49, -13]], '#aa503d', 1.6);
  line(ctx, [[-174, 22], [-52, 36], [73, 39], [126, 27]], '#faad83', 1.4);
  ctx.save();
  ctx.transform(1, 0.08, 0, 1, -123, 15);
  ctx.fillStyle = '#f2deca';
  ctx.textAlign = 'left';
  ctx.font = '900 11px monospace';
  ctx.fillText(registry, 0, 0);
  ctx.restore();
}

function renderProp(ctx, x, y, time, size) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size, size);
  ctx.rotate(0.16);
  ellipse(ctx, 0, 0, 12, 55, '#d0e0e62a', '#d8ebed66', 1);
  for (let index = 0; index < 3; index += 1) {
    const angle = time * 46 + index * Math.PI / 1.5;
    const ex = Math.cos(angle) * 9;
    const ey = Math.sin(angle) * 52;
    line(ctx, [[0, 0], [ex, ey]], '#c8dbdfaa', 2.5);
    ellipse(ctx, ex, ey, 2, 3, '#f5e3c4');
  }
  ellipse(ctx, 0, 0, 12, 8, '#aebfc6', '#263941', 2);
  ellipse(ctx, 5, -2, 3, 2, '#edf5ec');
  ctx.restore();
}

function renderGlint(ctx, time) {
  const intensity = 0.36 + Math.cos(time * 2.4) ** 6 * 0.48;
  ctx.save();
  ctx.globalAlpha = intensity;
  line(ctx, [[-59, -74], [-16, -62], [19, -53]], '#f5e9c9', 1.6);
  line(ctx, [[77, -34], [105, -25], [129, -8]], '#fae0bc', 1.1);
  ellipse(ctx, 37, -34, 7, 2, '#e3dad0');
  ctx.restore();
}

export function renderAircraft(ctx, aircraft, x, y, scale, angle, time) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(scale, scale);
  renderTail(ctx);
  renderCabin(ctx, aircraft.registry);
  renderWing(ctx);
  renderGlint(ctx, time);
  polygon(ctx, [[-12, 30], [5, 33], [-1, 59], [-12, 57]], aluminum);
  polygon(ctx, [[72, 28], [84, 26], [89, 50], [76, 54]], aluminum);
  ellipse(ctx, -9, 56, 10, 12, ink, '#58656b', 2);
  ellipse(ctx, 82, 50, 9, 11, ink, '#58656b', 2);
  ellipse(ctx, -9, 55, 3, 4, '#a7b5ba');
  ellipse(ctx, 83, 49, 3, 4, '#a7b5ba');
  renderProp(ctx, 147, 6, time, 1);
  if (aircraft.engines === 2) {
    polygon(ctx, [[69, 1], [89, -20], [120, -10], [132, 12], [106, 26]], '#c4573d', aluminum, 2);
    renderProp(ctx, 127, 5, time + 0.05, 0.72);
    renderProp(ctx, 46, -62, time + 0.01, 0.67);
  }
  ctx.restore();
}

export function renderAircraftShadow(ctx, mission, scene) {
  const pose = aircraftScreen(mission, scene);
  const altitude = mission.plane.altitude;
  const x = pose.x + altitude * 0.85;
  const y = pose.y + 121 + altitude * 1.1;
  const spread = 38 + altitude * 0.38;
  for (let index = 5; index > 0; index -= 1) {
    const radius = spread + index * 6;
    ellipse(ctx, x, y, radius, radius * 0.22, '#101e2417');
  }
}

export function renderStrobe(ctx, mission, scene) {
  const pose = aircraftScreen(mission, scene);
  const pulse = Math.max(0, Math.cos(mission.elapsed * 7)) ** 14;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = 0.3 + pulse * 0.6;
  const x = pose.x + pose.scale * 197;
  const y = pose.y + pose.scale * 31;
  ellipse(ctx, x, y, 12, 5, '#7297a166');
  line(ctx, [[x - 21, y], [x + 22, y]], '#b6d5d4', 0.8);
  ellipse(ctx, x, y, 2.8, 2.8, '#f4f0d9');
  ctx.restore();
}
