// Velocity Vale GP — race simulation. One job: track geometry, car physics, AI, laps and standings.
// The whole circuit fits the screen, so positions are world coordinates and the camera never moves.
import {
  BRAKE_DECEL, CAR_RADIUS, COUNTDOWN_SECONDS, DRIVERS, ENGINE_ACCEL, GRASS_DRAG, GRASS_TOP_SPEED,
  KMH_PER_PX, REVERSE_MAX, ROAD_HALF_WIDTH, ROLLING_DRAG, STEER_RATE, TOP_SPEED, TOTAL_LAPS, TRACK_POINTS, TRACK_SAMPLES,
} from './config.js';
import { createRandom, randRange } from './random.js';

export const MODE_TITLE = 'title';
export const MODE_COUNTDOWN = 'countdown';
export const MODE_RACING = 'racing';
export const MODE_PAUSED = 'paused';
export const MODE_FINISHED = 'finished';

// ---- track geometry: a closed Catmull-Rom loop sampled into an even table ----
export function buildTrack() {
  const pts = TRACK_POINTS;
  const n = pts.length;
  const samples = [];
  for (let i = 0; i < TRACK_SAMPLES; i++) {
    const t = (i / TRACK_SAMPLES) * n;
    const k = Math.floor(t);
    const f = t - k;
    const p0 = pts[(k + n - 1) % n], p1 = pts[k % n], p2 = pts[(k + 1) % n], p3 = pts[(k + 2) % n];
    const cr = (a, b, c, d) => 0.5 * ((2 * b) + (-a + c) * f + (2 * a - 5 * b + 4 * c - d) * f * f + (-a + 3 * b - 3 * c + d) * f * f * f);
    samples.push({ x: cr(p0[0], p1[0], p2[0], p3[0]), y: cr(p0[1], p1[1], p2[1], p3[1]) });
  }
  // Tangents, normals and cumulative distance along the loop.
  let length = 0;
  for (let i = 0; i < TRACK_SAMPLES; i++) {
    const a = samples[i];
    const b = samples[(i + 1) % TRACK_SAMPLES];
    a.dist = length;
    const dx = b.x - a.x, dy = b.y - a.y;
    const seg = Math.hypot(dx, dy) || 1;
    a.tx = dx / seg; a.ty = dy / seg;
    a.nx = -a.ty; a.ny = a.tx;
    a.seg = seg;
    length += seg;
  }
  return { samples, length };
}

export function nearestSample(track, x, y) {
  // Coarse-to-fine search keeps this cheap enough to run per car per frame.
  const s = track.samples;
  let best = 0, bestD = Infinity;
  for (let i = 0; i < s.length; i += 6) {
    const d = (s[i].x - x) ** 2 + (s[i].y - y) ** 2;
    if (d < bestD) { bestD = d; best = i; }
  }
  for (let k = -7; k <= 7; k++) {
    const i = (best + k + s.length) % s.length;
    const d = (s[i].x - x) ** 2 + (s[i].y - y) ** 2;
    if (d < bestD) { bestD = d; best = i; }
  }
  const sm = s[best];
  const lateral = (x - sm.x) * sm.nx + (y - sm.y) * sm.ny;
  return { index: best, distance: Math.sqrt(bestD), lateral, sample: sm };
}

export function pointAt(track, distance, lateral) {
  const L = track.length;
  let d = ((distance % L) + L) % L;
  const s = track.samples;
  let lo = 0, hi = s.length - 1;
  while (lo < hi) { const mid = (lo + hi + 1) >> 1; if (s[mid].dist <= d) lo = mid; else hi = mid - 1; }
  const sm = s[lo];
  return { x: sm.x + sm.nx * lateral, y: sm.y + sm.ny * lateral, angle: Math.atan2(sm.ty, sm.tx), index: lo };
}

function makeCar(track, driver, gridSlot) {
  // Grid slots sit behind the finish line, two by two.
  const back = 26 + Math.floor(gridSlot / 2) * 30;
  const side = gridSlot % 2 === 0 ? -13 : 13;
  const pose = pointAt(track, -back, side);
  return {
    name: driver.name, color: driver.color, dark: driver.dark,
    isPlayer: gridSlot === 0, pace: driver.pace, lineOffset: driver.offset,
    x: pose.x, y: pose.y, angle: pose.angle, speed: 0, steerVis: 0,
    lap: 1, progress: -back, totalProgress: -back, prevIndex: pose.index,
    lapStart: 0, lastLap: null, bestLap: null, finished: false, finishTime: null,
    offTrack: false, aiSeed: gridSlot * 37 + 11,
  };
}

export function createWorld(seed) {
  const track = buildTrack();
  const next = createRandom(seed * 7919 + 13);
  const grassPatches = [];
  for (let i = 0; i < 90; i++) {
    grassPatches.push({ x: randRange(next, 10, 950), y: randRange(next, 64, 630), r: randRange(next, 14, 52), dark: next() > 0.5 });
  }
  const trees = [];
  for (let i = 0; i < 26; i++) {
    const x = randRange(next, 24, 936), y = randRange(next, 84, 616);
    if (nearestSample(track, x, y).distance > ROAD_HALF_WIDTH + 26) trees.push({ x, y, r: randRange(next, 9, 15) });
  }
  return {
    mode: MODE_TITLE, track, seed,
    cars: DRIVERS.map((d, i) => makeCar(track, d, i)),
    raceTime: 0, countdown: 0, lastCount: 4,
    events: [], grassPatches, trees,
    message: '', messageTimer: 0,
  };
}

export function startRace(world) {
  const fresh = createWorld(world.seed);
  world.cars = fresh.cars;
  world.raceTime = 0;
  world.countdown = COUNTDOWN_SECONDS;
  world.lastCount = 4;
  world.mode = MODE_COUNTDOWN;
  world.message = '';
  world.messageTimer = 0;
}

export function playerCar(world) { return world.cars[0]; }

export function standings(world) {
  return [...world.cars].sort((a, b) => {
    if (a.finished && b.finished) return a.finishTime - b.finishTime;
    if (a.finished) return -1;
    if (b.finished) return 1;
    return b.totalProgress - a.totalProgress;
  });
}

export function positionOf(world, car) { return standings(world).indexOf(car) + 1; }

export function speedKmh(car) { return Math.round(Math.abs(car.speed) * KMH_PER_PX); }

function updateProgress(world, car) {
  const near = nearestSample(world.track, car.x, car.y);
  car.offTrack = near.distance > ROAD_HALF_WIDTH;
  const n = world.track.samples.length;
  // Progress follows a local search around the car's last index: the loop passes near
  // itself in places, so a global nearest sample could teleport the car's lap progress.
  let localBest = car.prevIndex, localD = Infinity;
  for (let k = -14; k <= 14; k++) {
    const i = (car.prevIndex + k + n) % n;
    const sm = world.track.samples[i];
    const d = (sm.x - car.x) ** 2 + (sm.y - car.y) ** 2;
    if (d < localD) { localD = d; localBest = i; }
  }
  let delta = localBest - car.prevIndex;
  if (delta < -n / 2) delta += n;
  if (delta > n / 2) delta -= n;
  // A car physically moves at most a couple of samples per frame; clamping the delta
  // keeps a fold in the circuit from teleporting progress onto a parallel branch.
  delta = Math.max(-6, Math.min(6, delta));
  car.prevIndex = (car.prevIndex + delta + n) % n;
  const before = car.totalProgress;
  car.totalProgress += delta * (world.track.length / n);
  car.progress = car.totalProgress;
  // A lap counts only when the car crosses the finish line having run the full loop:
  // totalProgress crossing a multiple of the track length is exactly that, in order.
  const lapBefore = Math.floor(before / world.track.length);
  const lapAfter = Math.floor(car.totalProgress / world.track.length);
  // The grid sits behind the line (negative progress), so crossing 0 starts lap 1;
  // only crossings of +1, +2, ... full lengths complete a lap.
  if (lapAfter > lapBefore && lapAfter >= 1 && world.mode === MODE_RACING) {
    const lapTime = world.raceTime - car.lapStart;
    car.lastLap = lapTime;
    if (car.bestLap === null || lapTime < car.bestLap) car.bestLap = lapTime;
    car.lapStart = world.raceTime;
    car.lap = lapAfter + 1;
    if (car.isPlayer) world.events.push('lap');
    if (car.lap > TOTAL_LAPS && !car.finished) {
      car.finished = true;
      car.finishTime = world.raceTime;
      car.lap = TOTAL_LAPS;
      if (car.isPlayer) {
        world.mode = MODE_FINISHED;
        world.events.push('finish');
      }
    }
  }
}

function drivePlayer(world, car, input, dt) {
  let throttle = 0, brake = 0, steer = 0;
  if (input.up) throttle = 1;
  if (input.down) brake = 1;
  if (input.left) steer -= 1;
  if (input.right) steer += 1;
  if (input.mouseDown && input.mouseX !== null) {
    // Mouse driving: hold the button to accelerate, point where you want the nose to go.
    throttle = 1;
    const target = Math.atan2(input.mouseY - car.y, input.mouseX - car.x);
    let diff = target - car.angle;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    steer = Math.max(-1, Math.min(1, diff * 2.4));
  }
  applyDrive(world, car, throttle, brake, steer, dt);
}

function driveAI(world, car, dt) {
  // Aim at a point ahead on the racing line; slow for the bend that point sits on.
  const look = 46 + Math.abs(car.speed) * 0.34;
  const target = pointAt(world.track, car.totalProgress + look, car.lineOffset);
  let diff = Math.atan2(target.y - car.y, target.x - car.x) - car.angle;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  const steer = Math.max(-1, Math.min(1, diff * 2.2));
  const bend = Math.abs(diff);
  const wobble = Math.sin(world.raceTime * 0.7 + car.aiSeed) * 6;
  const targetSpeed = (TOP_SPEED * car.pace + wobble) * (bend > 0.55 ? 0.55 : bend > 0.3 ? 0.76 : 1);
  const throttle = car.speed < targetSpeed ? 1 : 0;
  const brake = car.speed > targetSpeed + 26 ? 1 : 0;
  applyDrive(world, car, throttle, brake, steer, dt);
}

function applyDrive(world, car, throttle, brake, steer, dt) {
  const cap = car.offTrack ? GRASS_TOP_SPEED : TOP_SPEED;
  if (throttle > 0) car.speed += ENGINE_ACCEL * throttle * dt;
  if (brake > 0) {
    if (car.speed > 4) car.speed -= BRAKE_DECEL * dt;
    else car.speed = Math.max(-REVERSE_MAX, car.speed - ENGINE_ACCEL * 0.6 * dt);
  }
  const drag = car.offTrack ? GRASS_DRAG : ROLLING_DRAG;
  car.speed -= car.speed * drag * dt * (throttle > 0 ? 0.35 : 1);
  if (car.speed > cap) car.speed = Math.max(cap, car.speed - 190 * dt);
  if (car.speed < -REVERSE_MAX) car.speed = -REVERSE_MAX;
  const grip = Math.min(1, Math.abs(car.speed) / 60);
  car.angle += steer * STEER_RATE * grip * dt * (car.speed < 0 ? -1 : 1);
  car.steerVis = steer;
  car.x += Math.cos(car.angle) * car.speed * dt;
  car.y += Math.sin(car.angle) * car.speed * dt;
  car.x = Math.max(14, Math.min(946, car.x));
  car.y = Math.max(68, Math.min(626, car.y));
}

function collide(world) {
  const cars = world.cars;
  for (let i = 0; i < cars.length; i++) {
    for (let j = i + 1; j < cars.length; j++) {
      const a = cars[i], b = cars[j];
      const dx = b.x - a.x, dy = b.y - a.y;
      const d = Math.hypot(dx, dy);
      const min = CAR_RADIUS * 2 - 4;
      if (d > 0.01 && d < min) {
        const push = (min - d) / 2;
        const nx = dx / d, ny = dy / d;
        a.x -= nx * push; a.y -= ny * push;
        b.x += nx * push; b.y += ny * push;
        const avg = (a.speed + b.speed) / 2;
        a.speed = avg; b.speed = avg;
      }
    }
  }
}

export function stepWorld(world, input, dt) {
  world.events.length = 0;
  if (world.mode === MODE_COUNTDOWN) {
    world.countdown -= dt;
    const count = Math.ceil(world.countdown);
    if (count < world.lastCount && count >= 1) { world.lastCount = count; world.events.push('count'); }
    if (world.countdown <= 0) {
      world.mode = MODE_RACING;
      world.raceTime = 0;
      for (const car of world.cars) car.lapStart = 0;
      world.events.push('go');
    }
    return;
  }
  if (world.mode !== MODE_RACING && world.mode !== MODE_FINISHED) return;
  world.raceTime += dt;
  if (world.messageTimer > 0) world.messageTimer -= dt;
  for (const car of world.cars) {
    if (car.finished && !car.isPlayer) { /* rivals park after finishing */ }
    if (car.isPlayer) drivePlayer(world, car, input, dt);
    else driveAI(world, car, dt);
    updateProgress(world, car);
  }
  collide(world);
  const p = playerCar(world);
  if (p.finished && world.mode !== MODE_FINISHED) world.mode = MODE_FINISHED;
}

export function formatTime(seconds) {
  if (seconds === null || seconds === undefined || !isFinite(seconds)) return '--:--.---';
  const m = Math.floor(seconds / 60);
  const s = seconds - m * 60;
  return `${m}:${s.toFixed(3).padStart(6, '0')}`;
}
