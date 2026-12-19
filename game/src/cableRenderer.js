import { aircraftScreen } from './aircraftRenderer.js';
import { clamp } from './damageModel.js';
import { hookPosition } from './winchPendulum.js';
import { aluminum, cargo, danger, ellipse, line, polygon } from './palettes.js';

function geometry(mission, scene) {
  const plane = aircraftScreen(mission, scene);
  if (scene === 'cover') {
    return { start: [403, 286], end: [850, 472], shadow: [899, 533] };
  }
  const hook = hookPosition(mission.plane, mission.winch);
  const scale = 1.8;
  const start = [plane.x + 12, plane.y + 23];
  const end = [start[0] + (hook.x - mission.plane.x) * scale - mission.winch.length * 0.23,
    start[1] + 8 + (mission.plane.altitude - hook.altitude) * scale];
  return { start, end, shadow: [end[0] + 23, end[1] + Math.max(12, hook.altitude * 1.2)] };
}

function cablePoints(start, end, tension, length) {
  const nodes = [];
  for (let index = 0; index <= 16; index += 1) {
    const t = index / 16;
    const bow = Math.sin(Math.PI * t) * (1 - clamp(tension, 0, 1)) * length * 0.23;
    nodes.push([
      start[0] + (end[0] - start[0]) * t - bow,
      start[1] + (end[1] - start[1]) * t + bow * 0.55,
    ]);
  }
  return nodes;
}

function drawCrate(ctx, x, y, scale, tilt) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt);
  ctx.scale(scale, scale);
  line(ctx, [[-17, 10], [0, -4], [20, 9]], aluminum, 1.6);
  polygon(ctx, [[-25, 16], [-4, 5], [27, 12], [8, 23]], '#ffe17b', '#514a31', 1.4);
  polygon(ctx, [[-25, 16], [8, 23], [8, 48], [-25, 39]], cargo, '#514a31', 1.4);
  polygon(ctx, [[8, 23], [27, 12], [27, 37], [8, 48]], '#aa842f', '#514a31', 1.4);
  for (const offset of [-15, -2]) {
    polygon(ctx, [[offset - 2, 18], [offset + 2, 19], [offset + 2, 44],
      [offset - 2, 43]], '#66552d');
  }
  line(ctx, [[-22, 33], [7, 41], [23, 32]], '#e9ba4e', 1);
  ctx.restore();
}

function drawBucket(ctx, x, y, filled) {
  line(ctx, [[x - 11, y + 12], [x, y], [x + 11, y + 12]], aluminum, 1.5);
  polygon(ctx, [[x - 15, y + 12], [x + 15, y + 12], [x + 9, y + 35],
    [x - 8, y + 35]], cargo, '#4d472f', 2);
  ellipse(ctx, x, y + 13, 15, 4, filled ? '#879fa6' : '#5e512b', cargo, 1.5);
}

function cableCore(ctx, nodes, tension) {
  line(ctx, nodes, '#21252c', 3.5);
  line(ctx, nodes, aluminum, 1.5);
  if (tension <= 0.68) {
    return;
  }
  ctx.save();
  ctx.globalAlpha = clamp((tension - 0.67) * 3.1, 0, 1);
  line(ctx, nodes, danger, 1.5);
  ctx.restore();
}

export function renderCable(ctx, mission, scene) {
  if (mission.winch.length < 1 && scene !== 'cover') {
    return;
  }
  const { start, end, shadow } = geometry(mission, scene);
  const { tension, length } = mission.winch;
  const nodes = cablePoints(start, end, tension, length);
  ctx.save();
  ctx.setLineDash([4, 6]);
  line(ctx, [[end[0], end[1] + 18], shadow], '#d2dfd396', 1.2);
  ctx.restore();
  ellipse(ctx, shadow[0], shadow[1], 22, 6, '#18252b91');
  cableCore(ctx, nodes, tension);
  for (let index = 2; index < 16; index += 3) {
    const [x, y] = nodes[index];
    ellipse(ctx, x, y, 2.2, 1.5, '#f4f5e1');
    if (tension > 0.75) {
      line(ctx, [[x - 4, y - 7], [x + 2, y - 2], [x + 7, y - 4]], danger, 1.4);
    }
  }
  if (mission.winch.mass > 0 || scene === 'cover') {
    if (mission.kind === 'scoop') {
      drawBucket(ctx, ...end, mission.filled);
    } else {
      drawCrate(ctx, ...end, scene === 'cover' ? 1.12 : 0.69, mission.winch.sx * 0.4);
    }
  } else {
    line(ctx, [[end[0], end[1]], [end[0] + 2, end[1] + 8], [end[0] + 8, end[1] + 6]], aluminum, 3);
  }
}
