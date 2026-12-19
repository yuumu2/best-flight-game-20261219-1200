export const ink = '#14181e';
export const ivory = '#e5e7db';
export const steel = '#4a5564';
export const amber = '#ffb347';
export const danger = '#ef5260';
export const cargo = '#f2cf50';
export const green = '#91c9a8';
export const aluminum = '#d4e4ea';
export const light = [-0.7, -0.5, 0.5];

export function bracket(ctx, x, y, width, height, color) {
  const corner = Math.min(9, width / 3, height / 3);
  line(ctx, [[x, y + corner], [x, y], [x + corner, y]], color);
  line(ctx, [[x + width - corner, y], [x + width, y], [x + width, y + corner]], color);
  line(ctx, [[x, y + height - corner], [x, y + height], [x + corner, y + height]], color);
  line(ctx, [[x + width - corner, y + height], [x + width, y + height],
    [x + width, y + height - corner]], color);
}

export function polygon(ctx, points, fill, stroke, width = 1) {
  ctx.beginPath();
  ctx.moveTo(...points[0]);
  for (const point of points.slice(1)) {
    ctx.lineTo(...point);
  }
  ctx.closePath();
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (stroke) {
    ctx.lineWidth = width;
    ctx.strokeStyle = stroke;
    ctx.stroke();
  }
}

export function line(ctx, points, color, width = 1) {
  ctx.beginPath();
  ctx.moveTo(...points[0]);
  for (const point of points.slice(1)) {
    ctx.lineTo(...point);
  }
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.stroke();
}

export function ellipse(ctx, x, y, rx, ry, color, stroke, width = 1) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  if (color) {
    ctx.fillStyle = color;
    ctx.fill();
  }
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = width;
    ctx.stroke();
  }
}

export function label(ctx, value, x, y, size = 14, color = ivory, align = 'left', face = 'mono') {
  const family = face === 'mono' ? 'monospace' : 'system-ui, sans-serif';
  ctx.font = `700 ${size}px ${family}`;
  ctx.textAlign = align;
  ctx.fillStyle = color;
  ctx.fillText(value, x, y);
}

export function gradient(ctx, x1, y1, x2, y2, colors) {
  const wash = ctx.createLinearGradient(x1, y1, x2, y2);
  for (const [offset, color] of colors) {
    wash.addColorStop(offset, color);
  }
  return wash;
}
