// Velocity Vale GP — entry point. One job: wire input, world, audio and rendering into the frame loop.
import { createAudio } from './audio.js';
import { createInput } from './input.js';
import { drawWorld } from './render.js';
import { stageShot } from './shots.js';
import { MODE_COUNTDOWN, MODE_FINISHED, MODE_PAUSED, MODE_RACING, MODE_TITLE, createWorld, playerCar, startRace, stepWorld } from './world.js';

const canvas = document.getElementById('game-canvas');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed') ?? '1') || 1;
const shotName = params.get('shot');

const audio = createAudio();
const input = createInput(canvas);

let world;
if (shotName) {
  // Screenshot staging: render one deterministic scene and hold it still.
  world = stageShot(shotName, seed) ?? createWorld(seed);
  drawWorld(ctx, world);
} else {
  world = createWorld(seed);
  let last = performance.now();
  const frame = (now) => {
    const dt = Math.min(0.033, (now - last) / 1000);
    last = now;
    handleKeys(world, input, audio);
    if (world.mode !== MODE_PAUSED) stepWorld(world, input, dt);
    for (const cue of world.events) {
      if (cue === 'count') audio.countBeep();
      if (cue === 'go') audio.goBeep();
      if (cue === 'lap') audio.lapChime();
      if (cue === 'finish') audio.finishFanfare();
    }
    world.events.length = 0;
    audio.setEngine(Math.abs(playerCar(world).speed) / 268, world.mode === MODE_RACING);
    drawWorld(ctx, world);
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}

function handleKeys(w, inp, snd) {
  if (inp.consumePressed('pause')) {
    if (w.mode === MODE_RACING || w.mode === MODE_COUNTDOWN) w.mode = MODE_PAUSED;
    else if (w.mode === MODE_PAUSED) w.mode = MODE_RACING;
  }
  if (inp.consumePressed('restart')) {
    if (w.mode === MODE_FINISHED || w.mode === MODE_PAUSED || w.mode === MODE_RACING) { snd.unlock(); startRace(w); }
  }
  if (inp.consumePressed('confirm')) {
    snd.unlock();
    if (w.mode === MODE_TITLE || w.mode === MODE_FINISHED) startRace(w);
  }
}
