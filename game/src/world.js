// The match itself: players, the ball, goals, the clock and the score.
// A fixed-step simulation with a seeded random source, so a match (and every
// staged screenshot of one) replays identically from the same seed.

import {
  BALL, FORMATION, GOAL_CELEBRATION_SECONDS, KICKOFF_SECONDS, MATCH_SECONDS,
  PITCH, PLAYER, TEAM_AWAY, TEAM_HOME,
} from './config.js';
import { makeRandom, range } from './random.js';
import { think } from './ai.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_GOAL = 'goal';
export const SCREEN_FULLTIME = 'fulltime';

export const STEP = 1 / 60;

const leftGoalX = () => PITCH.x;
const rightGoalX = () => PITCH.x + PITCH.width;
const goalCentreY = () => PITCH.y + PITCH.height / 2;

function makePlayer(team, slot, index, attacksRight) {
  const home = slotHome(slot, attacksRight);
  return {
    team, role: slot.role, label: slot.label, index,
    home, x: home.x, y: home.y, vx: 0, vy: 0,
    faceX: attacksRight ? 1 : -1, faceY: 0,
    stamina: 100, kickCooldown: 0, celebrate: 0,
    skin: team === 0 ? TEAM_HOME.skin[index % TEAM_HOME.skin.length] : TEAM_AWAY.skin[index % TEAM_AWAY.skin.length],
    name: NAMES[team][index],
  };
}

const NAMES = [
  ['RUIZ', 'OKAFOR', 'LINDQVIST', 'MARSH', 'VEGA', 'TANAKA'],
  ['KOVAC', 'DIABY', 'FERRO', 'STOJAN', 'RIBEIRO', 'BRUNNO'],
];

function slotHome(slot, attacksRight) {
  const fx = attacksRight ? slot.x : 1 - slot.x;
  return { x: PITCH.x + fx * PITCH.width, y: PITCH.y + slot.y * PITCH.height };
}

export function createWorld(seed = 1) {
  const rng = makeRandom(seed * 7919 + 13);
  const players = [];
  for (let i = 0; i < FORMATION.length; i += 1) players.push(makePlayer(0, FORMATION[i], i, true));
  for (let i = 0; i < FORMATION.length; i += 1) players.push(makePlayer(1, FORMATION[i], i, false));

  const state = {
    screen: SCREEN_TITLE,
    players,
    ball: { x: PITCH.x + PITCH.width / 2, y: goalCentreY(), vx: 0, vy: 0, owner: null, lastTouch: 0 },
    control: 4, // index into home players: the striker starts under the player's hand
    score: [0, 0],
    clock: 0,
    phase: 'kickoff',
    phaseTime: 0,
    lastScorer: null,
    scorerName: '',
    stats: { shots: [0, 0], possession: [0, 0] },
    ticker: 'A sold-out night under the lights — Comets in blue, Wolves in red.',
    tickerTime: 0,
    confetti: [],
    time: 0,
  };

  function kickoff(concededTeam) {
    for (const p of players) {
      p.x = p.home.x; p.y = p.home.y; p.vx = 0; p.vy = 0;
      p.stamina = Math.min(100, p.stamina + 30);
    }
    state.ball.x = PITCH.x + PITCH.width / 2;
    state.ball.y = goalCentreY();
    state.ball.vx = 0; state.ball.vy = 0;
    // The side that conceded takes the kickoff: park its midfielder on the ball.
    const taker = players[concededTeam * 6 + 3];
    taker.x = state.ball.x - (concededTeam === 0 ? 16 : -16);
    taker.y = state.ball.y;
    state.ball.owner = taker;
    state.phase = 'kickoff';
    state.phaseTime = 0;
    if (concededTeam === 0) state.control = 3;
  }

  function goalScored(scoringTeam) {
    state.score[scoringTeam] += 1;
    const scorer = state.ball.owner || state.ball.lastTouchPlayer || players[scoringTeam * 6 + 4];
    state.ball.owner = null;
    state.lastScorer = scoringTeam;
    state.scorerName = scorer.name;
    state.screen = SCREEN_GOAL;
    state.phase = 'goal';
    state.phaseTime = 0;
    for (const p of players) if (p.team === scoringTeam) p.celebrate = GOAL_CELEBRATION_SECONDS;
    for (let i = 0; i < 130; i += 1) {
      state.confetti.push({
        x: range(rng, PITCH.x, PITCH.x + PITCH.width),
        y: range(rng, PITCH.y - 30, PITCH.y + 120),
        vx: range(rng, -24, 24), vy: range(rng, 26, 92),
        rot: range(rng, 0, Math.PI), vr: range(rng, -3, 3),
        colour: ['#ffd94d', '#ffffff', scoringTeam === 0 ? '#2e7fe0' : '#d8404f', '#7be382'][i % 4],
        life: range(rng, 1.6, 3.2),
      });
    }
    state.ticker = scoringTeam === 0
      ? `GOAL! ${scorer.name} buries it — the Comets end erupts!`
      : `GOAL! ${scorer.name} strikes for the Wolves — away end in raptures!`;
    if (world.hooks.onGoal) world.hooks.onGoal(scoringTeam);
  }

  function fullTime() {
    state.screen = SCREEN_FULLTIME;
    state.phase = 'fulltime';
    if (world.hooks.onWhistle) world.hooks.onWhistle(3);
  }

  const world = {
    state,
    hooks: { onGoal: null, onWhistle: null, onKick: null },
    kickoff,
    start() {
      state.score = [0, 0];
      state.clock = 0;
      state.stats = { shots: [0, 0], possession: [0, 0] };
      for (const p of players) p.stamina = 100;
      state.screen = SCREEN_PLAY;
      kickoff(1);
      if (world.hooks.onWhistle) world.hooks.onWhistle(1);
    },
    /** Advance one fixed step. `input` drives the human-controlled home player. */
    step(dt, input) {
      state.time += dt;
      state.tickerTime += dt;
      for (const c of state.confetti) {
        c.x += c.vx * dt; c.y += c.vy * dt; c.rot += c.vr * dt; c.life -= dt;
      }
      state.confetti = state.confetti.filter((c) => c.life > 0);

      if (state.screen === SCREEN_TITLE || state.screen === SCREEN_FULLTIME) {
        idleDrift(dt);
        return;
      }
      if (state.screen === SCREEN_GOAL) {
        state.phaseTime += dt;
        // Players hold their positions — only the scorers' team bounces.
        for (const p of state.players) {
          if (p.celebrate > 0) {
            p.celebrate -= dt;
            p.y += Math.sin(state.time * 14 + p.index * 2.1) * 30 * dt;
          }
        }
        moveBall(dt, true);
        if (state.phaseTime >= GOAL_CELEBRATION_SECONDS) {
          state.screen = SCREEN_PLAY;
          kickoff(state.lastScorer === 0 ? 1 : 0);
        }
        return;
      }

      // Live play.
      state.clock += dt;
      state.stats.possession[state.ball.owner ? state.ball.owner.team : state.ball.lastTouch] += dt;
      if (state.clock >= MATCH_SECONDS) {
        state.clock = MATCH_SECONDS;
        fullTime();
        return;
      }
      if (state.phase === 'kickoff') {
        state.phaseTime += dt;
        if (state.phaseTime >= KICKOFF_SECONDS) state.phase = 'play';
      }

      think(state, input, rng, world);
      integratePlayers(dt);
      moveBall(dt, false);
      checkGoal();
      autoSwitch();
    },
  };

  function idleDrift(dt) {
    // Title and full-time screens keep the players gently alive behind the panel.
    driftPlayers(dt, 0.12);
  }

  function driftPlayers(dt, energy) {
    for (const p of state.players) {
      const dx = p.home.x - p.x;
      const dy = p.home.y - p.y;
      const d = Math.hypot(dx, dy) || 1;
      const speed = Math.min(d, 60 * energy + (p.celebrate > 0 ? 40 : 0));
      p.x += (dx / d) * speed * dt * 3;
      p.y += (dy / d) * speed * dt * 3;
      if (p.celebrate > 0) {
        p.celebrate -= dt;
        p.y += Math.sin(state.time * 14 + p.index * 2.1) * 26 * dt;
      }
    }
  }

  function integratePlayers(dt) {
    for (const p of state.players) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.x = Math.max(PITCH.x + 8, Math.min(PITCH.x + PITCH.width - 8, p.x));
      p.y = Math.max(PITCH.y + 8, Math.min(PITCH.y + PITCH.height - 8, p.y));
      if (p.kickCooldown > 0) p.kickCooldown -= dt;
      if (p.celebrate > 0) p.celebrate -= dt;
    }
    // Soft body separation so players never stack into one blob.
    const ps = state.players;
    for (let i = 0; i < ps.length; i += 1) {
      for (let j = i + 1; j < ps.length; j += 1) {
        const a = ps[i]; const b = ps[j];
        const dx = b.x - a.x; const dy = b.y - a.y;
        const d2 = dx * dx + dy * dy;
        const min = PLAYER.radius * 1.7;
        if (d2 > 0.01 && d2 < min * min) {
          const d = Math.sqrt(d2);
          const push = ((min - d) / d) * 0.5;
          a.x -= dx * push; a.y -= dy * push;
          b.x += dx * push; b.y += dy * push;
        }
      }
    }
  }

  function moveBall(dt, frozen) {
    const ball = state.ball;
    if (ball.owner) {
      const o = ball.owner;
      const tx = o.x + o.faceX * (PLAYER.radius + BALL.radius - 2);
      const ty = o.y + o.faceY * (PLAYER.radius + BALL.radius - 2);
      ball.x += (tx - ball.x) * Math.min(1, dt * 18);
      ball.y += (ty - ball.y) * Math.min(1, dt * 18);
      ball.vx = o.vx; ball.vy = o.vy;
      return;
    }
    if (frozen) return;
    ball.x += ball.vx * dt;
    ball.y += ball.vy * dt;
    const decay = Math.exp(-BALL.friction * dt * 3.2);
    ball.vx *= decay; ball.vy *= decay;
    // Touchlines: bounce back in (the game keeps flowing, arcade-style).
    if (ball.y < PITCH.y + BALL.radius) { ball.y = PITCH.y + BALL.radius; ball.vy = Math.abs(ball.vy) * 0.6; }
    if (ball.y > PITCH.y + PITCH.height - BALL.radius) { ball.y = PITCH.y + PITCH.height - BALL.radius; ball.vy = -Math.abs(ball.vy) * 0.6; }
    // Behind each goal line outside the posts: goal kick — reset to the keeper.
    if (ball.x < PITCH.x + 2 || ball.x > PITCH.x + PITCH.width - 2) {
      const inMouth = Math.abs(ball.y - goalCentreY()) <= PITCH.goalWidth / 2;
      if (!inMouth) goalKick(ball.x < PITCH.x ? 0 : 1);
    }
    // Keeper blocks: a driven shot meeting the keeper's body ricochets away
    // instead of being caught — corners and placed shots still beat him.
    const speed = Math.hypot(ball.vx, ball.vy);
    if (speed >= 300) {
      for (const gk of [state.players[0], state.players[6]]) {
        const d = Math.hypot(gk.x - ball.x, gk.y - ball.y);
        if (d < PLAYER.radius + BALL.radius + 11) {
          ball.vx = -ball.vx * 0.32;
          ball.vy = ball.vy * 0.3 + (ball.y < gk.y ? -150 : 150);
          ball.x += Math.sign(ball.x - gk.x) * 8;
          if (world.hooks.onKick) world.hooks.onKick(0.5);
          break;
        }
      }
    }
    // Loose-ball pickups: only a ball moving slowly enough to control.
    if (Math.hypot(ball.vx, ball.vy) < 300) {
      for (const p of state.players) {
        const d = Math.hypot(p.x - ball.x, p.y - ball.y);
        if (d < PLAYER.reach + BALL.radius) {
          ball.owner = p;
          ball.lastTouch = p.team;
          ball.lastTouchPlayer = p;
          break;
        }
      }
    }
  }

  function goalKick(defendingTeam) {
    const keeper = state.players[defendingTeam * 6];
    keeper.x = keeper.home.x + (defendingTeam === 0 ? 26 : -26);
    keeper.y = goalCentreY();
    state.ball.x = keeper.x + (defendingTeam === 0 ? 14 : -14);
    state.ball.y = keeper.y;
    state.ball.vx = 0; state.ball.vy = 0;
    state.ball.owner = keeper;
    state.ticker = defendingTeam === 0 ? 'Goal kick, Comets — the keeper takes his time.' : 'Goal kick, Wolves — reset and rebuild.';
  }

  function checkGoal() {
    const ball = state.ball;
    const inMouth = Math.abs(ball.y - goalCentreY()) <= PITCH.goalWidth / 2;
    if (!inMouth) return;
    if (ball.x <= PITCH.x - 4) goalScored(1);
    else if (ball.x >= PITCH.x + PITCH.width + 4) goalScored(0);
  }

  function autoSwitch() {
    // The human always steers the home player nearest the action when defending,
    // and keeps the carrier when attacking.
    const ball = state.ball;
    if (ball.owner && ball.owner.team === 0) {
      state.control = ball.owner.index;
      return;
    }
    if (ball.owner && ball.owner.team === 1) {
      let best = 1; let bestD = Infinity;
      for (let i = 1; i < 6; i += 1) {
        const p = state.players[i];
        const d = Math.hypot(p.x - ball.x, p.y - ball.y);
        if (d < bestD) { bestD = d; best = i; }
      }
      state.control = best;
    }
  }

  kickoff(1);
  state.screen = SCREEN_TITLE;
  return world;
}

/** Kick the ball from its owner (or loose) — shared by pass/shoot/clear actions. */
export function kickBall(state, player, dirX, dirY, speed, hooks) {
  const ball = state.ball;
  const len = Math.hypot(dirX, dirY) || 1;
  ball.owner = null;
  ball.x = player.x + (dirX / len) * (PLAYER.radius + BALL.radius + 1);
  ball.y = player.y + (dirY / len) * (PLAYER.radius + BALL.radius + 1);
  ball.vx = (dirX / len) * speed;
  ball.vy = (dirY / len) * speed;
  ball.lastTouch = player.team;
  ball.lastTouchPlayer = player;
  player.kickCooldown = 0.25;
  if (hooks && hooks.onKick) hooks.onKick(Math.min(1, speed / 700));
}

/** Display clock for a match second count: 00:00 → 90:00 across the match. */
export function displayClock(clockSeconds) {
  const total = Math.floor(clockSeconds * (90 / MATCH_SECONDS) * 60);
  const mm = Math.floor(total / 60);
  const ss = total % 60;
  return `${String(mm).padStart(2, '0')}:${String(ss).padStart(2, '0')}`;
}

export function goalMouth() {
  return { leftX: leftGoalX(), rightX: rightGoalX(), centreY: goalCentreY() };
}
