// Velocity Vale GP — deterministic screenshot staging. One job: build a fixed scene per ?shot= name.
// Scenes are real game state rendered by the normal renderer; nothing here draws anything itself.
import { TOTAL_LAPS } from './config.js';
import { MODE_FINISHED, MODE_RACING, MODE_TITLE, createWorld, pointAt, standings } from './world.js';

function place(world, car, progress, lateral, speed) {
  const pose = pointAt(world.track, progress, lateral);
  car.x = pose.x; car.y = pose.y; car.angle = pose.angle;
  car.speed = speed;
  car.prevIndex = pose.index;
  car.totalProgress = progress;
  car.progress = progress;
}

// ?shot=title — the grid on the start straight under the title panel.
export function stageTitle(seed) {
  const world = createWorld(seed);
  world.mode = MODE_TITLE;
  return world;
}

// ?shot=race — lap 1 on the top straight: player chasing AZU, speed on the HUD.
export function stageRace(seed) {
  const world = createWorld(seed);
  world.mode = MODE_RACING;
  world.raceTime = 4.92;
  const L = world.track.length;
  const [you, azu, mio, ken] = world.cars;
  place(world, you, L * 0.16, 3, 205);
  place(world, azu, L * 0.16 + 82, -11, 196);
  place(world, mio, L * 0.16 - 92, 12, 188);
  place(world, ken, L * 0.335, -6, 192);
  for (const c of world.cars) { c.lap = 1; c.lapStart = 0; }
  return world;
}

// ?shot=chase — lap 2, player wheel-to-wheel with MIO at the hairpin, AZU ahead.
export function stageChase(seed) {
  const world = createWorld(seed);
  world.mode = MODE_RACING;
  world.raceTime = 27.85;
  const L = world.track.length;
  const [you, azu, mio, ken] = world.cars;
  place(world, you, L * 1.78, -12, 168);
  place(world, mio, L * 1.78 + 16, 13, 160);
  place(world, azu, L * 1.86, 0, 182);
  place(world, ken, L * 1.66, 6, 174);
  for (const c of world.cars) { c.lap = 2; c.lapStart = 18.4; }
  you.lastLap = 19.412; you.bestLap = 19.412;
  azu.lastLap = 19.905; azu.bestLap = 19.905;
  mio.lastLap = 20.117; mio.bestLap = 20.117;
  ken.lastLap = 20.640; ken.bestLap = 20.640;
  return world;
}

// ?shot=finish — the flag has fallen: results panel over the circuit, cars rolling home.
export function stageFinish(seed) {
  const world = createWorld(seed);
  world.mode = MODE_FINISHED;
  const L = world.track.length;
  const [you, azu, mio, ken] = world.cars;
  place(world, you, L * 3 + 130, 2, 120);
  place(world, azu, L * 3 + 240, -8, 132);
  place(world, mio, L * 2.93, 10, 176);
  place(world, ken, L * 2.88, -4, 170);
  const times = [[you, 58.214], [azu, 57.502], [mio, null], [ken, null]];
  for (const [car, t] of times) {
    car.lap = TOTAL_LAPS;
    car.bestLap = 18.9 + world.cars.indexOf(car) * 0.37;
    car.lastLap = car.bestLap + 0.4;
    if (t !== null) { car.finished = true; car.finishTime = t; }
  }
  world.raceTime = 58.214;
  standings(world);
  return world;
}

export function stageShot(name, seed) {
  switch (name) {
    case 'title': return stageTitle(seed);
    case 'race': return stageRace(seed);
    case 'chase': return stageChase(seed);
    case 'finish': return stageFinish(seed);
    default: return null;
  }
}
