// Staged screenshot scenes behind ?shot=kickoff|attack|goal|final.
// Each scene builds a real match state — the goal scene plays an actual shot
// through the real rules until the goal fires — so every screenshot is an
// honest render of the game's own code, and the same seed gives the same frame.

import { MATCH_SECONDS, PITCH } from './config.js';
import { idleInput } from './input.js';
import { SCREEN_FULLTIME, SCREEN_GOAL, SCREEN_TITLE, STEP, kickBall } from './world.js';

function setClockDisplay(state, minutes) {
  state.clock = (minutes / 90) * MATCH_SECONDS;
}

function place(state, team, index, fx, fy) {
  const p = state.players[team * 6 + index];
  p.x = PITCH.x + fx * PITCH.width;
  p.y = PITCH.y + fy * PITCH.height;
  p.vx = 0; p.vy = 0;
  return p;
}

/** Cover: the two teams lined up for kickoff under the title card. */
function stageKickoff(world) {
  world.start();
  world.state.screen = SCREEN_TITLE;
  world.state.ticker = 'A sold-out night under the lights — Comets in blue, Wolves in red.';
}

/** Attack: the Comets striker drives at the Wolves box, 1–0 up, 37 minutes in. */
function stageAttack(world) {
  world.start();
  const state = world.state;
  state.score = [1, 0];
  setClockDisplay(state, 37.4);
  state.stats.shots = [4, 2];
  const striker = place(state, 0, 4, 0.66, 0.40);
  striker.faceX = 1; striker.faceY = 0.1;
  state.ball.owner = striker;
  state.ball.lastTouch = 0;
  state.ball.lastTouchPlayer = striker;
  state.control = 4;
  place(state, 0, 5, 0.78, 0.66); // winger sprinting beyond him
  place(state, 0, 3, 0.52, 0.52); // engine trailing the move
  place(state, 1, 1, 0.80, 0.30); // Wolves backs closing in
  place(state, 1, 2, 0.84, 0.62);
  place(state, 1, 0, 0.955, 0.50); // keeper on his line
  state.ticker = 'VEGA drives at the box — the Wolves back line is scrambling!';
  // Play it forward a breath so everyone is mid-stride, ball at the striker's feet.
  const input = { ...idleInput(), moveX: 1, moveY: -0.15, sprint: true };
  for (let i = 0; i < 34; i += 1) world.step(STEP, input);
  state.screen = 'play';
}

/** Goal: a real shot, struck through the real rules — captured mid-celebration. */
function stageGoal(world) {
  world.start();
  const state = world.state;
  state.score = [1, 0];
  setClockDisplay(state, 67.2);
  state.stats.shots = [7, 3];
  const striker = place(state, 0, 4, 0.885, 0.47);
  const keeper = place(state, 1, 0, 0.962, 0.36);
  keeper.faceX = -1;
  place(state, 1, 1, 0.87, 0.24);
  place(state, 1, 2, 0.88, 0.70);
  place(state, 0, 5, 0.80, 0.68);
  state.ball.owner = striker;
  state.ball.lastTouch = 0;
  state.ball.lastTouchPlayer = striker;
  state.ball.x = striker.x + 20;
  state.ball.y = striker.y;
  state.ticker = 'VEGA cuts inside…';
  // Strike it: hard, across the keeper, into the far corner of the Wolves goal.
  const goalX = PITCH.x + PITCH.width;
  const goalY = PITCH.y + PITCH.height / 2 + 58;
  kickBall(state, striker, goalX - striker.x, goalY - striker.y, 880, null);
  state.stats.shots[0] += 1;
  let guard = 0;
  while (state.screen !== SCREEN_GOAL && guard < 240) {
    world.step(STEP, idleInput());
    guard += 1;
  }
  // Half a second into the celebration: confetti falling, scorers bouncing.
  for (let i = 0; i < 30; i += 1) world.step(STEP, idleInput());
}

/** Full time: 3–1, the crown decided, the stats panel over the pitch. */
function stageFinal(world) {
  world.start();
  const state = world.state;
  state.score = [3, 1];
  state.stats.shots = [11, 6];
  state.stats.possession = [104, 76];
  state.clock = MATCH_SECONDS - 0.02;
  world.step(STEP, idleInput()); // the whistle blows inside this step
  state.screen = SCREEN_FULLTIME;
}

/** Set `world` to the named scene; unknown names give the kickoff cover. */
export function stageShot(name, world) {
  if (name === 'attack') stageAttack(world);
  else if (name === 'goal') stageGoal(world);
  else if (name === 'final') stageFinal(world);
  else stageKickoff(world);
  return world.state.screen;
}
