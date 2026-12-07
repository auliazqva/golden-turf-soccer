// Brains for everyone the human is not steering: teammates making runs, the
// Wolves pressing and passing, and both goalkeepers guarding their line.
// Shape first, chase second — teams hold a formation that slides with the ball,
// so the game reads as football, not as twelve magnets on one ball.

import { BALL, PITCH, PLAYER } from './config.js';
import { kickBall } from './world.js';

const centreY = () => PITCH.y + PITCH.height / 2;
const goalX = (team) => (team === 0 ? PITCH.x : PITCH.x + PITCH.width);
const attackGoalX = (team) => (team === 0 ? PITCH.x + PITCH.width : PITCH.x);

function moveToward(p, tx, ty, dt, speedCap, sprinting) {
  const dx = tx - p.x;
  const dy = ty - p.y;
  const d = Math.hypot(dx, dy);
  const top = (sprinting && p.stamina > 12 ? PLAYER.sprintSpeed : PLAYER.walkSpeed) * speedCap;
  if (d < 3) {
    p.vx *= 0.7; p.vy *= 0.7;
    return;
  }
  const speed = Math.min(top, d * 6);
  p.vx = (dx / d) * speed;
  p.vy = (dy / d) * speed;
  p.faceX = dx / d; p.faceY = dy / d;
  if (sprinting && speed > PLAYER.walkSpeed) p.stamina = Math.max(0, p.stamina - 26 * dt * 0.4);
}

function shapeTarget(state, p) {
  // Formation home, slid toward the ball and stretched toward the attack.
  const ball = state.ball;
  const attackShift = (ball.x - (PITCH.x + PITCH.width / 2)) / PITCH.width;
  const dir = p.team === 0 ? 1 : -1;
  const hasBall = ball.owner && ball.owner.team === p.team;
  const stretch = hasBall ? 0.10 : -0.05;
  return {
    x: p.home.x + attackShift * 130 * (p.role === 'GK' ? 0.12 : 1) + dir * stretch * PITCH.width * (p.role === 'FW' ? 1 : 0.4),
    y: p.home.y + (ball.y - centreY()) * (p.role === 'GK' ? 0.25 : 0.34),
  };
}

function nearestOpponent(state, p) {
  let best = null; let bestD = Infinity;
  for (const q of state.players) {
    if (q.team === p.team) continue;
    const d = Math.hypot(q.x - p.x, q.y - p.y);
    if (d < bestD) { bestD = d; best = q; }
  }
  return best;
}

function keeperThink(state, p, dt) {
  const ball = state.ball;
  const gx = goalX(p.team);
  const dir = p.team === 0 ? 1 : -1;
  // On the ball: carry it out and launch a pass to the far midfielder.
  if (ball.owner === p) {
    p.kickTimer = (p.kickTimer || 0) + dt;
    moveToward(p, gx + dir * 40, centreY() + (p.index % 2 ? 30 : -30), dt, 0.7, false);
    if (p.kickTimer > 0.9) {
      p.kickTimer = 0;
      const mates = state.players.filter((q) => q.team === p.team && q.role !== 'GK');
      const target = mates.reduce((a, b) => (Math.abs(b.x - (PITCH.x + PITCH.width / 2)) < Math.abs(a.x - (PITCH.x + PITCH.width / 2)) ? b : a));
      kickBall(state, p, target.x - p.x, target.y - p.y, 560, null);
    }
    return;
  }
  // A carrier right on top of the goal: step out a few paces and claim him —
  // but never chase him across the box and leave the goal empty.
  if (ball.owner && ball.owner.team !== p.team) {
    const d = Math.hypot(ball.owner.x - p.x, ball.owner.y - p.y);
    if (d < 130) {
      moveToward(p, ball.owner.x, ball.owner.y, dt, 1.25, true);
      if (d < 42 && p.kickCooldown <= 0) {
        ball.owner = p;
        ball.lastTouch = p.team;
        ball.lastTouchPlayer = p;
        p.kickCooldown = 0.4;
      }
      return;
    }
  }
  // Guard: stay on a short arc, track the ball's line, dive at close shots.
  const shotComing = !ball.owner && ball.lastTouch !== p.team
    && ((p.team === 0 && ball.vx < -260) || (p.team === 1 && ball.vx > 260))
    && Math.abs(ball.x - gx) < 260;
  const targetY = shotComing
    ? ball.y + ball.vy * (Math.abs(ball.x - gx) / Math.max(60, Math.abs(ball.vx)))
    : centreY() + (ball.y - centreY()) * 0.68;
  const targetX = gx + dir * 20;
  moveToward(p, targetX, Math.max(PITCH.y + PITCH.height / 2 - 74, Math.min(PITCH.y + PITCH.height / 2 + 74, targetY)), dt, shotComing ? 1.9 : 1.0, shotComing);
  p.faceX = dir; p.faceY = 0;
}

function carrierThink(state, p, dt, rng, hooks, isHumanTeam) {
  const gx = attackGoalX(p.team);
  const dir = p.team === 0 ? 1 : -1;
  const distGoal = Math.abs(gx - p.x);
  const pressure = nearestOpponent(state, p);
  const pressureD = pressure ? Math.hypot(pressure.x - p.x, pressure.y - p.y) : Infinity;

  // Shoot when in range and the lane is not hopeless — placed toward a corner.
  if (distGoal < 240 && p.kickCooldown <= 0 && rng() < 0.55) {
    const aimY = centreY() + (rng() < 0.5 ? -1 : 1) * (30 + rng() * 26);
    state.stats.shots[p.team] += 1;
    kickBall(state, p, gx - p.x, aimY - p.y, BALL.shotSpeed * (0.82 + rng() * 0.25), hooks);
    state.ticker = p.team === 0 ? `${p.name} lets fly!` : `${p.name} shoots from distance!`;
    return;
  }
  // Pass under pressure, or to keep a move flowing.
  if (p.kickCooldown <= 0 && (pressureD < 54 || rng() < 0.012)) {
    const mates = state.players.filter((q) => q.team === p.team && q !== p && q.role !== 'GK');
    let best = null; let bestScore = -Infinity;
    for (const m of mates) {
      const forward = (m.x - p.x) * dir;
      const lane = nearestOpponent(state, m);
      const laneD = lane ? Math.hypot(lane.x - m.x, lane.y - m.y) : 120;
      const score = forward * 1.4 + laneD - Math.hypot(m.x - p.x, m.y - p.y) * 0.4;
      if (score > bestScore) { bestScore = score; best = m; }
    }
    if (best && bestScore > -30) {
      const lead = 0.32;
      kickBall(state, p, best.x + best.vx * lead - p.x, best.y + best.vy * lead - p.y, BALL.passSpeed, hooks);
      return;
    }
  }
  // Dribble: at the goal, weaving away from the nearest marker.
  let tx = gx;
  let ty = centreY() + Math.sin(state.time * 1.3 + p.index) * 60;
  if (pressure && pressureD < 90) {
    ty = p.y + (p.y < pressure.y ? -70 : 70);
    tx = p.x + dir * 120;
  }
  const sprint = distGoal > 200 || pressureD < 80;
  moveToward(p, tx, ty, dt, 0.9, sprint); // carrying the ball costs a step of pace
  p.stamina = Math.max(0, p.stamina - (sprint ? 9 : 2) * dt);
}

function chaserThink(state, p, dt, hooks) {
  const ball = state.ball;
  moveToward(p, ball.x, ball.y, dt, 1.12, true);
  // Tackle: a clean steal when arriving at the carrier's feet.
  const carrier = ball.owner;
  if (carrier && carrier.team !== p.team && p.kickCooldown <= 0) {
    const d = Math.hypot(carrier.x - p.x, carrier.y - p.y);
    if (d < PLAYER.reach + 12) {
      ball.owner = p;
      ball.lastTouch = p.team;
      ball.lastTouchPlayer = p;
      p.kickCooldown = 0.3;
      if (hooks && hooks.onKick) hooks.onKick(0.4);
    }
  }
}

function humanPlayerThink(state, p, input, dt, hooks) {
  const ball = state.ball;
  const mag = Math.hypot(input.moveX, input.moveY);
  if (mag > 0) {
    const sprint = input.sprint && p.stamina > 4;
    const carrying = ball.owner === p ? 0.9 : 1; // the ball costs a step of pace
    const top = (sprint ? PLAYER.sprintSpeed : PLAYER.walkSpeed) * carrying;
    p.vx = (input.moveX / mag) * top;
    p.vy = (input.moveY / mag) * top;
    p.faceX = input.moveX / mag; p.faceY = input.moveY / mag;
    if (sprint) p.stamina = Math.max(0, p.stamina - 26 * dt);
  } else {
    p.vx *= 0.6; p.vy *= 0.6;
  }
  if (p.stamina < 100 && !input.sprint) p.stamina = Math.min(100, p.stamina + 13 * dt);

  if (ball.owner === p && p.kickCooldown <= 0) {
    if (input.pass) {
      // Best teammate in the facing cone (or toward the mouse).
      const useMouse = input.mouseDown || input.shoot;
      const aimX = useMouse ? input.mouseX - p.x : p.faceX;
      const aimY = useMouse ? input.mouseY - p.y : p.faceY;
      const mates = state.players.filter((q) => q.team === 0 && q !== p && q.role !== 'GK');
      let best = null; let bestScore = -Infinity;
      for (const m of mates) {
        const dx = m.x - p.x; const dy = m.y - p.y;
        const d = Math.hypot(dx, dy) || 1;
        const aimLen = Math.hypot(aimX, aimY) || 1;
        const cone = (dx / d) * (aimX / aimLen) + (dy / d) * (aimY / aimLen);
        const score = cone * 300 - d * 0.35 + (m.x - p.x) * 0.5;
        if (score > bestScore) { bestScore = score; best = m; }
      }
      if (best) kickBall(state, p, best.x + best.vx * 0.3 - p.x, best.y + best.vy * 0.3 - p.y, BALL.passSpeed, hooks);
    } else if (input.shoot) {
      state.stats.shots[0] += 1;
      const gx = PITCH.x + PITCH.width;
      const useMouse = input.mouseDown;
      const tx = useMouse ? input.mouseX : gx;
      const ty = useMouse ? input.mouseY : centreY() + (p.y < centreY() ? 34 : -34);
      kickBall(state, p, tx - p.x, ty - p.y, BALL.shotSpeed, hooks);
      state.ticker = `${p.name} shoots! The crowd holds its breath…`;
    }
  } else if (!ball.owner || ball.owner.team === 1) {
    if (input.tackle && p.kickCooldown <= 0 && ball.owner) {
      const carrier = ball.owner;
      const d = Math.hypot(carrier.x - p.x, carrier.y - p.y);
      if (d < PLAYER.reach + 10) {
        ball.owner = p;
        ball.lastTouch = 0;
        ball.lastTouchPlayer = p;
        p.kickCooldown = 0.3;
      }
    }
  }
}

/** Run every brain for one step. `input` is the human snapshot for the controlled Comets player. */
export function think(state, input, rng, world) {
  const dt = 1 / 60;
  const ball = state.ball;
  const hooks = world.hooks;
  const controlled = state.players[state.control];

  for (const p of state.players) {
    if (p.role === 'GK') { keeperThink(state, p, dt); continue; }
    if (ball.owner === p) {
      if (p === controlled) humanPlayerThink(state, p, input, dt, hooks);
      else carrierThink(state, p, dt, rng, hooks, p.team === 0);
      continue;
    }
    if (p === controlled) { humanPlayerThink(state, p, input, dt, hooks); continue; }
    // Off the ball: the two nearest players of the defending team press; everyone
    // else holds shape. The ball's own team sends one support runner ahead.
    const mates = state.players.filter((q) => q.team === p.team && q.role !== 'GK');
    const byDist = [...mates].sort((a, b) => Math.hypot(a.x - ball.x, a.y - ball.y) - Math.hypot(b.x - ball.x, b.y - ball.y));
    const pressRank = byDist.indexOf(p);
    const defending = !ball.owner || ball.owner.team !== p.team;
    if (defending && pressRank === 0 && state.phase === 'play') { chaserThink(state, p, dt, hooks); continue; }
    if (defending && pressRank === 1 && Math.hypot(ball.x - p.x, ball.y - p.y) < 240) {
      const carrier = ball.owner;
      if (carrier && Math.hypot(carrier.x - p.x, carrier.y - p.y) < 120) {
        // Close enough to matter: challenge the carrier as a second presser.
        chaserThink(state, p, dt, hooks);
      } else {
        // Otherwise cut the passing lane halfway to the ball.
        moveToward(p, (p.x + ball.x) / 2 + (ball.x - p.x) * 0.2, (p.y + ball.y) / 2, dt, 0.9, false);
      }
      continue;
    }
    const target = shapeTarget(state, p);
    moveToward(p, target.x, target.y, dt, 0.92, false);
    if (ball.owner && ball.owner.team === p.team && p.role === 'FW') {
      // Support run: burst beyond the carrier toward the far post lane.
      const dir = p.team === 0 ? 1 : -1;
      moveToward(p, ball.x + dir * 170, p.home.y + (ball.y - centreY()) * 0.2, dt, 0.95, true);
    }
    // Face the ball when holding shape.
    const dx = ball.x - p.x; const dy = ball.y - p.y;
    const d = Math.hypot(dx, dy) || 1;
    p.faceX = dx / d; p.faceY = dy / d;
    if (p.stamina < 100) p.stamina = Math.min(100, p.stamina + 11 * dt);
  }
}
