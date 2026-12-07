// GOLDEN TURF — boot and the match loop. Owns the canvas, the fixed-step clock,
// the human input, and the sound hooks; the world module owns the football.

import { VIEW } from './config.js';
import { createAudio } from './audio.js';
import { createInput } from './input.js';
import { createRenderer } from './render.js';
import { stageShot } from './shots.js';
import { SCREEN_FULLTIME, SCREEN_TITLE, STEP, createWorld } from './world.js';

const canvas = document.getElementById('game');
canvas.width = VIEW.width;
canvas.height = VIEW.height;

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || 20261207);
const shotName = params.get('shot');

const world = createWorld(seed);
const renderer = createRenderer(canvas);
const audio = createAudio();
world.hooks.onGoal = () => audio.goalRoar();
world.hooks.onWhistle = (times) => audio.whistle(times, times >= 3);
world.hooks.onKick = (strength) => audio.thump(strength);

const input = createInput(canvas);
const status = document.getElementById('status');

// Read-only snapshot for play-tests and screenshot staging.
window.__goldenturf = () => ({
  screen: world.state.screen,
  score: [...world.state.score],
  clock: Math.round(world.state.clock * 10) / 10,
  ballX: Math.round(world.state.ball.x),
  ballY: Math.round(world.state.ball.y),
  owner: world.state.ball.owner ? world.state.ball.owner.team : null,
  players: world.state.players.length,
  confetti: world.state.confetti.length,
});

if (shotName) {
  // Staged scene: compose the frame, then keep it alive (crowd, confetti, idle
  // drift) without letting live play run away from the composition.
  stageShot(shotName, world);
  const animate = shotName !== 'attack';
  function frame() {
    if (animate) world.step(STEP, { moveX: 0, moveY: 0, sprint: false, pass: false, shoot: false, tackle: false, start: false, restart: false, mouseX: 0, mouseY: 0, mouseDown: false });
    renderer.draw(world.state);
    requestAnimationFrame(frame);
  }
  frame();
} else {
  let last = performance.now();
  let accumulator = 0;
  function frame(now) {
    requestAnimationFrame(frame);
    let elapsed = (now - last) / 1000;
    last = now;
    if (elapsed > 0.25) elapsed = 0.25;
    accumulator += elapsed;
    const snapshot = input.read();
    while (accumulator >= STEP) {
      const state = world.state;
      if (state.screen === SCREEN_TITLE && snapshot.start) {
        audio.unlock();
        world.start();
      } else if (state.screen === SCREEN_FULLTIME && snapshot.restart) {
        world.start();
      } else {
        world.step(STEP, snapshot);
      }
      accumulator -= STEP;
    }
    input.consume();
    renderer.draw(world.state);
    const s = world.state;
    status.textContent = `${s.screen}: Comets ${s.score[0]}, Wolves ${s.score[1]}`;
  }
  requestAnimationFrame(frame);
}
