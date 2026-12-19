import { advanceFlight, makePlane } from './flightPhysics.js';
import { clamp, damageFromTouchdown, damagePart, freshDamage } from './damageModel.js';
import { captureContact, gradeLanding, landingState } from './landingGrader.js';
import { makeRecorder, pinEvent, sampleFlight } from './telemetryRecorder.js';
import { hookPosition, makeWinch, steadyHookHeight } from './winchPendulum.js';
import { weatherAt } from './weatherEngine.js';
import { radio, feats } from './campaignData.js';

export function newCompany() {
  return {
    credits: 1100,
    fuel: [100, 155],
    damage: [freshDamage(), freshDamage()],
    refits: [null, null],
    aircraft: 0,
    sortie: 0,
    completed: 0,
    earned: [],
    reserve: false,
  };
}

export function emergencyRefit(company) {
  const slot = company.aircraft;
  const condition = company.damage[slot];
  const unsafe = Object.values(condition).some((value) => value < 0.4);
  if (unsafe || company.fuel[slot] < 28) {
    for (const key of Object.keys(condition)) {
      condition[key] = Math.max(0.4, condition[key]);
    }
    company.fuel[slot] = Math.max(38, company.fuel[slot]);
    company.reserve = true;
    return true;
  }
  return false;
}

export function createMission(sortie, sector, aircraft, company) {
  const plane = makePlane(aircraft, company.fuel[company.aircraft], company.damage[company.aircraft]);
  const kind = sortie.stages[1].kind;
  const mass = kind === 'drop' ? sortie.cargo : kind === 'scoop' ? 30 : 0;
  return {
    sortie,
    sector,
    aircraft,
    plane,
    winch: makeWinch(mass, mass ? 7 : 0),
    stage: 0,
    kind,
    elapsed: 0,
    stageTime: 0,
    hold: 0,
    adjustment: 0,
    weather: weatherAt(sector, 0),
    recorder: makeRecorder(),
    landing: landingState(),
    captured: kind === 'drop',
    filled: false,
    delivered: false,
    jettisoned: false,
    decision: null,
    bonusCredits: 0,
    finished: false,
    radio: radio.launch,
    cue: 'launch',
    pulse: 0,
    reserve: company.reserve,
    hints: {},
    passes: 0,
    announcedStow: false,
    useAlternate: false,
  };
}

export function stageOf(mission) {
  const stage = mission.sortie.stages[mission.stage];
  if (mission.useAlternate && stage.alternate) {
    return { ...stage, ...stage.alternate };
  }
  return stage;
}

export function targetOf(mission) {
  const stage = stageOf(mission);
  const dip = mission.stage === 1 && stage.kind === 'scoop' && !mission.filled;
  const motion = dip ? 0 : stage.motion ?? 0;
  return {
    x: motion * 5 * Math.sin(mission.stageTime * 0.35),
    z: (dip ? stage.scoopDistance : stage.distance) + motion * mission.stageTime,
    altitude: dip ? 1 : stage.height,
    name: dip ? mission.sortie.stages[0].name : stage.name,
    platform: dip ? 'lake' : stage.platform,
  };
}

export function announce(mission, cue) {
  mission.radio = radio[cue];
  mission.cue = cue;
  pinEvent(mission.recorder, mission.elapsed, cue.toUpperCase());
}

export function captureGeometry(mission) {
  const target = targetOf(mission);
  const hook = hookPosition(mission.plane, mission.winch);
  const x = target.x - hook.x;
  const z = target.z - hook.z;
  const horizontal = Math.hypot(x, z);
  const height = hook.altitude - target.altitude;
  const dipping = mission.kind === 'scoop' && !mission.filled;
  const radius = dipping ? 95 : 35 + clamp(height, 0, 27) * 0.52;
  return { x, z, horizontal, height, radius };
}

export function captureEnvelope(mission) {
  if (mission.stage !== 1 || mission.winch.length < 8 || mission.winch.snapped) {
    return false;
  }
  const { horizontal, height, radius } = captureGeometry(mission);
  return mission.sortie.cargo <= mission.aircraft.cargoLimit && horizontal < radius
    && height > -8 && height < 27 && mission.plane.speed < 60;
}

function seatHook(mission) {
  const { winch } = mission;
  const { x, z } = captureGeometry(mission);
  const reach = Math.max(8, winch.length);
  winch.vx += clamp(x / reach, -0.22, 0.22);
  winch.vz += clamp(z / reach, -0.22, 0.22);
  winch.vy *= 0.85;
}

function setGate(mission, card, cue) {
  mission.decision = card;
  announce(mission, cue);
}

function enterStage(mission, stage, headingAdjustment = true) {
  mission.stage = stage;
  mission.stageTime = 0;
  mission.plane.z = 0;
  mission.plane.x = 0;
  if (headingAdjustment) {
    mission.plane.yaw = -Math.asin(clamp(mission.weather.crosswind / mission.plane.speed, 0, 0.5));
  }
  if (stage === 2) {
    mission.plane.altitude = Math.max(mission.plane.altitude, 52);
    announce(mission, 'recovery');
  } else {
    announce(mission, 'payout');
  }
}

export function selectDecision(mission, option) {
  if (mission.decision === null) {
    return false;
  }
  mission.bonusCredits += option.credits;
  mission.plane.extraMass += option.mass;
  mission.plane.fuel = Math.max(0, mission.plane.fuel + option.fuel);
  mission.adjustment += option.pressure;
  const next = mission.decision + 1;
  if (next === 1) {
    mission.useAlternate = Boolean(option.alternate);
  }
  mission.decision = null;
  enterStage(mission, next);
  return true;
}

export function jettison(mission, cue = 'jettison') {
  if (mission.stage === 2 && mission.jettisoned) {
    return;
  }
  mission.winch.mass = 0;
  mission.winch.length = 0;
  mission.jettisoned = true;
  mission.delivered = false;
  mission.decision = null;
  if (mission.stage !== 2) {
    enterStage(mission, 2);
  }
  announce(mission, cue);
}

function finishOperation(mission, cue) {
  mission.delivered = true;
  mission.pulse = 0.06;
  setGate(mission, 1, cue);
}

function operateWinch(mission, controls, dt) {
  const envelope = captureEnvelope(mission);
  if (mission.kind === 'scoop' && !mission.filled && envelope) {
    mission.filled = true;
    mission.winch.mass = mission.sortie.cargo;
    mission.pulse = 0.06;
    announce(mission, 'dip');
    return;
  }
  if (mission.kind === 'snatch' && !mission.captured && envelope && controls.interactPress) {
    seatHook(mission);
    mission.captured = true;
    mission.winch.mass = mission.sortie.cargo;
    finishOperation(mission, 'latch');
    return;
  }
  const canDrop = mission.kind === 'drop' || (mission.kind === 'scoop' && mission.filled);
  if (!canDrop || mission.winch.mass === 0) {
    return;
  }
  mission.hold = controls.interact ? mission.hold + dt : 0;
  if (envelope && (controls.interactPress || mission.hold >= 0.35)) {
    mission.winch.mass = 0;
    finishOperation(mission, 'drop');
  } else if (mission.hold >= 0.35) {
    jettison(mission);
  }
}

function workCircuit(mission) {
  mission.passes += 1;
  mission.hold = 0;
  const resume = targetOf(mission).z;
  mission.plane.z = Math.max(0, resume - 850);
  mission.plane.x = 0;
  mission.plane.yaw = -Math.asin(clamp(mission.weather.crosswind / mission.plane.speed, 0, 0.5));
  mission.plane.altitude = Math.max(mission.plane.altitude, 37);
  announce(mission, 'circuit');
}

function checkWireClearance(mission, dt) {
  const { plane, winch } = mission;
  if (winch.length < 1 || winch.mass <= 0 || steadyHookHeight(plane, winch) >= -3) {
    return;
  }
  const snag = Math.min(1, -steadyHookHeight(plane, winch) / 35);
  plane.speed = Math.max(12, plane.speed - dt * snag * 3);
  winch.heat = Math.min(1.2, winch.heat + dt * snag * 0.1);
}

function recover(mission, controls, dt) {
  const { plane, landing, winch, aircraft } = mission;
  const stage = stageOf(mission);
  if (controls.goAround && !plane.grounded) {
    landing.goArounds += 1;
    enterStage(mission, 2);
    announce(mission, 'goAround');
    return;
  }
  if (plane.altitude <= stage.height && !plane.grounded) {
    captureContact(landing, plane, stage, winch, aircraft);
    plane.altitude = stage.height;
    damageFromTouchdown(plane, aircraft, landing.contact, landing.missed);
    announce(mission, 'touchdown');
    mission.finished = landing.missed || landing.contact.sink > aircraft.gear * 1.4;
  }
  if (plane.grounded) {
    landing.rollout = plane.z - stage.distance - landing.contact.position;
    landing.braking += controls.brake ? dt : 0;
    landing.missed ||= Math.abs(plane.x) > aircraft.groundSpan + 6
      || plane.z > stage.distance + mission.sector.runwayLength;
    landing.stopped = plane.speed < 6;
    mission.finished ||= landing.stopped || landing.missed;
  }
}

export function stepMission(mission, controls, dt) {
  if (mission.finished || mission.decision !== null) {
    return;
  }
  const { plane, aircraft, winch } = mission;
  mission.elapsed += dt;
  mission.stageTime += dt;
  mission.weather = weatherAt(mission.sector, mission.elapsed, mission.adjustment, plane.z);
  advanceFlight(plane, winch, aircraft, controls, mission.weather, dt);
  checkWireClearance(mission, dt);
  sampleFlight(mission.recorder, mission.elapsed, plane, winch);
  mission.hints.winch ||= winch.length > 18;
  mission.hints.throttle ||= controls.throttle !== 0;
  if (controls.jettison) {
    jettison(mission);
    return;
  }
  if (winch.snapped && !mission.jettisoned) {
    jettison(mission, 'snap');
    return;
  }
  if (mission.stage === 2) {
    if (winch.length < 1 && mission.hints.winch && !mission.announcedStow) {
      mission.announcedStow = true;
      announce(mission, 'stowed');
    }
    recover(mission, controls, dt);
    return;
  }
  if (plane.altitude <= 0) {
    damagePart(plane, 'hull', 0.55);
    mission.finished = true;
    return;
  }
  if (mission.stage === 0 && plane.z >= stageOf(mission).distance) {
    setGate(mission, 0, 'transit');
  }
  if (mission.stage === 1) {
    operateWinch(mission, controls, dt);
    if (mission.stage === 1 && mission.decision === null
      && (controls.goAround || plane.z - targetOf(mission).z > 280)) {
      workCircuit(mission);
    }
  }
}

export function settleMission(mission, company) {
  const landing = gradeLanding(mission.landing, mission.aircraft);
  const multiplier = mission.weather.pay * (mission.reserve ? 0.66 : 1);
  const base = Math.round(mission.sortie.base * multiplier);
  const cargo = mission.delivered ? Math.round(mission.sortie.bonus * multiplier) : 0;
  const landingPay = Math.round(landing.score * 2);
  const total = base + cargo + landingPay + mission.bonusCredits;
  company.credits = Math.max(0, company.credits + total);
  company.fuel[company.aircraft] = mission.plane.fuel;
  company.damage[company.aircraft] = { ...mission.plane.damage };
  company.completed += Number(landing.grade !== 'F');
  if (landing.grade !== 'F') {
    company.sortie = (company.sortie + 1) % 6;
  }
  company.reserve = false;
  const result = {
    ...landing,
    base,
    cargo,
    landingPay,
    total,
    adjustments: mission.bonusCredits,
    delivered: mission.delivered,
    kind: mission.kind,
    snapped: mission.winch.snapped,
    peak: mission.winch.peak,
    fuel: mission.plane.fuel,
    goArounds: mission.landing.goArounds,
    pressure: mission.weather.pressure,
    aircraft: mission.aircraft.id,
    completed: company.completed,
    recorder: mission.recorder,
    name: mission.sortie.title,
  };
  result.feats = feats.filter((feat) => feat.test(result) && !company.earned.includes(feat.name));
  company.earned.push(...result.feats.map((feat) => feat.name));
  return result;
}
