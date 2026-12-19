import { parts, clamp } from './damageModel.js';
import { amber, danger, ellipse, gradient, ink, ivory, label, line, polygon } from './palettes.js';

export function renderGlass(ctx, mission, scene) {
  ctx.save();
  ctx.fillStyle = scene === 'cockpit' ? '#152331a0' : '#19243265';
  ctx.beginPath();
  ctx.rect(0, 0, 1280, 490);
  ctx.moveTo(194, 488);
  ctx.bezierCurveTo(230, 130, 448, 52, 634, 83);
  ctx.bezierCurveTo(862, 72, 1052, 196, 1092, 488);
  ctx.closePath();
  ctx.fill('evenodd');
  ctx.beginPath();
  ctx.moveTo(194, 488);
  ctx.bezierCurveTo(230, 130, 448, 52, 634, 83);
  ctx.bezierCurveTo(862, 72, 1052, 196, 1092, 488);
  ctx.strokeStyle = '#c4d1ce6b';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  if (mission.plane.damage.port < 0.68) {
    renderOil(ctx, mission.elapsed);
  }
  ctx.restore();
}

function renderOil(ctx, time) {
  for (let index = 0; index < 15; index += 1) {
    const x = 239 - index * 18;
    const y = 296 + index * 3 + Math.sin(index * 1.5 + time) * 11;
    const radius = 8 + index * 1.7;
    polygon(ctx, [[x - radius, y], [x - radius * 0.6, y - radius * 0.7],
      [x + radius * 0.8, y - radius * 0.57], [x + radius, y + radius * 0.4],
      [x - radius * 0.39, y + radius * 0.73]], index % 2 ? '#43515b' : '#303c48');
  }
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  polygon(ctx, [[229, 296], [183, 282], [156, 304], [214, 305]], '#abb8bc42');
  ellipse(ctx, 232, 296, 8, 3, ivory);
  ctx.restore();
}

function gauge(ctx, x, y, radius, name, value, number, alert = false, captionAbove = false) {
  const color = alert ? danger : amber;
  ellipse(ctx, x, y + 3, radius + 4, radius + 4, '#101317', '#52606b', 2);
  ellipse(ctx, x, y, radius, radius, '#1a1c1c', '#887356', 1.4);
  ctx.save();
  ctx.translate(x, y);
  for (let index = 0; index <= 14; index += 1) {
    const angle = (0.76 + index / 14 * 1.48) * Math.PI;
    const long = index % 2 === 0;
    const inner = radius - (long ? 10 : 6);
    line(ctx, [[Math.cos(angle) * inner, Math.sin(angle) * inner],
      [Math.cos(angle) * (radius - 3), Math.sin(angle) * (radius - 3)]], color, long ? 1.6 : 0.8);
  }
  const needle = (0.76 + clamp(value, 0, 1) * 1.48) * Math.PI;
  const pointer = [Math.cos(needle) * radius * 0.77, Math.sin(needle) * radius * 0.77];
  line(ctx, [[-pointer[0] * 0.18, -pointer[1] * 0.18], pointer], ivory, 2.4);
  ellipse(ctx, 0, 0, 4, 4, color, '#090d11', 1);
  label(ctx, name, 0, radius * (captionAbove ? -0.48 : 0.44), radius > 45 ? 11 : 9, color, 'center');
  label(ctx, number, 0, radius * (captionAbove ? 0.57 : 0.7), captionAbove ? 11 : (radius > 45 ? 12 : 9), ivory, 'center');
  ctx.restore();
}

function renderMirror(ctx) {
  const frame = [[493, 395], [636, 395], [647, 403], [638, 450], [495, 451], [485, 435]];
  polygon(ctx, frame, '#202830', '#9ba4a1', 2);
  polygon(ctx, [[495, 401], [632, 401], [638, 410], [631, 444], [502, 444], [493, 432]],
    gradient(ctx, 0, 401, 0, 445, [[0, '#96a8aa'], [1, '#36515c']]));
  polygon(ctx, [[495, 420], [524, 413], [561, 423], [596, 419], [635, 424], [631, 442],
    [502, 443]], '#4e6770');
  line(ctx, [[563, 402], [563, 425], [569, 429], [574, 425]], ivory, 2.2);
  label(ctx, 'BELLY HOOK', 563, 440, 8, ivory, 'center');
  line(ctx, [[561, 451], [561, 468]], '#20272d', 8);
}

function renderWiper(ctx, time) {
  const angle = -0.53 + Math.sin(time * 1.55) * 0.28;
  ctx.save();
  ctx.translate(462, 464);
  ctx.rotate(angle);
  line(ctx, [[0, 0], [52, -135]], '#262d32', 5);
  line(ctx, [[29, -76], [81, -183]], '#1a252b', 6);
  line(ctx, [[30, -78], [80, -180]], '#65727b', 1.2);
  ctx.restore();
}

function renderStruts(ctx) {
  polygon(ctx, [[0, 0], [71, 0], [208, 492], [153, 560], [0, 344]], '#222930');
  polygon(ctx, [[45, 0], [64, 0], [200, 498], [175, 509]], '#56616b');
  polygon(ctx, [[1214, 0], [1280, 0], [1280, 515], [1150, 534], [1086, 492]], '#232b32');
  polygon(ctx, [[1214, 0], [1228, 0], [1112, 491], [1086, 492]], '#58646d');
  polygon(ctx, [[443, 0], [905, 0], [845, 22], [511, 22]], '#222c34');
}

function renderFaultRail(ctx, mission) {
  let row = 0;
  for (const part of parts) {
    if (mission.aircraft.engines === 1 && part.key === 'starboard') {
      continue;
    }
    if (mission.plane.damage[part.key] > 0.72) {
      continue;
    }
    const y = 513 + row * 32;
    ctx.fillStyle = '#332329';
    ctx.fillRect(53, y, 216, 27);
    label(ctx, part.name, 62, y + 12, 11, danger);
    label(ctx, part.effect, 62, y + 23, 9, ivory);
    row += 1;
  }
  if (row === 0) {
    label(ctx, 'SYSTEMS', 61, 530, 11, '#8d9b9b');
    ellipse(ctx, 62, 546, 3, 3, amber);
    label(ctx, 'CHECKED', 75, 550, 11, ivory);
  }
}

function renderThrottleQuadrant(ctx, throttle) {
  const shell = [[127, 591], [263, 591], [289, 655], [95, 655]];
  polygon(ctx, shell, '#242c32', '#677276', 1.2);
  line(ctx, [[158, 601], [141, 641]], '#14191d', 8);
  line(ctx, [[209, 601], [224, 641]], '#14191d', 8);
  const travel = clamp(throttle / 1.1, 0, 1);
  const y = 641 - travel * 40;
  for (const x of [141 + travel * 17, 224 - travel * 15]) {
    line(ctx, [[x, y + 8], [x, y - 9]], '#a5aca5', 3);
    ellipse(ctx, x, y - 10, 12, 5.5, '#586466', '#999f94', 1);
  }
  label(ctx, 'POWER', 182, 650, 9, amber, 'center');
}

export function renderCockpit(ctx, mission) {
  const { plane, winch, weather } = mission;
  renderStruts(ctx);
  renderWiper(ctx, mission.elapsed);
  const dash = [[0, 473], [165, 470], [310, 441], [431, 451], [642, 476],
    [861, 439], [1066, 454], [1280, 473], [1280, 720], [0, 720]];
  polygon(ctx, dash, gradient(ctx, 0, 452, 0, 720, [[0, '#343a3e'], [0.4, ink], [1, '#0b1016']]),
    '#69747a', 3);
  line(ctx, [[0, 481], [169, 479], [308, 450], [429, 459], [642, 484], [863, 448],
    [1065, 462], [1280, 482]], '#161c22', 4);
  renderMirror(ctx);
  renderFaultRail(ctx, mission);
  renderThrottleQuadrant(ctx, plane.throttle);
  gauge(ctx, 335, 553, 46, 'AIR SPEED', plane.speed / 82, Math.round(plane.speed * 1.944) + ' KT');
  gauge(ctx, 446, 554, 48, 'ALTITUDE', plane.altitude / 250, Math.round(plane.altitude) + ' M');
  gauge(ctx, 551, 567, 39, 'VARIO', 0.5 + plane.vertical / 16, plane.vertical.toFixed(1));
  gauge(ctx, 644, 566, 38, 'COURSE', plane.heading / 360, Math.round(plane.heading) + '°');
  gauge(ctx, 733, 559, 40, 'RPM', plane.throttle / 1.1, Math.round(plane.throttle * 2640));
  gauge(ctx, 829, 549, 43, 'CHT', plane.cht / 1.2, Math.round(plane.cht * 220) + '°', plane.cht > 1);
  gauge(ctx, 966, 542, 65, 'WINCH TENSION', winch.tension,
    winch.length < 1 ? 'CABLE STOWED' : Math.round(winch.tension * 100) + '%', winch.tension > 0.75, true);
  gauge(ctx, 1109, 556, 40, 'FUEL', plane.fuel / mission.aircraft.capacity, Math.round(plane.fuel) + ' L');
  gauge(ctx, 1188, 568, 32, 'BARO', (weather.pressure - 966) / 52, Math.round(weather.pressure));
  line(ctx, [[295, 631], [1219, 631]], '#4c4d42', 1);
  for (let index = 0; index < 15; index += 1) {
    const x = 331 + index * 59;
    ellipse(ctx, x, 649, 9, 6, '#2c3030', '#565b59', 1);
    line(ctx, [[x, 655], [x + 1, 643]], '#8c8f80', 2);
    if (index % 4 === 0) {
      ellipse(ctx, x + 16, 651, 2.3, 2.3, amber);
    }
  }
}
