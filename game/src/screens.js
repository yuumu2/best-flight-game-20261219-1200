import { aircraft } from './aircraftData.js';
import { refits } from './campaignData.js';
import { sorties } from './sortiesData.js';
import { sectors } from './sectorsData.js';
import { parts, clamp } from './damageModel.js';
import { amber, danger, ellipse, gradient, green, ink, ivory, label, line, polygon } from './palettes.js';

const muted = '#a4b7bd';
const drafting = '#273740';
const paper = '#e6e2d2';
const stamp = '#9e3c46';

function button(ctx, hits, title, action, x, y, w, h, index, primary = false) {
  ctx.fillStyle = primary ? '#ddc49d' : '#293943';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = primary ? '#f1dbc1' : '#61747b';
  ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
  label(ctx, title, x + w / 2, y + h / 2 + 5, 13, primary ? ink : ivory, 'center');
  hits.push({ x, y, w, h, action, index });
}

function draftingGrid(ctx, y0, y1) {
  for (let x = 30; x < 1280; x += 28) {
    line(ctx, [[x, y0], [x, y1]], x % 4 === 2 ? '#4b66704d' : '#415b6540', 0.6);
  }
  for (let y = y0; y < y1; y += 28) {
    line(ctx, [[29, y], [1251, y]], '#415b6566', 0.6);
  }
}

function technicalAirframe(ctx, twin) {
  ctx.save();
  ctx.translate(642, 259);
  const shell = [[-317, 25], [-256, 7], [-179, -1], [-114, -24], [-41, -52], [28, -49],
    [62, -29], [174, -18], [240, -3], [263, 14], [250, 34], [171, 48], [-61, 43], [-217, 35]];
  polygon(ctx, [[-261, 16], [-293, -63], [-257, -66], [-206, -12], [-168, 3]],
    '#3b535b', '#adbec0', 2);
  polygon(ctx, [[-330, 19], [-281, -11], [-201, -4], [-151, 22], [-249, 29]],
    '#577079', '#adbec0', 1.8);
  polygon(ctx, shell, '#485f67', '#c5d4d1', 2.2);
  polygon(ctx, [[-309, 25], [-185, 13], [-85, -13], [46, -23], [166, -13], [239, 3],
    [246, 23], [169, 39], [-96, 33]], '#23363f', '#8da3a7', 1.4);
  polygon(ctx, [[-107, -22], [-40, -48], [24, -46], [49, -31], [-26, -30]],
    '#9eb0ae', '#d2dcd3', 1);
  polygon(ctx, [[-111, -4], [-63, -19], [82, -20], [172, 1], [174, 27], [-96, 26]],
    '#647c80', '#abc0ba', 1);
  for (let index = 0; index < 18; index += 1) {
    const x = -239 + index * 26;
    line(ctx, [[x, index < 5 ? 13 - index * 3 : -15], [x + 5, 34]], '#a0b5b286', 1);
  }
  for (const y of [-6, 9, 21, 31]) {
    line(ctx, [[-181, y + 9], [-86, y], [204, y]], '#a5b9b07d', 1);
  }
  polygon(ctx, [[-84, 34], [-1, -5], [112, 9], [234, 91], [202, 105], [75, 60]],
    '#58727a', '#b6c8c7', 2);
  polygon(ctx, [[-84, 34], [-1, -5], [112, 9], [234, 91], [226, 95], [106, 19],
    [-12, 4]], '#a5b7b7');
  for (let index = 0; index < 10; index += 1) {
    const x = 8 + index * 20;
    line(ctx, [[x, 10 + index * 7], [x - 27, 34 + index * 6]], '#a1b4b588', 0.8);
  }
  ellipse(ctx, 200, 14, 27, 20, '#304651', '#9fb3b2', 2);
  ellipse(ctx, 200, 14, 15, 11, '#5b7277', '#adbbaf', 1);
  ellipse(ctx, -19, 44, 17, 13, '#293e49', '#a4b8b7', 2);
  ellipse(ctx, -19, 44, 7, 6, '#9eada6');
  line(ctx, [[-76, 40], [-50, 75], [-29, 77]], '#9cadaa', 4);
  line(ctx, [[115, 43], [113, 78], [95, 80]], '#9cadaa', 4);
  for (const x of [-32, 96]) {
    ellipse(ctx, x, 79, 15, 17, '#17252d', '#a2b3b2', 2);
    ellipse(ctx, x, 79, 5, 6, '#849a9d');
  }
  line(ctx, [[247, 14], [278, 13]], '#c5d1c7', 3);
  ellipse(ctx, 278, 13, 8, 54, null, '#b3c6c69a', 1.3);
  line(ctx, [[275, -36], [281, 67]], '#9fb4b6', 2);
  if (twin) {
    ellipse(ctx, 116, 39, 46, 16, '#314753', '#b9ccca', 2);
    ellipse(ctx, 157, 39, 7, 43, null, '#b3c6c69a', 1.3);
  }
  line(ctx, [[-325, 112], [282, 112]], '#647f88', 1);
  for (let x = -325; x <= 282; x += 25) {
    line(ctx, [[x, 108], [x, 116]], '#8099a0', 1);
  }
  ctx.restore();
}

function faultCallout(ctx, x, y, points, title, detail, alert) {
  const color = alert ? danger : '#b5c8ca';
  line(ctx, points, color, 1.2);
  const [tx, ty] = points[points.length - 1];
  ellipse(ctx, tx, ty, 4, 4, drafting, color, 1.5);
  label(ctx, title, x, y, 15, color);
  label(ctx, detail, x, y + 19, 10, ivory);
}

function barometer(ctx, pressure) {
  const x = 926;
  const y = 48;
  ellipse(ctx, x, y, 24, 24, '#27353a', '#677e84', 2);
  for (let index = 0; index < 9; index += 1) {
    const angle = 2.3 + index * 0.45;
    line(ctx, [[x + Math.cos(angle) * 15, y + Math.sin(angle) * 15],
      [x + Math.cos(angle) * 19, y + Math.sin(angle) * 19]], amber, 1);
  }
  const angle = 2.3 + (pressure - 966) / 52 * 3.6;
  line(ctx, [[x, y], [x + Math.cos(angle) * 15, y + Math.sin(angle) * 15]], ivory, 2);
  label(ctx, Math.round(pressure) + ' hPa', 965, 46, 14, ivory);
  label(ctx, 'BAROMETER', 965, 63, 10, muted);
}

function icon(ctx, kind, x, y) {
  ctx.save();
  ctx.translate(x, y);
  const edge = '#a9bcb9';
  if (kind === 'cell') {
    polygon(ctx, [[-38, -13], [-24, -31], [28, -31], [39, -17], [39, 26],
      [-40, 26]], '#698188', edge, 2);
    polygon(ctx, [[-19, -31], [-19, -40], [1, -40], [1, -31]], '#a4b2a9');
    polygon(ctx, [[-26, -16], [25, -16], [17, 11], [-19, 11]], '#344952', edge, 1);
    line(ctx, [[-20, -14], [15, 11]], '#8da19f', 3);
  } else if (kind === 'drum') {
    ellipse(ctx, -16, 0, 28, 29, '#4a6570', edge, 2);
    polygon(ctx, [[-16, -22], [21, -27], [31, 19], [-16, 22]], '#3a515e', edge, 1.6);
    for (let index = 0; index < 5; index += 1) {
      const tx = -13 + 7 * index;
      line(ctx, [[tx, -21], [tx + 11, 21]], '#819a9c', 2);
    }
    ellipse(ctx, 26, -3, 20, 27, '#657e84', edge, 2);
    ellipse(ctx, 26, -3, 7, 9, '#263840', edge, 1);
  } else if (kind === 'gear') {
    line(ctx, [[-29, -40], [11, 6], [7, 30]], '#90a4aa', 9);
    line(ctx, [[23, -39], [11, 6], [-28, -10]], '#677e87', 5);
    ellipse(ctx, 10, 22, 23, 26, '#1d2b34', edge, 2);
    ellipse(ctx, 10, 22, 10, 11, '#7e9598', edge, 1);
  } else if (kind === 'wing') {
    polygon(ctx, [[-51, 15], [-13, -28], [46, -10], [20, 22]], '#647f88', edge, 2);
    line(ctx, [[-44, 9], [47, -10]], edge, 3);
    line(ctx, [[-28, -11], [7, 18], [25, -15]], '#adc1bf', 1.5);
  } else {
    polygon(ctx, [[-2, -5], [7, -39], [22, -49], [26, -43], [13, -9], [4, 6],
      [-9, 37], [-27, 44], [-28, 36], [-16, 12]], '#8da5a8', edge, 2);
    ellipse(ctx, 0, 0, 12, 12, '#3d535c', edge, 2);
  }
  ctx.restore();
}

function deltaBar(ctx, x, y, change, title, good) {
  const color = good ? green : danger;
  label(ctx, title, x, y, 10, muted);
  label(ctx, (change > 0 ? '+' : '') + change, x + 146, y, 12, color, 'right');
  ctx.fillStyle = '#374a56';
  ctx.fillRect(x, y + 6, 146, 4);
  ctx.fillStyle = color;
  ctx.fillRect(x, y + 6, clamp(Math.abs(change) * 2.35, 6, 146), 4);
}

export function renderHangar(ctx, company, hits, frozen = false) {
  const selected = sorties[company.sortie];
  const sector = sectors[selected.sector];
  const current = aircraft[company.aircraft];
  const condition = company.damage[company.aircraft];
  ctx.fillStyle = '#202f39';
  ctx.fillRect(0, 0, 1280, 720);
  draftingGrid(ctx, 89, 429);
  ctx.fillStyle = '#17232c';
  ctx.fillRect(0, 0, 1280, 86);
  ctx.fillRect(0, 425, 1280, 295);
  line(ctx, [[29, 86], [1251, 86]], '#849a9d', 1);
  label(ctx, 'KESTREL BASE', 30, 34, 12, muted);
  label(ctx, 'HANGAR', 28, 64, 29, ivory, 'left', 'sans');
  label(ctx, company.credits.toLocaleString('en') + ' kr', 862, 54, 23, ivory, 'right');
  barometer(ctx, sector.pressure);
  button(ctx, hits, '‹  ' + current.name.toUpperCase() + '  ›', 'aircraft', 1061, 27, 190, 39);
  label(ctx, current.name.toUpperCase(), 39, 160, 55, ivory, 'left', 'sans');
  label(ctx, current.registry + ' / ' + current.description.toUpperCase(), 42, 183, 11, muted);
  technicalAirframe(ctx, current.engines === 2);
  const callout = parts.find((part) => condition[part.key] < 0.8) ?? parts[0];
  const faultAnchor = callout.key === 'drum' ? [623, 303] : [842, 273];
  faultCallout(ctx, 995, 218, [[994, 227], [937, 227], [faultAnchor[0], faultAnchor[1]]],
    callout.name + '  ' + Math.round(condition[callout.key] * 100) + '%',
    callout.effect, condition[callout.key] < 0.8);
  const readout = company.reserve ? 'RESERVE PAY TIER' : selected.archetype.toUpperCase();
  label(ctx, selected.title.toUpperCase(), 42, 367, 18, ivory, 'left', 'sans');
  label(ctx, readout, 42, 388, 10, muted);
  label(ctx, selected.brief, 42, 409, 11, ivory);
  label(ctx, '6 SORTIES · 18 STAGES · 2 AIRCRAFT · 12 REFITS · 12 FEATS', 1251, 410, 12, muted, 'right');
  const start = ((company.sortie + Math.floor(company.sortie / 4) * 2) % 4) * 3;
  for (let index = 0; index < 3; index += 1) {
    const id = start + index;
    const refit = refits[id];
    const x = 29 + index * 411;
    const installed = company.refits[company.aircraft] === id;
    ctx.fillStyle = installed ? '#303e40' : '#263843';
    ctx.fillRect(x, 448, 400, 162);
    line(ctx, [[x, 448], [x + 400, 448]], installed ? green : '#849a9d', 1);
    icon(ctx, refit.icon, x + 73, 530);
    label(ctx, refit.name, x + 133, 487, 22, ivory, 'left', 'sans');
    deltaBar(ctx, x + 134, 518, refit.changes.mass, 'MASS / KG', refit.changes.mass < 0);
    deltaBar(ctx, x + 134, 549, refit.changes.capacity, 'FUEL / L', refit.changes.capacity > 0);
    label(ctx, installed ? 'FITTED' : refit.price + ' kr', x + 371, 589, 14, installed ? green : amber, 'right');
    hits.push({ x, y: 448, w: 400, h: 162, action: 'refit', index: id });
  }
  label(ctx, 'FUEL  ' + Math.round(company.fuel[company.aircraft]) + ' L', 30, 661, 13, ivory);
  button(ctx, hits, 'FUEL +30 L  /  120 kr', 'fuel', 177, 635, 205, 42);
  button(ctx, hits, 'SERVICE  /  260 kr', 'repair', 395, 635, 190, 42);
  button(ctx, hits, 'SELECT SORTIE  ›', 'sortie', 602, 635, 193, 42);
  button(ctx, hits, 'DISPATCH  ↵', 'launch', 1018, 635, 233, 42, 0, true);
  if (!frozen && company.message) {
    label(ctx, company.message, 31, 701, 11, amber);
  }
  label(ctx, sector.name.toUpperCase() + '  /  ' + sector.dispatchFrequency + ' MHz', 1251, 701, 11, muted,
    'right');
}

function drawTrace(ctx, samples, key, color, mapX, mapY) {
  if (samples.length < 2) {
    return;
  }
  const points = samples.map((sample) => [mapX(sample.time), mapY(sample[key])]);
  line(ctx, points, '#17252b', 6);
  line(ctx, points, color, 3.3);
}

function debriefGraph(ctx, recorder) {
  const x = 35;
  const y = 173;
  const w = 841;
  const h = 452;
  ctx.fillStyle = '#23343d';
  ctx.fillRect(x, y, w, h);
  const y0 = y + 354;
  const right = x + w - 30;
  const left = x + 51;
  const samples = recorder.samples;
  const start = samples[0]?.time ?? 0;
  const duration = Math.max(1, (samples.at(-1)?.time ?? 1) - start);
  const highest = Math.max(100, ...samples.map((sample) => sample.altitude));
  const mapX = (time) => left + (right - left) * (time - start) / duration;
  const mapY = (altitude) => y0 - altitude / highest * 250;
  const tensionY = (tension) => y0 - tension * 250;
  const ridge = [[left, y0]];
  for (let index = 0; index <= 36; index += 1) {
    const fraction = index / 36;
    const peak = (Math.sin(index * 2.09) * 0.27 + Math.sin(index * 0.57) * 0.35 + 0.54) * 140;
    ridge.push([left + fraction * (right - left), y0 - peak]);
  }
  ridge.push([right, y0]);
  polygon(ctx, ridge, '#435760');
  polygon(ctx, [[left, y0], [left + 119, y0 - 43], [left + 266, y0 - 12],
    [left + 480, y0 - 71], [right, y0 - 14], [right, y0]], '#344952');
  for (let index = 0; index <= 5; index += 1) {
    const py = y0 - index * 50;
    line(ctx, [[left, py], [right, py]], '#c5d5cd37', 1);
    label(ctx, Math.round(highest * index / 5), left - 8, py + 4, 10, muted, 'right');
  }
  for (let index = 0; index <= 6; index += 1) {
    const time = start + duration * index / 6;
    const px = mapX(time);
    line(ctx, [[px, y0 - 250], [px, y0 + 7]], '#c5d5cd2c');
    label(ctx, Math.round(time) + 's', px, y0 + 23, 10, muted, 'center');
  }
  drawTrace(ctx, samples, 'altitude', amber, mapX, mapY);
  drawTrace(ctx, samples, 'tension', danger, mapX, tensionY);
  const events = recorder.events.filter((event) => event.time >= start && event.time <= start + duration);
  for (const [index, event] of events.entries()) {
    const px = mapX(event.time);
    const py = y + 81 + index % 3 * 19;
    line(ctx, [[px, py], [px, y0]], '#c7d0c67d', 1);
    ellipse(ctx, px, py, 3, 3, ivory);
    const rightSide = px > right - 115;
    label(ctx, event.name, px + (rightSide ? -7 : 7), py + 4, 10, ivory, rightSide ? 'right' : 'left');
  }
  label(ctx, 'FLIGHT RECORDER', left, y + 36, 18, ivory, 'left', 'sans');
  label(ctx, '— ALTITUDE / M', right - 157, y + 35, 11, amber, 'right');
  label(ctx, '— WINCH TENSION / %', right, y + 35, 11, danger, 'right');
}

function gradeStamp(ctx, grade, score) {
  ctx.save();
  ctx.translate(1064, 259);
  ctx.rotate(-0.105);
  ctx.strokeStyle = stamp;
  ctx.lineWidth = 5;
  ctx.strokeRect(-148, -78, 296, 156);
  ctx.lineWidth = 1.3;
  ctx.strokeRect(-141, -71, 282, 142);
  label(ctx, 'LANDING GRADE', 0, -39, 22, stamp, 'center');
  label(ctx, grade, 0, 50, 98, stamp, 'center', 'sans');
  label(ctx, score + '/100', 129, 59, 12, stamp, 'right');
  ctx.restore();
}

function seal(ctx, feat) {
  const x = 958;
  const y = 399;
  const tips = [];
  for (let index = 0; index < 48; index += 1) {
    const angle = index * Math.PI / 24;
    const radius = index % 2 ? 36 : 41;
    tips.push([x + Math.cos(angle) * radius, y + Math.sin(angle) * radius]);
  }
  polygon(ctx, tips, '#b89659', '#705737', 1.1);
  ellipse(ctx, x, y, 29, 29, '#d5b87d', '#84673f', 1.4);
  polygon(ctx, [[x - 19, y - 3], [x + 19, y - 3], [x + 7, y + 4], [x, y + 16],
    [x - 7, y + 4]], '#665232');
  label(ctx, feat ? 'FEAT AWARDED' : 'FLIGHT FILED', 1011, 389, 11, '#6b593d');
  label(ctx, feat ?? 'Kestrel Base', 1010, 420, 23, ink, 'left', 'sans');
}

export function renderDebrief(ctx, result, hits) {
  ctx.fillStyle = paper;
  ctx.fillRect(0, 0, 1280, 720);
  for (let y = 0; y < 720; y += 5) {
    line(ctx, [[0, y], [1280, y]], '#827c5b14', 0.7);
  }
  label(ctx, 'KESTREL BASE  /  BASALT REACH', 37, 40, 13, '#53636a');
  label(ctx, 'Sortie debrief', 33, 105, 62, ink, 'left', 'sans');
  label(ctx, result.name.toUpperCase(), 37, 142, 15, '#52636b');
  label(ctx, 'FLIGHT OPERATIONS  /  1974', 1244, 40, 12, '#52636b', 'right');
  debriefGraph(ctx, result.recorder);
  gradeStamp(ctx, result.grade, result.score);
  seal(ctx, result.feats[0]?.name);
  const rows = [
    ['Freight base', result.base],
    ['Load premium', result.cargo],
    ['Landing + dispatch', result.landingPay + (result.adjustments ?? 0)],
    ['TOTAL', result.total],
  ];
  for (const [index, [title, value]] of rows.entries()) {
    const y = 475 + index * 38;
    line(ctx, [[916, y - 22], [1243, y - 22]], '#9a9d8c', 1);
    label(ctx, title, 916, y, index === 3 ? 15 : 13, ink);
    label(ctx, value.toLocaleString('en') + ' kr', 1243, y, index === 3 ? 21 : 15, ink, 'right');
  }
  button(ctx, hits, 'RETURN TO HANGAR  ↵', 'hangar', 1014, 643, 230, 43);
}

export function renderTitle(ctx, hits, input) {
  ctx.fillStyle = gradient(ctx, 0, 80, 660, 80, [[0, '#15252ce8'], [1, '#17242d00']]);
  ctx.fillRect(0, 0, 770, 720);
  label(ctx, 'BASALT REACH  /  NORTH ATLANTIC  /  1974', 47, 114, 14, '#b4c7c8');
  label(ctx, 'SLINGLINE', 40, 201, 83, ivory, 'left', 'sans');
  line(ctx, [[47, 223], [399, 223]], '#b4c7c896', 1);
  label(ctx, 'Keep the freight flying.', 48, 260, 23, ivory, 'left', 'sans');
  button(ctx, hits, 'ENTER HANGAR  ↵', 'hangar', 47, 295, 217, 45, 0, true);
  button(ctx, hits, input.scheme === 'mouse' ? 'YOKE  /  MOUSE' : 'YOKE  /  ARROWS', 'scheme', 47, 374, 168, 36);
  button(ctx, hits, input.invert ? 'PITCH  /  INVERTED' : 'PITCH  /  NORMAL', 'invert', 224, 374, 175, 36);
  button(ctx, hits, input.muted ? 'SOUND  /  MUTED' : 'SOUND  /  ON', 'mute', 408, 374, 157, 36);
  label(ctx, 'W/S POWER   ·   A/D RUDDER   ·   SCROLL OR R/F WINCH   ·   SPACE HOOK', 49, 449, 11, ivory);
  label(ctx, 'V VIEW   ·   SHIFT BRAKE   ·   G GO AROUND   ·   J TWICE TO JETTISON', 49, 473, 11, ivory);
}
