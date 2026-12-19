import { clamp } from './damageModel.js';

export function landingState() {
  return {
    contact: null,
    stopped: false,
    goArounds: 0,
    braking: 0,
    rollout: 0,
    missed: false,
  };
}

export function captureContact(landing, plane, stage, winch, aircraft) {
  landing.contact = {
    sink: Math.max(0, -plane.vertical),
    offset: Math.abs(plane.x),
    crab: Math.abs(plane.yaw) * 180 / Math.PI,
    bank: Math.abs(plane.bank),
    position: plane.z - stage.distance,
    speed: plane.speed,
    wire: winch.length,
    gear: plane.damage.hull,
  };
  plane.grounded = true;
  plane.vertical = 0;
  landing.missed = landing.contact.position < -55 || landing.contact.position > 480
    || landing.contact.offset > aircraft.groundSpan;
}

export function gradeLanding(landing, aircraft) {
  const contact = landing.contact;
  if (!contact || landing.missed) {
    return { grade: 'F', score: 0, offset: contact?.offset ?? 99 };
  }
  const tolerance = aircraft.gear * (0.5 + contact.gear * 0.5);
  if (contact.sink > tolerance || contact.bank > 0.48) {
    return { grade: 'F', score: 15, offset: contact.offset };
  }
  const penalty = contact.sink * 4.3 + contact.offset * 0.85 + contact.crab * 0.95
    + contact.bank * 25 + contact.wire * 0.22 + Math.max(0, contact.speed - 46) * 0.55;
  const rolloutPenalty = Math.max(0, landing.rollout - 170) * 0.034;
  const brakeCredit = clamp(landing.braking * 0.9, 0, 6);
  const score = Math.round(clamp(100 - penalty - rolloutPenalty + brakeCredit - landing.goArounds * 2, 0, 100));
  let grade = 'F';
  for (const [threshold, letter] of [[92, 'S'], [81, 'A'], [69, 'B'], [54, 'C'], [38, 'D']]) {
    if (score >= threshold) {
      grade = letter;
      break;
    }
  }
  return { grade, score, offset: contact.offset };
}
