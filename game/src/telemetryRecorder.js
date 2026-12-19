export function makeRecorder() {
  return {
    samples: [],
    events: [],
    last: -1,
  };
}

export function sampleFlight(recorder, time, plane, winch) {
  if (time - recorder.last < 0.4) {
    return;
  }
  recorder.last = time;
  recorder.samples.push({
    time,
    altitude: Math.max(0, plane.altitude),
    tension: winch.tension,
    speed: plane.speed,
    cable: winch.length,
    fuel: plane.fuel,
  });
  if (recorder.samples.length > 1800) {
    recorder.samples.shift();
  }
}

export function pinEvent(recorder, time, name) {
  const previous = recorder.events.at(-1);
  if (previous?.name === name && time - previous.time < 1) {
    return;
  }
  recorder.events.push({ time, name });
}
