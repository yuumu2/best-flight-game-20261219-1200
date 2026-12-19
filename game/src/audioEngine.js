export function createAudio() {
  let context;
  let engine;
  let rotor;
  let wind;
  let rattle;
  let master;
  let engineGain;
  let windGain;
  let rattleGain;
  let windFilter;
  let lastRatchet = 0;
  let lastPing = 0;
  let lastHorn = 0;
  let muted = false;

  function noiseBuffer(duration) {
    const length = Math.floor(context.sampleRate * duration);
    const buffer = context.createBuffer(1, length, context.sampleRate);
    const channel = buffer.getChannelData(0);
    let seed = 1974;
    for (let index = 0; index < length; index += 1) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      channel[index] = seed / 2147483648 - 1;
    }
    return buffer;
  }

  function makeLoop(buffer) {
    const node = context.createBufferSource();
    node.buffer = buffer;
    node.loop = true;
    return node;
  }

  function unlock() {
    if (!context) {
      const Audio = globalThis.AudioContext ?? globalThis.webkitAudioContext;
      if (!Audio) {
        return;
      }
      context = new Audio();
      master = context.createGain();
      master.gain.value = muted ? 0 : 0.29;
      master.connect(context.destination);
      engine = context.createOscillator();
      engine.type = 'sawtooth';
      rotor = context.createOscillator();
      rotor.type = 'triangle';
      engineGain = context.createGain();
      engineGain.gain.value = 0;
      engine.connect(engineGain);
      rotor.connect(engineGain);
      engineGain.connect(master);
      engine.start();
      rotor.start();
      const noise = noiseBuffer(1.4);
      wind = makeLoop(noise);
      windFilter = context.createBiquadFilter();
      windFilter.type = 'bandpass';
      windFilter.frequency.value = 370;
      windFilter.Q.value = 0.7;
      windGain = context.createGain();
      windGain.gain.value = 0;
      wind.connect(windFilter);
      windFilter.connect(windGain);
      windGain.connect(master);
      wind.start();
      rattle = makeLoop(noise);
      const highpass = context.createBiquadFilter();
      highpass.type = 'highpass';
      highpass.frequency.value = 1800;
      rattleGain = context.createGain();
      rattleGain.gain.value = 0;
      rattle.connect(highpass);
      highpass.connect(rattleGain);
      rattleGain.connect(master);
      rattle.start();
    }
    if (context.state === 'suspended') {
      context.resume().catch(handleAudioResume);
    }
  }

  function handleAudioResume() {
    // Another user gesture can resume a context blocked by browser policy.
  }

  function tone(start, end, duration, volume, type = 'triangle') {
    if (!context || muted) {
      return;
    }
    const now = context.currentTime;
    const oscillator = context.createOscillator();
    const envelope = context.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(start, now);
    oscillator.frequency.exponentialRampToValueAtTime(end, now + duration);
    envelope.gain.setValueAtTime(volume, now);
    envelope.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    oscillator.connect(envelope);
    envelope.connect(master);
    oscillator.start(now);
    oscillator.stop(now + duration);
  }

  function squelch() {
    if (!context || muted) {
      return;
    }
    const source = context.createBufferSource();
    const filter = context.createBiquadFilter();
    const envelope = context.createGain();
    const now = context.currentTime;
    source.buffer = noiseBuffer(0.19);
    filter.type = 'bandpass';
    filter.frequency.value = 1150;
    filter.Q.value = 1.8;
    envelope.gain.setValueAtTime(0.36, now);
    envelope.gain.exponentialRampToValueAtTime(0.005, now + 0.18);
    source.connect(filter);
    filter.connect(envelope);
    envelope.connect(master);
    source.start();
  }

  function cue(name) {
    if (name === 'latch' || name === 'dip') {
      tone(189, 43, 0.16, 0.7, 'square');
    } else if (name === 'touchdown') {
      tone(670, 284, 0.23, 0.3, 'triangle');
    } else if (name === 'snap') {
      tone(1480, 95, 0.28, 0.45, 'sawtooth');
    } else {
      squelch();
    }
  }

  function update(mission, active, winchCommand = 0) {
    if (!context) {
      return;
    }
    const now = context.currentTime;
    const { plane, weather, winch } = mission;
    const rpm = 21 + plane.throttle * 44;
    engine.frequency.setTargetAtTime(rpm, now, 0.13);
    rotor.frequency.setTargetAtTime(rpm * (mission.aircraft.engines === 2 ? 2.05 : 1.98), now, 0.12);
    const power = plane.fuel > 0 ? plane.throttle : 0;
    const engineLevel = power > 0 ? 0.1 + power * 0.12 : 0.025;
    engineGain.gain.setTargetAtTime(active ? engineLevel : 0, now, 0.1);
    windFilter.frequency.setTargetAtTime(235 + weather.gust * 390, now, 0.12);
    windGain.gain.setTargetAtTime(active ? 0.065 + weather.gust * 0.29 : 0, now, 0.14);
    rattleGain.gain.setTargetAtTime(active ? Math.max(0, plane.throttle - 1) * 2.8 : 0, now, 0.07);
    if (!active) {
      return;
    }
    if (winchCommand && now - lastRatchet > 0.094) {
      lastRatchet = now;
      tone(150, 69, 0.06, 0.22, 'square');
    }
    if (winch.tension > 0.69 && now - lastPing > 0.48) {
      lastPing = now;
      tone(288, 1440, 0.23, winch.tension * 0.19);
    }
    if (plane.stalled && now - lastHorn > 0.65) {
      lastHorn = now;
      tone(440, 425, 0.38, 0.29, 'square');
    }
  }

  function setMuted(value) {
    muted = value;
    if (master) {
      master.gain.setTargetAtTime(muted ? 0 : 0.29, context.currentTime, 0.035);
    }
  }

  return { unlock, cue, update, setMuted };
}
