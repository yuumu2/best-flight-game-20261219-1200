import { aircraft } from './aircraftData.js';
import { createMission, newCompany } from './missionDirector.js';
import { sectors } from './sectorsData.js';
import { sorties } from './sortiesData.js';
import { weatherAt } from './weatherEngine.js';
import { makeCamera } from './cameraRig.js';

const scenes = new Set(['cover', 'cockpit', 'hangar', 'debrief', 'flight']);

function companyFixture() {
  const company = newCompany();
  company.credits = 1840;
  company.damage[0].port = 0.61;
  company.damage[0].drum = 0.84;
  company.fuel[0] = 102;
  return company;
}

function coverFixture(company) {
  const mission = createMission(sorties[0], sectors[0], aircraft[0], company);
  mission.stage = 1;
  mission.stageTime = 18;
  mission.elapsed = 16.73;
  mission.plane.altitude = 81;
  mission.plane.speed = 38;
  mission.plane.heading = 273;
  mission.winch.length = 92;
  mission.winch.tension = 0.62;
  mission.weather = weatherAt(sectors[0], 64, -9, 1100);
  mission.radio = 'Maren Lind · Ingrid has you in sight. Set it down on the brass.';
  return mission;
}

function cockpitFixture(company) {
  const mission = createMission(sorties[2], sectors[1], aircraft[0], company);
  mission.stage = 2;
  mission.elapsed = 51.35;
  mission.plane.altitude = 49;
  mission.plane.speed = 36;
  mission.plane.z = 1510;
  mission.plane.x = 8;
  mission.plane.heading = 266;
  mission.plane.yaw = -0.07;
  mission.plane.vertical = -2.1;
  mission.plane.cht = 0.84;
  mission.plane.fuel = 56;
  mission.winch.length = 0;
  mission.winch.mass = 0;
  mission.winch.tension = 0.03;
  mission.weather = weatherAt(sectors[1], 71, -4, 1510);
  mission.radio = 'Maren Lind · Valkyrie runway two-seven. Two red, two white. Hold that line.';
  return mission;
}

function debriefFixture() {
  const samples = [];
  for (let index = 0; index <= 148; index += 1) {
    const time = index * 0.8;
    const climb = 59 + 33 * Math.sin(time * 0.031) + 9 * Math.sin(time * 0.16);
    const approach = Math.max(0, time - 84) * 1.75;
    const working = time > 28 && time < 76;
    const tension = working
      ? 0.31 + 0.26 * Math.sin(time * 0.71) ** 6 + 0.18 * Math.sin(time * 0.156) ** 2
      : 0.08 + Math.sin(time * 0.72) ** 2 * 0.06;
    samples.push({ time, altitude: Math.max(3, climb - approach), tension });
  }
  return {
    name: 'Brass Ring',
    grade: 'A',
    score: 87,
    base: 815,
    cargo: 480,
    landingPay: 174,
    total: 1469,
    feats: [{ name: 'Brass Thread' }],
    recorder: {
      samples,
      events: [
        { time: 27, name: 'WORK GATE' },
        { time: 56, name: 'GUST CREST' },
        { time: 75, name: 'RELEASE' },
        { time: 113, name: 'TOUCHDOWN' },
      ],
    },
  };
}

export function qaScene(query) {
  const scene = new URLSearchParams(query).get('scene');
  if (!scenes.has(scene)) {
    return null;
  }
  const company = companyFixture();
  const camera = makeCamera();
  const mission = scene === 'cockpit' ? cockpitFixture(company) : coverFixture(company);
  if (scene === 'flight') {
    mission.stage = 0;
    mission.plane.z = 480;
    mission.winch.length = 24;
    mission.winch.sx = -0.28;
    mission.winch.sy = 0.94;
    mission.weather = weatherAt(sectors[0], 12.4, -5, 480);
    camera.roll = -0.04;
    mission.radio = 'Maren Lind · Gannet Rock Light is dead ahead.';
  }
  return { scene, company, camera, mission, result: debriefFixture() };
}
