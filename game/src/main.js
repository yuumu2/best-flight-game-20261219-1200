import { aircraft, configureAircraft } from './aircraftData.js';
import { renderAircraft, aircraftScreen, renderAircraftShadow, renderStrobe } from './aircraftRenderer.js';
import { createAudio } from './audioEngine.js';
import { radioCards, refits } from './campaignData.js';
import { renderCable } from './cableRenderer.js';
import { makeCamera, updateCamera, worldTransform } from './cameraRig.js';
import { renderCockpit, renderGlass } from './cockpitRenderer.js';
import { freshDamage } from './damageModel.js';
import { FIXED_STEP } from './flightPhysics.js';
import { renderDecision, renderHUD } from './hud.js';
import { installInput, readControls } from './input.js';
import {
  captureEnvelope,
  createMission,
  emergencyRefit,
  newCompany,
  selectDecision,
  settleMission,
  stepMission,
} from './missionDirector.js';
import { renderVortices, renderWeather } from './particles.js';
import { qaScene } from './qaScenes.js';
import { renderDebrief, renderHangar, renderTitle } from './screens.js';
import { sectors } from './sectorsData.js';
import { sorties } from './sortiesData.js';
import { renderLights, renderWorld } from './worldRenderer.js';

const states = Object.freeze({
  TITLE: 'title',
  HANGAR: 'hangar',
  FLIGHT: 'flight',
  RADIO_DECISION: 'radio_decision',
  DEBRIEF: 'debrief',
});

const canvas = document.querySelector('#game');
const ctx = canvas.getContext('2d');
const frozen = qaScene(window.location.search);
const audio = createAudio();
const hits = [];
const storeKey = 'slingline-campaign-v1';
let company = frozen?.company ?? loadCompany();
let mission = frozen?.mission ?? qaScene('?scene=cover').mission;
let camera = frozen?.camera ?? makeCamera();
let result = frozen?.result ?? null;
let state = states.TITLE;
let view = 'chase';
let accumulator = 0;
let lastTimestamp = 0;
let lastCue;
let hitStop = 0;
let winchCommand = 0;

function loadCompany() {
  try {
    const record = JSON.parse(window.localStorage.getItem(storeKey));
    return record?.damage?.length === 2 && record?.fuel?.length === 2 ? record : newCompany();
  } catch {
    return newCompany();
  }
}

function saveCompany() {
  try {
    window.localStorage.setItem(storeKey, JSON.stringify(company));
  } catch {
    // Flight and settlement still work when storage is unavailable.
  }
}

function prepareHangar() {
  state = states.HANGAR;
  if (emergencyRefit(company)) {
    company.message = 'Kestrel emergency service · airframe patched and reserve fuel issued.';
  }
  saveCompany();
}

function launch() {
  emergencyRefit(company);
  const selected = sorties[company.sortie];
  const refit = refits[company.refits[company.aircraft]];
  const configured = configureAircraft(aircraft[company.aircraft], refit);
  mission = createMission(selected, sectors[selected.sector], configured, company);
  mission.plane.yaw = -Math.asin(mission.weather.crosswind / mission.plane.speed);
  camera = makeCamera();
  state = states.FLIGHT;
  lastCue = null;
  input.mouseX = 0;
  input.mouseY = 0;
  input.presses.clear();
  accumulator = 0;
}

function changeLoadout(kind, index) {
  const slot = company.aircraft;
  const current = aircraft[slot];
  if (kind === 'aircraft') {
    company.aircraft = 1 - slot;
    prepareHangar();
    return;
  }
  if (kind === 'sortie') {
    company.sortie = (company.sortie + 1) % sorties.length;
    saveCompany();
    return;
  }
  const offer = refits[index];
  const price = kind === 'fuel' ? 120 : kind === 'repair' ? 260 : offer?.price;
  if (!price || company.credits < price) {
    company.message = 'Insufficient credits.';
    return;
  }
  if (kind === 'refit' && company.refits[slot] === index) {
    company.message = 'This refit is already installed.';
    return;
  }
  const equipped = configureAircraft(current, refits[company.refits[slot]]);
  if (kind === 'fuel' && company.fuel[slot] >= equipped.capacity) {
    company.message = 'Fuel tanks are full.';
    return;
  }
  company.credits -= price;
  if (kind === 'repair') {
    company.damage[slot] = freshDamage();
    company.message = 'Airframe serviced.';
  } else if (kind === 'fuel') {
    company.fuel[slot] = Math.min(equipped.capacity, company.fuel[slot] + 30);
    company.message = 'Fuel uplift recorded.';
  } else {
    company.refits[slot] = index;
    const replacement = configureAircraft(current, offer);
    company.fuel[slot] = Math.min(company.fuel[slot], replacement.capacity);
    company.message = offer.name + ' installed.';
  }
  saveCompany();
}

function chooseRadio(index) {
  if (state !== states.RADIO_DECISION) {
    return;
  }
  const card = activeRadioCard();
  if (selectDecision(mission, card.options[index])) {
    state = states.FLIGHT;
    accumulator = 0;
    input.presses.clear();
  }
}

function activeRadioCard() {
  const card = radioCards[mission.decision];
  const alternate = mission.decision === 0 && mission.sortie.stages[1].alternate;
  if (!alternate) {
    return card;
  }
  return {
    ...card,
    options: [card.options[0], { ...card.options[1], name: 'Divert to Rig Sigrid' }],
  };
}

function menuAction(action, index) {
  switch (action) {
    case 'hangar':
      prepareHangar();
      break;
    case 'launch':
      launch();
      break;
    case 'scheme':
      input.scheme = input.scheme === 'mouse' ? 'arrows' : 'mouse';
      break;
    case 'invert':
      input.invert = !input.invert;
      break;
    case 'mute':
      input.muted = !input.muted;
      audio.setMuted(input.muted);
      break;
    case 'decision':
      chooseRadio(index);
      break;
    default:
      changeLoadout(action, index);
      break;
  }
}

function onInput(event) {
  if (frozen) {
    return;
  }
  if (event.key) {
    if (event.key === 'Enter') {
      if (state === states.TITLE || state === states.DEBRIEF) {
        prepareHangar();
      } else if (state === states.HANGAR) {
        launch();
      }
    }
    if (event.key === 'KeyV') {
      view = view === 'chase' ? 'cockpit' : 'chase';
    }
    if (event.key === 'KeyM') {
      menuAction('mute');
    }
    if (event.key === 'KeyI') {
      menuAction('invert');
    }
    if (event.key === 'Digit1' || event.key === 'Digit2') {
      chooseRadio(event.key === 'Digit1' ? 0 : 1);
    }
    return;
  }
  const hit = hits.find((item) => event.x >= item.x && event.x < item.x + item.w
    && event.y >= item.y && event.y < item.y + item.h);
  if (hit) {
    menuAction(hit.action, hit.index);
  }
}

const input = installInput(canvas, audio.unlock, onInput);

function renderFlight(scene) {
  const cockpit = scene === 'cockpit' || scene === 'panel';
  ctx.save();
  worldTransform(ctx, camera, mission);
  renderWorld(ctx, mission, scene, captureEnvelope(mission));
  if (!cockpit) {
    renderAircraftShadow(ctx, mission, scene);
    renderVortices(ctx, mission, scene);
    renderCable(ctx, mission, scene);
    const pose = aircraftScreen(mission, scene);
    renderAircraft(ctx, mission.aircraft, pose.x, pose.y, pose.scale, pose.angle, mission.elapsed);
    renderStrobe(ctx, mission, scene);
  }
  renderLights(ctx, mission, scene);
  ctx.restore();
  if (cockpit) {
    renderGlass(ctx, mission, scene);
  }
  renderWeather(ctx, mission, scene);
  if (cockpit) {
    renderCockpit(ctx, mission);
  }
  renderHUD(ctx, mission, scene);
}

function render() {
  hits.length = 0;
  const scene = frozen?.scene ?? state;
  if (scene === states.HANGAR) {
    renderHangar(ctx, company, hits, Boolean(frozen));
  } else if (scene === states.DEBRIEF) {
    renderDebrief(ctx, result, hits);
  } else if (scene === states.TITLE) {
    renderFlight('cover');
    renderTitle(ctx, hits, input);
  } else {
    renderFlight(frozen?.scene ?? (view === 'cockpit' ? 'panel' : 'flight'));
    if (state === states.RADIO_DECISION) {
      renderDecision(ctx, activeRadioCard(), hits);
    }
  }
}

function update(dt) {
  if (state === states.RADIO_DECISION) {
    mission.elapsed += dt * 0.15;
    updateCamera(camera, mission, dt * 0.15);
  }
  if (state !== states.FLIGHT) {
    audio.update(mission, state === states.RADIO_DECISION);
    return;
  }
  if (hitStop > 0) {
    hitStop -= dt;
    return;
  }
  accumulator += dt;
  while (accumulator >= FIXED_STEP && state === states.FLIGHT) {
    const controls = readControls(input, FIXED_STEP);
    winchCommand = controls.winch;
    stepMission(mission, controls, FIXED_STEP);
    accumulator -= FIXED_STEP;
    if (mission.cue !== lastCue) {
      audio.cue(mission.cue);
      lastCue = mission.cue;
    }
    if (mission.pulse > 0) {
      hitStop = mission.pulse;
      camera.tug = 7;
      mission.pulse = 0;
    }
    if (mission.finished) {
      result = settleMission(mission, company);
      saveCompany();
      state = states.DEBRIEF;
    } else if (mission.decision !== null) {
      state = states.RADIO_DECISION;
    }
    if (hitStop > 0) {
      break;
    }
  }
  updateCamera(camera, mission, dt);
  audio.update(mission, state !== states.DEBRIEF, winchCommand);
}

function frame(timestamp) {
  const dt = lastTimestamp ? Math.min((timestamp - lastTimestamp) / 1000, 0.09) : 0;
  lastTimestamp = timestamp;
  update(dt);
  render();
  requestAnimationFrame(frame);
}

if (frozen) {
  render();
  canvas.dataset.scene = frozen.scene;
} else {
  requestAnimationFrame(frame);
}
