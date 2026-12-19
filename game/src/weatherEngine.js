import { clamp } from './damageModel.js';

export function gustAt(seconds) {
  const phase = ((seconds % 18) + 18) % 18;
  if (phase < 10) {
    return 0.12 + 0.06 * Math.sin(phase * Math.PI / 10);
  }
  return 0.2 + 0.8 * Math.sin((phase - 10) * Math.PI / 8);
}

export function weatherAt(sector, elapsed, adjustment = 0, progress = 0) {
  const pressure = clamp(sector.pressure - elapsed * sector.falling + adjustment, 966, 1018);
  const severity = (1018 - pressure) / 52;
  const wall = 2150 - severity * 1220 - elapsed * (9 + severity * 9);
  const storm = clamp((progress * 0.15 - wall + 280) / 520, 0, 1);
  const gust = gustAt(elapsed);
  const incoming = Math.floor(elapsed / 18) * 18 + 10;
  const crest = ((elapsed % 18) + 18) % 18 >= 10;
  return {
    pressure,
    severity,
    wall,
    storm,
    gust,
    crest,
    secondsToCrest: crest ? 0 : incoming - elapsed,
    windBearing: (sector.bearing + 78 + Math.sin(elapsed / 14) * 12 + 360) % 360,
    crosswind: sector.wind * (0.42 + gust + storm * 0.6),
    updraft: Math.sin(elapsed * 1.9) * gust * (0.6 + storm),
    pay: 1 + severity * 0.8,
    outlook: Array.from({ length: 24 }, (_, index) => gustAt(elapsed + index * 0.5)),
  };
}
