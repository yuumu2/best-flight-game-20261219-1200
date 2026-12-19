import { projectTarget } from './cameraRig.js';
import { clamp } from './damageModel.js';
import { targetOf, stageOf } from './missionDirector.js';
import { cargo, danger, ellipse, gradient, light, line, polygon } from './palettes.js';

// Stable noise gives the poster geometry a fixed shape at every camera speed.
function noise(index) {
  const scalar = Math.sin(index * 173.31 + 19.6) * 9437.53;
  return scalar - Math.floor(scalar);
}

export function renderSky(ctx, mission, scene) {
  const dusk = scene === 'cockpit' || scene === 'panel';
  const colors = dusk
    ? [[0, '#253645'], [0.58, '#789293'], [1, '#cca58b']]
    : [[0, '#566e80'], [0.55, '#9cb0bd'], [1, '#ced4c8']];
  ctx.fillStyle = gradient(ctx, 0, -40, 0, 360, colors);
  ctx.fillRect(-700, -700, 2680, 2100);
  const sunX = dusk ? 872 : 968;
  const sunY = dusk ? 154 : 109;
  ellipse(ctx, sunX, sunY, dusk ? 21 : 36, dusk ? 21 : 36, dusk ? '#d7a391' : '#dedaca');
  ctx.globalAlpha = 0.44;
  for (let index = 0; index < 7; index += 1) {
    const y = sunY - 23 + index * 8;
    const x = sunX + (index % 2) * 12;
    line(ctx, [[x - 128, y], [x + 151, y]], colors[1][1], 2);
  }
  ctx.globalAlpha = 1;
}

function renderClouds(ctx, mission, scene) {
  const shift = (mission.plane.z * 0.25) % 380;
  const gray = scene === 'cockpit' || scene === 'panel' ? '#526874' : '#7f95a2';
  for (let index = -3; index < 8; index += 1) {
    const x = index * 311 - shift;
    const y = 57 + noise(index * 3) * 105;
    polygon(ctx, [[x, y + 32], [x + 125, y], [x + 270, y + 8], [x + 388, y + 29],
      [x + 476, y + 43], [x + 111, y + 51]], gray);
    polygon(ctx, [[x + 31, y + 32], [x + 212, y + 21], [x + 376, y + 35],
      [x + 437, y + 42], [x + 112, y + 44]], '#9cacb2');
  }
  const wall = clamp(1280 - mission.weather.wall * 0.39, 160, 1300);
  ctx.globalAlpha = 0.2 + mission.weather.gust * 0.16;
  polygon(ctx, [[wall - 290, 140], [wall + 60, 90], [1830, 105], [1830, 406],
    [wall + 270, 388]], '#526673');
  for (let index = 0; index < 12; index += 1) {
    const x = wall + index * 65;
    polygon(ctx, [[x, 147], [x + 37, 137], [x + 225, 385], [x + 201, 385]], '#718794');
  }
  ctx.globalAlpha = 1;
}

function renderFarRidges(ctx, mission, scene) {
  const offset = scene === 'cover' ? 27 : 0;
  for (let row = 0; row < 3; row += 1) {
    const base = 282 + row * 21 + offset;
    const shift = (mission.plane.z * 0.08 * (row + 1)) % 180;
    const points = [[-700, base + 30]];
    for (let index = -5; index < 13; index += 1) {
      const x = index * 154 - shift;
      points.push([x, base - noise(index * 2 + row * 17) * (72 - row * 5)]);
      points.push([x + 60, base - noise(index + row * 11) * 49]);
    }
    points.push([2100, base + 30]);
    const colors = ['#859ba4', '#6c8490', '#536e7b'];
    polygon(ctx, points, colors[row]);
  }
}

function renderSea(ctx, mission, scene) {
  const horizon = scene === 'cover' ? 320 : 285;
  ctx.fillStyle = gradient(ctx, 0, horizon, 0, 730, [
    [0, '#627c87'],
    [0.15, '#365565'],
    [0.42, '#254654'],
    [1, mission.sector.water],
  ]);
  ctx.fillRect(-800, horizon, 2880, 1400);
  for (let index = 0; index < 190; index += 1) {
    const phase = (noise(index * 3) + mission.plane.z * 0.00016) % 1;
    const y = horizon + 580 * phase ** 2;
    const x = -350 + noise(index * 7) * 1980;
    const width = 8 + phase * 106 * noise(index * 11);
    const color = index % 8 === 0 ? '#a8bab8' : index % 3 === 0 ? '#4b6b75' : '#335664';
    polygon(ctx, [[x, y], [x + width * 0.67, y - 4 * phase], [x + width, y - phase],
      [x + width * 0.39, y + 3 * phase]], color);
  }
}

function rock(ctx, x, y, scale, index, palette) {
  const peak = y - (45 + noise(index + 79) * 70) * scale;
  const left = x - 153 * scale;
  const right = x + 164 * scale;
  const shoulder = [x - 27 * scale, peak + 8 * scale];
  const top = [x + 29 * scale, peak];
  const crest = [x + 77 * scale, peak + 26 * scale];
  const edge = [x + 105 * scale, y - 9 * scale];
  polygon(ctx, [[left, y + 22 * scale], shoulder, top, crest, [right, y + 16 * scale]], palette[0]);
  polygon(ctx, [[left, y + 22 * scale], shoulder, top, [x + light[0] * 16 * scale, y + 4 * scale]],
    palette[1]);
  polygon(ctx, [shoulder, top, crest, edge, [x + 32 * scale, peak + 25 * scale]], palette[2]);
  line(ctx, [[left, y + 24 * scale], [x - 45 * scale, y + 18 * scale], [right, y + 18 * scale]],
    '#a2b4b3', 2 * scale);
}

function renderTerrain(ctx, mission, scene) {
  const motion = (mission.plane.z * 0.11) % 114;
  for (let index = 0; index < 11; index += 1) {
    const right = index % 2 === 0;
    const side = right ? 1 : -1;
    const scale = 0.18 + index * 0.077;
    const x = 640 + side * (183 + index * 41 + noise(index) * 210) - motion;
    const y = 304 + index * 9 + (scene === 'cover' ? 28 : 0);
    rock(ctx, x, y, scale, index, mission.sector.rocks);
  }
  renderLandmark(ctx, mission, scene, motion);
}

function renderLighthouse(ctx, x, y) {
  polygon(ctx, [[x - 10, y], [x - 5, y - 38], [x + 5, y - 38], [x + 10, y]],
    '#aeb9b7', '#3e5562', 1);
  polygon(ctx, [[x - 7, y - 18], [x + 8, y - 18], [x + 9, y - 11],
    [x - 8, y - 11]], '#627b85');
  ctx.fillStyle = '#253640';
  ctx.fillRect(x - 6, y - 46, 12, 8);
  polygon(ctx, [[x - 8, y - 45], [x, y - 53], [x + 8, y - 45]], '#3d525c');
  ellipse(ctx, x, y - 42, 3.3, 2.5, '#e3ddba');
}

function renderWreck(ctx, x, y) {
  polygon(ctx, [[x - 67, y - 8], [x - 44, y - 2], [x + 49, y - 17], [x + 61, y - 15],
    [x + 32, y + 5], [x - 42, y + 7]], '#283e49');
  line(ctx, [[x - 18, y + 1], [x - 31, y - 35], [x + 27, y - 13]], '#819497', 2);
  line(ctx, [[x - 59, y + 9], [x + 32, y + 8], [x + 73, y + 2]], '#a3b8b7', 1.2);
}

function renderIce(ctx, mission, motion) {
  for (let index = 0; index < 21; index += 1) {
    const depth = 0.2 + noise(index + 140) * 0.8;
    const x = -55 + (noise(index + 163) * 1450 + motion * depth) % 1400;
    const y = 293 + depth * depth * 158;
    const w = 20 + noise(index + 125) * 115 * depth;
    polygon(ctx, [[x, y], [x + w * 0.65, y - 13 * depth], [x + w, y - 8 * depth],
      [x + w * 0.9, y + 5 * depth], [x + w * 0.3, y + 8 * depth]], '#829ba7');
    polygon(ctx, [[x, y], [x + w * 0.65, y - 13 * depth], [x + w, y - 8 * depth],
      [x + w * 0.53, y]], '#a6b9bf');
  }
}

function renderLandmark(ctx, mission, scene, motion) {
  const x = (scene === 'cover' ? 1065 : 944) - motion;
  const y = scene === 'cover' ? 350 : 330;
  if (mission.sector.id === 'shelf') {
    rock(ctx, x, y + 11, 0.45, 98, mission.sector.rocks);
    if (mission.sortie.title === 'Helga’s Wake') {
      renderWreck(ctx, x + 127, y + 26);
      return;
    }
    renderLighthouse(ctx, x + 14, y - 20);
  }
  if (mission.sector.id === 'rigline') {
    renderIce(ctx, mission, motion);
  }
}

function renderTrawlerFloods(ctx, mission, scene) {
  if (mission.stage !== 1 || (targetOf(mission).platform !== 'trawler' && scene !== 'cover')) {
    return;
  }
  const site = targetScreen(mission, scene);
  ctx.save();
  ctx.translate(site.x, site.y);
  ctx.scale(site.scale, site.scale);
  ctx.globalCompositeOperation = 'lighter';
  for (const x of [-151, -110]) {
    const flood = gradient(ctx, x, -31, x + 62, 13, [
      [0, '#d2ddc24e'],
      [1, '#d2ddc200'],
    ]);
    polygon(ctx, [[x, -35], [x + 4, -30], [x + 99, 17], [x + 35, 18]], flood);
    ellipse(ctx, x, -32, 2.4, 1.9, '#e5e5c1');
  }
  ctx.restore();
}

function renderFoam(ctx, time) {
  for (let index = 0; index < 45; index += 1) {
    const speed = (noise(index + 83) + time * 0.038) % 1;
    const x = -285 - 190 * speed + noise(index + 1) * 590;
    const y = 26 + noise(index * 9) * 71 + speed * 28;
    const width = 8 + noise(index + 3) * 75;
    polygon(ctx, [[x, y], [x + width * 0.52, y - 6], [x + width, y - 3],
      [x + width * 0.28, y + 4]], index % 3 === 0 ? '#dae2d7' : '#8da9ae');
  }
}

function renderTrawler(ctx, time) {
  renderFoam(ctx, time);
  polygon(ctx, [[-284, 10], [-193, 35], [116, 35], [225, 10], [204, 57],
    [127, 80], [-211, 78], [-270, 59]], '#192831');
  polygon(ctx, [[-284, 10], [-193, -30], [116, -37], [225, 10], [116, 35], [-193, 35]], '#4c6268');
  polygon(ctx, [[-266, 27], [-184, 47], [107, 46], [214, 23], [207, 34], [113, 59],
    [-201, 57], [-259, 42]], '#8b9e9d');
  polygon(ctx, [[-161, -7], [-117, -51], [-38, -57], [14, -26], [9, 13], [-137, 19]], '#acb1a4');
  polygon(ctx, [[-169, -28], [-119, -66], [-42, -72], [17, -40], [-127, -22]], '#d2d5c5');
  polygon(ctx, [[-125, -19], [6, -36], [5, -16], [-124, -1]], '#243e49');
  for (let index = 0; index < 4; index += 1) {
    const x = -107 + index * 27;
    line(ctx, [[x, -23 - index * 3], [x, 0 - index * 3]], '#b7c4bc', 3);
  }
  line(ctx, [[-80, -65], [-82, -141], [-66, -141]], '#bbc9c7', 5);
  line(ctx, [[-117, -111], [-53, -113]], '#293c45', 4);
  line(ctx, [[-82, -140], [129, -26]], '#8c9d9f', 1.4);
  line(ctx, [[-251, 9], [-200, -14], [-152, -15]], '#bdc8bc', 2);
  line(ctx, [[37, 22], [119, 22], [198, 7], [151, -15]], '#bdc8bc', 2);
  for (const x of [42, 77, 115, 151, 182]) {
    line(ctx, [[x, 24 - Math.max(0, x - 115) * 0.22], [x, 36]], '#aab9b6', 2);
  }
}

function renderRig(ctx, time, burning) {
  const legs = [[-131, -7], [-83, 70], [78, 71], [137, -4]];
  line(ctx, legs, '#31444c', 13);
  line(ctx, [[-95, -4], [76, 70], [97, -6], [-82, 69]], '#77888a', 4);
  polygon(ctx, [[-157, -8], [-77, -39], [158, -29], [182, -4], [90, 18], [-157, 14]], '#859598');
  polygon(ctx, [[-157, 14], [90, 18], [182, -4], [174, 10], [91, 31], [-157, 26]], '#394d55');
  line(ctx, [[-104, -29], [-56, -140], [-13, -31]], '#b1bdba', 5);
  if (burning) {
    for (let index = 0; index < 8; index += 1) {
      const y = -70 - index * 16;
      const x = -62 + index * 12 + Math.sin(time * 2 + index) * 13;
      polygon(ctx, [[x - 17, y + 12], [x - 28, y], [x - 9, y - 19],
        [x + 23, y - 15], [x + 37, y + 6]], index % 2 ? '#657076' : '#3c4a52');
    }
  }
}

export function drawRing(ctx, x, y, ready, time) {
  const tone = ready ? '#a8edb0' : cargo;
  const pulse = ready ? 1 + Math.sin(time * 12) * 0.09 : 1;
  ellipse(ctx, x, y, 52 * pulse, 17 * pulse, '#544e38', '#272f30', 8);
  ellipse(ctx, x, y - 3, 50 * pulse, 16 * pulse, null, tone, 3);
  ellipse(ctx, x, y - 3, 42 * pulse, 12 * pulse, null, '#967a45', 1);
  line(ctx, [[x - 12, y - 3], [x + 12, y - 3]], tone, 1.5);
}

export function targetScreen(mission, scene) {
  if (scene === 'cover') {
    return { x: 916, y: 526, scale: 1.05, distance: 18 };
  }
  return projectTarget(mission, targetOf(mission));
}

export function renderWorkSite(ctx, mission, scene, ready) {
  if (mission.stage !== 1 && scene !== 'cover') {
    return;
  }
  const target = targetOf(mission);
  const position = targetScreen(mission, scene);
  if (position.distance < -210) {
    return;
  }
  ctx.save();
  ctx.translate(position.x, position.y);
  ctx.scale(position.scale, position.scale);
  const platform = scene === 'cover' ? 'trawler' : target.platform;
  if (platform === 'trawler') {
    ctx.translate(-100, 3);
    renderTrawler(ctx, mission.elapsed);
    drawRing(ctx, 100, -3, ready, mission.elapsed);
  } else {
    if (platform === 'rig') {
      renderRig(ctx, mission.elapsed, mission.kind === 'scoop' && !mission.delivered);
    }
    if (platform === 'ledge') {
      rock(ctx, -19, 30, 1.3, 82, mission.sector.rocks);
    }
    drawRing(ctx, 0, 0, ready, mission.elapsed);
  }
  ctx.restore();
}

function runwayProfile(mission, scene) {
  if (scene === 'cockpit') {
    return { x: 683, far: 285, near: 469, width: 39, flare: 156 };
  }
  const distance = stageOf(mission).distance - mission.plane.z;
  const projection = 820 / Math.max(92, distance + 150);
  const x = 640 - mission.plane.x * projection - mission.plane.yaw * 230;
  const near = 294 + (mission.plane.altitude + 23) * projection;
  return {
    x,
    far: 290 + (mission.plane.altitude + 15) * projection * 0.38,
    near,
    width: 18 * projection,
    flare: 39 * projection,
  };
}

export function renderRunway(ctx, mission, scene) {
  if (mission.stage !== 2) {
    return;
  }
  const { x, far, near, width, flare } = runwayProfile(mission, scene);
  polygon(ctx, [[x - width - 60, far], [x + width + 80, far], [x + flare + 182, near + 95],
    [x - flare - 242, near + 84]], '#596468');
  polygon(ctx, [[x - width, far], [x + width, far], [x + flare, near], [x - flare, near]],
    '#303e47', '#8a999a', 2);
  for (let index = 1; index <= 10; index += 1) {
    const fraction = (index / 10) ** 2;
    const y = far + (near - far) * fraction;
    const spread = width + (flare - width) * fraction;
    if (index < 9) {
      line(ctx, [[x, y], [x, y + 2 + fraction * 9]], '#c9cfbf', 1 + fraction * 3);
    }
    for (const side of [-1, 1]) {
      ellipse(ctx, x + spread * side, y, 2 + fraction * 2, 2 + fraction, '#def3ed');
    }
  }
  if (near - far > 45) {
    ctx.save();
    ctx.translate(x, near - (near - far) * 0.15);
    ctx.scale(1, 0.32);
    ctx.fillStyle = '#d4d6c5';
    ctx.textAlign = 'center';
    ctx.font = '900 55px system-ui';
    ctx.fillText('27', 0, 0);
    ctx.restore();
  }
  const windsockX = x + flare + 33;
  line(ctx, [[windsockX, near - 13], [windsockX, near - 62]], '#bec7c1', 2);
  polygon(ctx, [[windsockX, near - 62], [windsockX + 40, near - 54],
    [windsockX + 37, near - 47], [windsockX, near - 50]], '#d1c5b1');
}

export function renderLights(ctx, mission, scene) {
  renderTrawlerFloods(ctx, mission, scene);
  if (mission.stage !== 2) {
    return;
  }
  const { x, far, near, width, flare } = runwayProfile(mission, scene);
  const papiY = far + (near - far) * 0.58;
  const papiX = x - (width + flare) * 0.49 - 46;
  const slope = (mission.plane.altitude - 3) / Math.max(70, stageOf(mission).distance - mission.plane.z);
  const redCount = scene === 'cockpit' ? 2 : Math.round(clamp(4 - slope * 36, 0, 4));
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let index = 0; index < 4; index += 1) {
    const lampX = papiX + index * 17;
    const red = index < redCount;
    const beam = gradient(ctx, lampX, papiY, lampX - 15, papiY + 62, [
      [0, red ? '#ea314aa0' : '#daeff4a0'],
      [1, '#ffffff00'],
    ]);
    polygon(ctx, [[lampX - 4, papiY], [lampX + 5, papiY], [lampX + 8, papiY + 62],
      [lampX - 43, papiY + 62]], beam);
    ellipse(ctx, lampX, papiY, 5, 3, red ? danger : '#edf5e7');
  }
  ctx.restore();
}

export function renderWorld(ctx, mission, scene, ready) {
  renderSky(ctx, mission, scene);
  renderClouds(ctx, mission, scene);
  renderFarRidges(ctx, mission, scene);
  renderSea(ctx, mission, scene);
  renderTerrain(ctx, mission, scene);
  renderRunway(ctx, mission, scene);
  renderWorkSite(ctx, mission, scene, ready);
}
