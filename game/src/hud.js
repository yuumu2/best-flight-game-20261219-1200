import { clamp } from './damageModel.js';
import { stageOf, targetOf } from './missionDirector.js';
import { amber, bracket, danger, green, ink, ivory, label, line, polygon } from './palettes.js';

function headingTape(ctx, mission, small) {
  const heading = mission.plane.heading;
  const center = 640;
  const top = small ? 19 : 22;
  ctx.fillStyle = '#18252bd9';
  ctx.fillRect(center - 114, top, 228, 48);
  line(ctx, [[center - 114, top + 48], [center + 114, top + 48]], '#c6d5ce88');
  const start = Math.floor((heading - 25) / 5) * 5;
  for (let mark = start; mark <= heading + 25; mark += 5) {
    const x = center + (mark - heading) * 4;
    if (x < center - 102) {
      continue;
    }
    const major = mark % 10 === 0;
    line(ctx, [[x, top + 8], [x, top + (major ? 17 : 13)]], ivory, 1);
    if (major && Math.abs(x - center) > 46) {
      label(ctx, (mark + 360) % 360, x, top + 35, 11, ivory, 'center');
    }
  }
  polygon(ctx, [[center - 5, top + 3], [center + 5, top + 3], [center, top + 12]], amber);
  ctx.fillStyle = '#18252b';
  ctx.fillRect(center - 32, top + 17, 64, 25);
  label(ctx, Math.round(heading).toString().padStart(3, '0') + '°', center, top + 36, 22, amber, 'center');
  line(ctx, [[center - 32, top + 42], [center + 32, top + 42]], amber, 1);
}

function metric(ctx, x, title, value, unit, align = 'left') {
  const start = align === 'left' ? x : x - 143;
  ctx.fillStyle = '#15242bdd';
  ctx.fillRect(start, 22, 143, 68);
  line(ctx, [[start, 22], [start + 143, 22]], '#ccd8d0aa', 1);
  const textX = align === 'left' ? x + 12 : x - 12;
  label(ctx, title, textX, 41, 11, '#b1c5c6', align);
  label(ctx, value + ' ' + unit, textX, 74, 27, ivory, align);
}

function bar(ctx, x, y, width, title, reading, fraction, warning = false) {
  ctx.fillStyle = '#16232bdc';
  ctx.fillRect(x, y, width, 44);
  const color = warning ? danger : amber;
  label(ctx, title, x + 9, y + 17, 10, ivory);
  label(ctx, reading, x + width - 9, y + 17, 12, color, 'right');
  ctx.fillStyle = '#42535b';
  ctx.fillRect(x + 9, y + 26, width - 18, 5);
  ctx.fillStyle = color;
  ctx.fillRect(x + 9, y + 26, (width - 18) * clamp(fraction, 0, 1), 5);
}

function gustStrip(ctx, mission) {
  const x = 27;
  const y = 582;
  ctx.fillStyle = '#15242be0';
  ctx.fillRect(x, y, 238, 70);
  label(ctx, 'GUST WINDOW', x + 10, y + 17, 11, ivory);
  label(ctx, '+12 S', x + 225, y + 17, 11, '#afc0bd', 'right');
  const window = mission.weather.crest ? 'CREST' : 'TROUGH ' + Math.ceil(mission.weather.secondsToCrest) + ' S';
  label(ctx, window, x + 122, y + 17, 9, mission.weather.crest ? amber : green);
  for (const [index, gust] of mission.weather.outlook.entries()) {
    const height = 5 + gust * 23;
    ctx.fillStyle = gust > 0.62 ? '#d3a264' : '#80aaa5';
    ctx.fillRect(x + 10 + index * 9, y + 55 - height, 6, height);
  }
  line(ctx, [[x + 9, y + 57], [x + 224, y + 57]], '#779092', 1);
}

function navigation(ctx, mission, cockpit) {
  const target = targetOf(mission);
  const dx = target.x - mission.plane.x;
  const distance = target.z - mission.plane.z;
  const range = Math.hypot(dx, distance);
  const deviation = Math.atan2(dx, Math.max(60, distance)) - mission.plane.yaw;
  const x = clamp(640 + deviation * 240, 315, 965);
  const y = cockpit ? 83 : 94;
  polygon(ctx, [[x, y - 6], [x + 7, y], [x, y + 6], [x - 7, y]], null, amber, 2);
  label(ctx, (range / 1000).toFixed(2) + ' KM', x + 15, y + 4, 12, ivory);
  label(ctx, target.name.toUpperCase(), 1252, 120, 12, ivory, 'right');
  if (mission.stage === 2) {
    label(ctx, 'RWY ' + mission.sector.bearing / 10 + '  ·  X-WIND '
      + Math.round(mission.weather.crosswind * 1.944) + ' KT', 1252, 142, 11, amber, 'right');
  }
}

function approachGuide(ctx, mission) {
  const target = targetOf(mission);
  const distance = Math.max(0, target.z - mission.plane.z);
  const desired = target.altitude + distance * 0.036;
  const error = mission.plane.altitude - desired;
  const y = 203;
  const x = 1229;
  bracket(ctx, x - 11, y - 36, 22, 72, '#aebfbd');
  line(ctx, [[x - 6, y], [x + 6, y]], ivory);
  const offset = clamp(error, -30, 30);
  polygon(ctx, [[x - 8, y + offset], [x - 1, y + offset - 4],
    [x + 6, y + offset], [x - 1, y + offset + 4]], error < -16 ? danger : amber);
  label(ctx, 'PATH', x, y + 53, 9, ivory, 'center');
}

function cockpitAuxiliaries(ctx, mission) {
  const wind = Math.round(mission.weather.windBearing);
  label(ctx, 'WIND ' + wind + '°', 1251, 158, 10, ivory, 'right');
  label(ctx, Math.round(mission.weather.pressure) + ' hPa', 1251, 174, 10, amber, 'right');
  label(ctx, 'CABLE ' + Math.round(mission.winch.length) + ' M', 1251, 190, 10, ivory, 'right');
  const x = 39;
  const y = 145;
  ctx.fillStyle = '#14252cc7';
  ctx.fillRect(x - 8, y - 18, 144, 51);
  const status = mission.weather.crest ? 'CREST' : 'TROUGH';
  label(ctx, status + '  /  +12S', x, y - 2, 9, ivory);
  for (const [index, gust] of mission.weather.outlook.entries()) {
    const height = 3 + 16 * gust;
    ctx.fillStyle = gust > 0.6 ? amber : '#85a6a7';
    ctx.fillRect(x + index * 5.2, y + 24 - height, 3.1, height);
  }
}

function powerReadout(ctx, mission) {
  const power = Math.round(mission.plane.throttle * 100);
  const color = power > 100 ? danger : amber;
  const temperature = Math.round(mission.plane.cht * 220);
  label(ctx, 'PWR ' + power + '%', 29, 140, 12, color);
  label(ctx, 'CHT ' + temperature + '°', 110, 140, 10, mission.plane.cht > 1 ? danger : ivory);
}

function radioBar(ctx, mission) {
  ctx.fillStyle = '#131f27ec';
  ctx.fillRect(0, 672, 1280, 48);
  line(ctx, [[27, 672], [1253, 672]], '#95a9a744', 1);
  for (let index = 0; index < 6; index += 1) {
    const height = 3 + (index * 7 % 13);
    line(ctx, [[29 + index * 4, 695 - height / 2], [29 + index * 4, 695 + height / 2]], amber, 1.6);
  }
  label(ctx, 'KESTREL BASE', 63, 700, 13, amber);
  label(ctx, mission.radio, 194, 700, 13, ivory);
}

function onboarding(ctx, mission) {
  if (mission.sortie.title !== 'Brass Ring') {
    return;
  }
  let message = '';
  if (mission.stage === 0 && !mission.hints.throttle) {
    message = 'W / S   Set engine power';
  }
  if (mission.stage === 1 && !mission.hints.winch) {
    message = 'Scroll or R / F   Lower the load';
  }
  if (mission.stage === 1 && mission.hints.winch) {
    message = 'Space   Release when the deck ring turns green';
  }
  if (mission.stage === 2 && !mission.plane.grounded) {
    message = 'Shift   Brake after touchdown   /   G   Go around';
  }
  if (message) {
    label(ctx, message, 29, 560, 12, ivory);
  }
}

export function renderHUD(ctx, mission, scene) {
  const cover = scene === 'cover';
  const cockpit = scene === 'cockpit' || scene === 'panel';
  metric(ctx, 27, 'AIRSPEED', Math.round(mission.plane.speed * 1.944), 'KT');
  metric(ctx, 1253, 'ALTITUDE', Math.round(mission.plane.altitude), 'M', 'right');
  headingTape(ctx, mission, cover);
  radioBar(ctx, mission);
  if (cover) {
    return;
  }
  navigation(ctx, mission, cockpit);
  if (mission.stage === 2) {
    approachGuide(ctx, mission);
  }
  if (cockpit) {
    cockpitAuxiliaries(ctx, mission);
  }
  if (!cockpit) {
    const plane = mission.plane;
    const winch = mission.winch;
    label(ctx, stageOf(mission).kind.toUpperCase() + '   0' + (mission.stage + 1) + '/03', 28, 117, 12, ivory);
    powerReadout(ctx, mission);
    bar(ctx, 1052, 504, 201, 'FUEL', Math.round(plane.fuel) + ' L', plane.fuel / mission.aircraft.capacity);
    bar(ctx, 1052, 551, 201, 'TENSION', Math.round(winch.tension * 100) + '%', winch.tension,
      winch.tension > 0.75);
    bar(ctx, 1052, 598, 201, 'CABLE', Math.round(winch.length) + ' M', winch.length / 120);
    gustStrip(ctx, mission);
    onboarding(ctx, mission);
  }
  if (mission.plane.stalled) {
    label(ctx, 'STALL', 29, 157, 13, danger);
  }
  if (mission.hold > 0) {
    ctx.beginPath();
    ctx.arc(1010, 606, 15, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * clamp(mission.hold / 0.35, 0, 1));
    ctx.strokeStyle = green;
    ctx.lineWidth = 3;
    ctx.stroke();
  }
}

export function renderDecision(ctx, card, hits) {
  ctx.fillStyle = '#121b237b';
  ctx.fillRect(0, 0, 1280, 720);
  ctx.fillStyle = ink;
  ctx.fillRect(272, 212, 736, 287);
  line(ctx, [[272, 212], [1008, 212]], amber, 3);
  label(ctx, 'KESTREL BASE  /  MAREN LIND', 305, 252, 13, amber);
  label(ctx, card.title, 305, 301, 38, ivory, 'left', 'sans');
  for (const [index, option] of card.options.entries()) {
    const x = 304 + 344 * index;
    ctx.fillStyle = '#26333b';
    ctx.fillRect(x, 331, 328, 133);
    label(ctx, '0' + (index + 1), x + 14, 353, 13, amber);
    label(ctx, option.name, x + 14, 385, 20, ivory, 'left', 'sans');
    const items = [
      [option.credits, 'kr'],
      [option.mass, 'kg'],
      [option.fuel, 'L'],
      [option.pressure, 'hPa'],
    ];
    const summary = items.map(([value, unit]) => (value > 0 ? '+' : '') + value + ' ' + unit).join('   ');
    label(ctx, summary, x + 14, 439, 12, ivory);
    hits.push({ x, y: 331, w: 328, h: 133, action: 'decision', index });
  }
}
