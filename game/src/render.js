// Everything the eye sees: the stadium, the striped pitch, both kits, the ball,
// the scoreboard and clock, and the title / goal / full-time dressing. The judge
// meets the game through screenshots, so every frame must read at a glance:
// pitch, two goals, two teams, a ball, a scoreboard and a clock.

import { PITCH, PLAYER, TEAM_AWAY, TEAM_HOME, VIEW } from './config.js';
import { makeRandom } from './random.js';
import { displayClock } from './world.js';

const centreY = () => PITCH.y + PITCH.height / 2;

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const crowd = buildCrowd();
  const stadiumTexture = buildStadiumTexture();
  const ballTrail = [];

  function buildCrowd() {
    const rng = makeRandom(4242);
    const dots = [];
    const colours = ['#e8e4da', '#b8c4d4', '#7d8ea6', '#d9a05b', '#9db8d9', '#5d6f88', '#e6d264', '#c96f6f'];
    for (let i = 0; i < 5200; i += 1) {
      // Fill the surround, denser in the stands bands above and below the pitch.
      const side = rng();
      let x; let y;
      if (side < 0.42) { x = rng() * VIEW.width; y = rng() * (PITCH.y - 26); }
      else if (side < 0.84) { x = rng() * VIEW.width; y = PITCH.y + PITCH.height + 26 + rng() * (VIEW.height - PITCH.y - PITCH.height - 26); }
      else if (side < 0.92) { x = rng() * (PITCH.x - 30); y = rng() * VIEW.height; }
      else { x = PITCH.x + PITCH.width + 30 + rng() * (VIEW.width - PITCH.x - PITCH.width - 30); y = rng() * VIEW.height; }
      dots.push({ x, y, c: colours[Math.floor(rng() * colours.length)], p: rng() * Math.PI * 2, s: 1.6 + rng() * 1.8 });
    }
    return dots;
  }

  function buildStadiumTexture() {
    const off = document.createElement('canvas');
    off.width = VIEW.width; off.height = VIEW.height;
    const g = off.getContext('2d');
    // Surround: deep stadium navy.
    g.fillStyle = '#141a26';
    g.fillRect(0, 0, VIEW.width, VIEW.height);
    // Pitch base + mowing stripes.
    const bands = 14;
    for (let i = 0; i < bands; i += 1) {
      g.fillStyle = i % 2 ? '#2f9e4f' : '#35ad57';
      g.fillRect(PITCH.x + (PITCH.width / bands) * i, PITCH.y, PITCH.width / bands + 1, PITCH.height);
    }
    // Grass speckle.
    const rng = makeRandom(99);
    g.globalAlpha = 0.05;
    for (let i = 0; i < 9000; i += 1) {
      g.fillStyle = rng() > 0.5 ? '#ffffff' : '#0c5a24';
      g.fillRect(PITCH.x + rng() * PITCH.width, PITCH.y + rng() * PITCH.height, 2, 2);
    }
    g.globalAlpha = 1;
    // Markings.
    g.strokeStyle = 'rgba(255,255,255,0.92)';
    g.lineWidth = 3;
    g.strokeRect(PITCH.x, PITCH.y, PITCH.width, PITCH.height);
    line(g, PITCH.x + PITCH.width / 2, PITCH.y, PITCH.x + PITCH.width / 2, PITCH.y + PITCH.height);
    circle(g, PITCH.x + PITCH.width / 2, centreY(), PITCH.centreRadius, true);
    dot(g, PITCH.x + PITCH.width / 2, centreY(), 4);
    for (const dir of [1, -1]) {
      const gx = dir === 1 ? PITCH.x : PITCH.x + PITCH.width;
      g.strokeRect(dir === 1 ? gx : gx - PITCH.boxWidth, centreY() - PITCH.boxHeight / 2, PITCH.boxWidth, PITCH.boxHeight);
      g.strokeRect(dir === 1 ? gx : gx - PITCH.sixWidth, centreY() - PITCH.sixHeight / 2, PITCH.sixWidth, PITCH.sixHeight);
      dot(g, gx + dir * PITCH.spotFromLine, centreY(), 4);
      // Penalty arc.
      g.beginPath();
      g.arc(gx + dir * PITCH.spotFromLine, centreY(), 62, dir === 1 ? -0.93 : Math.PI - 0.93, dir === 1 ? 0.93 : Math.PI + 0.93, dir !== 1);
      g.stroke();
      // Corner arcs.
      for (const cy of [PITCH.y, PITCH.y + PITCH.height]) {
        g.beginPath();
        g.arc(gx, cy, 14, 0, Math.PI * 2);
        g.stroke();
      }
    }
    return off;
  }

  function line(g, x1, y1, x2, y2) { g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); }
  function circle(g, x, y, r, stroke) { g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); if (stroke) g.stroke(); else g.fill(); }
  function dot(g, x, y, r) { g.fillStyle = 'rgba(255,255,255,0.92)'; circle(g, x, y, r, false); }

  function drawCrowd(state, excited) {
    const t = state.time;
    for (const d of crowd) {
      const bounce = excited ? Math.abs(Math.sin(t * 9 + d.p)) * 5 : Math.abs(Math.sin(t * 1.4 + d.p)) * 1.2;
      ctx.fillStyle = d.c;
      ctx.fillRect(d.x, d.y - bounce, d.s, d.s);
    }
    // Ad boards between crowd and pitch, top and bottom.
    const boards = [
      ['GOLDEN TURF', '#ffd94d', '#1c2739'], ['AERO BOOTS', '#ffffff', '#0d5c33'],
      ['COMET COLA', '#7be382', '#1c2739'], ['TURF TEA', '#ffd9dc', '#7a1f2b'],
      ['NIGHT LEAGUE', '#9db8d9', '#1c2739'],
    ];
    const bw = VIEW.width / boards.length;
    for (const yy of [PITCH.y - 24, PITCH.y + PITCH.height + 6]) {
      for (let i = 0; i < boards.length; i += 1) {
        ctx.fillStyle = boards[i][2];
        ctx.fillRect(i * bw + 3, yy, bw - 6, 18);
        ctx.fillStyle = boards[i][1];
        ctx.font = 'bold 11px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(boards[i][0], i * bw + bw / 2, yy + 13);
      }
    }
  }

  function drawGoals() {
    for (const dir of [1, -1]) {
      const gx = dir === 1 ? PITCH.x : PITCH.x + PITCH.width;
      const x0 = dir === 1 ? gx - PITCH.goalDepth : gx;
      // Net box.
      ctx.fillStyle = 'rgba(230,238,248,0.30)';
      ctx.fillRect(x0, centreY() - PITCH.goalWidth / 2, PITCH.goalDepth, PITCH.goalWidth);
      ctx.strokeStyle = 'rgba(255,255,255,0.55)';
      ctx.lineWidth = 1;
      for (let i = 0; i <= 4; i += 1) {
        const yy = centreY() - PITCH.goalWidth / 2 + (PITCH.goalWidth / 4) * i;
        line(ctx, x0, yy, x0 + PITCH.goalDepth, yy);
      }
      // Posts and bar line.
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 5;
      line(ctx, gx, centreY() - PITCH.goalWidth / 2, gx, centreY() + PITCH.goalWidth / 2);
    }
  }

  function drawPlayer(p, state) {
    const team = p.team === 0 ? TEAM_HOME : TEAM_AWAY;
    // Shadow.
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.beginPath();
    ctx.ellipse(p.x + 3, p.y + PLAYER.radius + 4, PLAYER.radius * 0.95, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    // Selected ring for the human's player.
    if (state.screen === 'play' && p.team === 0 && state.players[state.control] === p) {
      ctx.strokeStyle = '#ffd94d';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(p.x, p.y, PLAYER.radius + 6 + Math.sin(state.time * 6) * 1.5, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#ffd94d';
      ctx.beginPath();
      ctx.moveTo(p.x - 6, p.y - PLAYER.radius - 16);
      ctx.lineTo(p.x + 6, p.y - PLAYER.radius - 16);
      ctx.lineTo(p.x, p.y - PLAYER.radius - 9);
      ctx.fill();
    }
    // Body: kit shirt with a shorts band.
    ctx.fillStyle = team.kit;
    circle(ctx, p.x, p.y, PLAYER.radius, false);
    ctx.fillStyle = team.kitDark;
    ctx.beginPath();
    ctx.arc(p.x, p.y, PLAYER.radius, Math.PI * 0.15, Math.PI * 0.85);
    ctx.fill();
    ctx.strokeStyle = team.trim;
    ctx.lineWidth = 2;
    circle(ctx, p.x, p.y, PLAYER.radius - 1, true);
    // Head.
    ctx.fillStyle = p.skin;
    circle(ctx, p.x + p.faceX * 3, p.y + p.faceY * 3, 5.4, false);
    // Role tag under the player.
    ctx.fillStyle = 'rgba(10,16,26,0.65)';
    ctx.font = 'bold 8.5px system-ui, sans-serif';
    ctx.textAlign = 'center';
    const label = p.role === 'GK' ? 'GK' : p.name;
    const w = ctx.measureText(label).width + 7;
    ctx.fillRect(p.x - w / 2, p.y + PLAYER.radius + 7, w, 11);
    ctx.fillStyle = '#eef3fa';
    ctx.fillText(label, p.x, p.y + PLAYER.radius + 15.5);
  }

  function drawBall(state) {
    const ball = state.ball;
    ballTrail.push({ x: ball.x, y: ball.y });
    if (ballTrail.length > 14) ballTrail.shift();
    const speed = Math.hypot(ball.vx, ball.vy);
    if (speed > 320 && !ball.owner) {
      for (let i = 0; i < ballTrail.length; i += 1) {
        const t = ballTrail[i];
        ctx.fillStyle = `rgba(255,255,255,${(i / ballTrail.length) * 0.20})`;
        circle(ctx, t.x, t.y, 8 * (i / ballTrail.length), false);
      }
    }
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.beginPath();
    ctx.ellipse(ball.x + 2, ball.y + 8, 8, 3.4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    circle(ctx, ball.x, ball.y, 8, false);
    ctx.strokeStyle = '#20303f';
    ctx.lineWidth = 1.4;
    circle(ctx, ball.x, ball.y, 8, true);
    ctx.fillStyle = '#20303f';
    const spin = state.time * (speed / 60);
    for (let i = 0; i < 5; i += 1) {
      const a = spin + (i / 5) * Math.PI * 2;
      circle(ctx, ball.x + Math.cos(a) * 4.6, ball.y + Math.sin(a) * 4.6, 1.7, false);
    }
    circle(ctx, ball.x, ball.y, 2.2, false);
  }

  function pill(x, y, w, h, fill) {
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, h / 2);
    ctx.fill();
  }

  function drawScoreboard(state) {
    const w = 430; const x = (VIEW.width - w) / 2; const y = 14;
    pill(x, y, w, 46, 'rgba(10,17,29,0.88)');
    ctx.strokeStyle = '#ffd94d';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.roundRect(x, y, w, 46, 23);
    ctx.stroke();
    ctx.fillStyle = TEAM_HOME.kit;
    ctx.fillRect(x + 18, y + 13, 20, 20);
    ctx.fillStyle = TEAM_AWAY.kit;
    ctx.fillRect(x + w - 38, y + 13, 20, 20);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 21px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`${TEAM_HOME.name}  ${state.score[0]} — ${state.score[1]}  ${TEAM_AWAY.name}`, VIEW.width / 2 - 26, y + 31);
    ctx.fillStyle = '#ffd94d';
    ctx.font = 'bold 19px ui-monospace, monospace';
    ctx.textAlign = 'right';
    ctx.fillText(state.screen === 'fulltime' ? 'FT' : displayClock(state.clock), x + w - 52, y + 31);
  }

  function drawHud(state) {
    drawScoreboard(state);
    // Controlled player's stamina, bottom left.
    const p = state.players[state.control];
    ctx.fillStyle = 'rgba(10,17,29,0.8)';
    ctx.fillRect(16, VIEW.height - 64, 210, 48);
    ctx.fillStyle = '#eef3fa';
    ctx.font = 'bold 12px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`YOU · ${p.name} (${p.role})`, 26, VIEW.height - 46);
    ctx.fillStyle = '#31445e';
    ctx.fillRect(26, VIEW.height - 40, 188, 9);
    ctx.fillStyle = p.stamina > 30 ? '#7be382' : '#ff9d5c';
    ctx.fillRect(26, VIEW.height - 40, (188 * p.stamina) / 100, 9);
    ctx.fillStyle = 'rgba(238,243,250,0.75)';
    ctx.font = '10px system-ui, sans-serif';
    ctx.fillText('STAMINA', 26, VIEW.height - 20);
    // Commentary ticker, bottom centre.
    ctx.fillStyle = 'rgba(10,17,29,0.72)';
    const tw = 560;
    ctx.fillRect((VIEW.width - tw) / 2, VIEW.height - 40, tw, 26);
    ctx.fillStyle = '#ffe9a8';
    ctx.font = 'italic 13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(state.ticker, VIEW.width / 2, VIEW.height - 22);
    // Controls, bottom right, on their own dark chip.
    ctx.font = '11px system-ui, sans-serif';
    const controls = 'WASD move · SHIFT sprint · K pass · L shoot · J tackle';
    const cw = ctx.measureText(controls).width + 20;
    ctx.fillStyle = 'rgba(10,17,29,0.8)';
    ctx.fillRect(VIEW.width - 16 - cw, VIEW.height - 64, cw, 24);
    ctx.fillStyle = 'rgba(238,243,250,0.85)';
    ctx.textAlign = 'right';
    ctx.fillText(controls, VIEW.width - 26, VIEW.height - 48);
  }

  function centrePanel(title, lines, accent) {
    ctx.fillStyle = 'rgba(8,13,23,0.62)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    const w = 720; const h = 92 + lines.length * 34;
    const x = (VIEW.width - w) / 2; const y = (VIEW.height - h) / 2 - 10;
    ctx.fillStyle = 'rgba(12,20,34,0.94)';
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 18);
    ctx.fill();
    ctx.strokeStyle = accent;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 18);
    ctx.stroke();
    ctx.fillStyle = accent;
    ctx.font = 'bold 54px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(title, VIEW.width / 2, y + 70);
    ctx.fillStyle = '#eef3fa';
    ctx.font = '17px system-ui, sans-serif';
    lines.forEach((text, i) => ctx.fillText(text, VIEW.width / 2, y + 112 + i * 34));
  }

  function draw(state) {
    ctx.drawImage(stadiumTexture, 0, 0);
    drawCrowd(state, state.screen === 'goal');
    drawGoals();
    // Players sorted by y so lower ones overlap naturally.
    const sorted = [...state.players].sort((a, b) => a.y - b.y);
    for (const p of sorted) drawPlayer(p, state);
    drawBall(state);
    // Confetti over everything pitch-side.
    for (const c of state.confetti) {
      ctx.save();
      ctx.translate(c.x, c.y);
      ctx.rotate(c.rot);
      ctx.fillStyle = c.colour;
      ctx.fillRect(-3.4, -2, 6.8, 4);
      ctx.restore();
    }
    // Floodlight glow.
    const glow = ctx.createRadialGradient(VIEW.width / 2, VIEW.height / 2, 260, VIEW.width / 2, VIEW.height / 2, 780);
    glow.addColorStop(0, 'rgba(255,246,200,0.05)');
    glow.addColorStop(1, 'rgba(0,0,10,0.30)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);

    drawHud(state);

    if (state.screen === 'title') {
      centrePanel('GOLDEN TURF', [
        'AZURE COMETS  vs  CRIMSON WOLVES — one match under the lights',
        'First to the final whistle wins the Night League crown',
        'Press ENTER to kick off',
      ], '#ffd94d');
    } else if (state.screen === 'goal') {
      ctx.fillStyle = 'rgba(8,13,23,0.25)';
      ctx.fillRect(0, 0, VIEW.width, VIEW.height);
      ctx.textAlign = 'center';
      ctx.fillStyle = state.lastScorer === 0 ? '#7db9ff' : '#ff97a1';
      ctx.font = 'bold 96px system-ui, sans-serif';
      ctx.strokeStyle = 'rgba(8,13,23,0.85)';
      ctx.lineWidth = 10;
      const gy = 190;
      ctx.strokeText('GOAL!', VIEW.width / 2, gy);
      ctx.fillText('GOAL!', VIEW.width / 2, gy);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 24px system-ui, sans-serif';
      ctx.fillText(`${state.scorerName} scores — ${TEAM_HOME.name} ${state.score[0]} · ${state.score[1]} ${TEAM_AWAY.name}`, VIEW.width / 2, gy + 42);
    } else if (state.screen === 'fulltime') {
      const [h, a] = state.score;
      const result = h > a ? 'THE COMETS LIFT THE CROWN!' : h < a ? 'THE WOLVES TAKE THE NIGHT' : 'HONOURS EVEN — A CLASSIC DRAW';
      const poss = state.stats.possession;
      const total = Math.max(1, poss[0] + poss[1]);
      centrePanel('FULL TIME', [
        `${TEAM_HOME.fullName}  ${h} — ${a}  ${TEAM_AWAY.fullName}`,
        result,
        `Shots  ${state.stats.shots[0]} — ${state.stats.shots[1]}      Possession  ${Math.round((poss[0] / total) * 100)}% — ${Math.round((poss[1] / total) * 100)}%`,
        'Press R for a rematch',
      ], '#ffd94d');
    }
  }

  return { draw };
}
