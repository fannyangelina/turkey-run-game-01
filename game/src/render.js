// render.js — one job: everything the player sees. All drawing is vector
// art on the canvas (no image files). The game state is passed in; this
// file never mutates it.

import { VIEW_W, VIEW_H, WALL_T, PALETTE, PLAYER, FARMER, DOG } from './config.js';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function heart(ctx, x, y, s, fill) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.beginPath();
  ctx.moveTo(0, 4);
  ctx.bezierCurveTo(-8, -4, -4, -10, 0, -5);
  ctx.bezierCurveTo(4, -10, 8, -4, 0, 4);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.restore();
}

function cornIcon(ctx, x, y, s) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.fillStyle = '#2f7a1e';
  ctx.beginPath();
  ctx.moveTo(0, 10);
  ctx.quadraticCurveTo(-8, 2, -4, -8);
  ctx.quadraticCurveTo(0, -4, 4, -8);
  ctx.quadraticCurveTo(8, 2, 0, 10);
  ctx.fill();
  ctx.fillStyle = PALETTE.corn;
  ctx.beginPath();
  ctx.ellipse(0, -2, 6, 9, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = PALETTE.cornDark;
  ctx.lineWidth = 1;
  for (let i = -1; i <= 1; i++) {
    ctx.beginPath();
    ctx.moveTo(i * 3, -10);
    ctx.lineTo(i * 3, 6);
    ctx.stroke();
  }
  ctx.restore();
}

// ---------- background ----------

export function drawBackground(ctx, stageIndex, world, time) {
  if (stageIndex === 2) {
    // Kitchen: checkerboard tile floor.
    const ts = 64;
    for (let y = 0; y < VIEW_H / ts; y++) {
      for (let x = 0; x < VIEW_W / ts; x++) {
        ctx.fillStyle = (x + y) % 2 === 0 ? PALETTE.tile : PALETTE.tileDark;
        ctx.fillRect(x * ts, y * ts, ts, ts);
      }
    }
  } else if (stageIndex === 1) {
    // Barn: wooden floor planks.
    ctx.fillStyle = '#b98d5f';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.strokeStyle = '#a67c4e';
    ctx.lineWidth = 2;
    for (let y = 40; y < VIEW_H; y += 72) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(VIEW_W, y);
      ctx.stroke();
    }
  } else {
    // Farmyard: grass with a dirt patch in the middle.
    ctx.fillStyle = PALETTE.grassLight;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.fillStyle = PALETTE.grassDark;
    for (let i = 0; i < 40; i++) {
      const gx = ((i * 173) % VIEW_W) + 20;
      const gy = ((i * 97) % VIEW_H) + 20;
      ctx.beginPath();
      ctx.ellipse(gx, gy, 26, 10, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = PALETTE.dirt;
    ctx.beginPath();
    ctx.ellipse(640, 380, 300, 190, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Walls: outer fence + inner blocks.
  for (const w of world.walls) {
    const outer = w.y === 0 || w.y + w.h === VIEW_H || w.x === 0 || w.x + w.w === VIEW_W;
    ctx.fillStyle = outer ? PALETTE.fence : PALETTE.barnRed;
    ctx.fillRect(w.x, w.y, w.w, w.h);
    ctx.fillStyle = outer ? PALETTE.fenceDark : PALETTE.barnDark;
    if (w.w >= w.h) ctx.fillRect(w.x, w.y + w.h - 6, w.w, 6);
    else ctx.fillRect(w.x + w.w - 6, w.y, 6, w.h);
  }

  // Haystacks.
  for (const h of world.hay) {
    ctx.fillStyle = PALETTE.hayDark;
    ctx.beginPath();
    ctx.arc(h.x, h.y, h.r + 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.hay;
    ctx.beginPath();
    ctx.arc(h.x, h.y, h.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = PALETTE.hayDark;
    ctx.lineWidth = 2;
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2 + 0.4;
      ctx.beginPath();
      ctx.moveTo(h.x + Math.cos(a) * 8, h.y + Math.sin(a) * 8);
      ctx.lineTo(h.x + Math.cos(a) * (h.r - 6), h.y + Math.sin(a) * (h.r - 6));
      ctx.stroke();
    }
  }

  // Oven (kitchen).
  if (world.oven) {
    const o = world.oven;
    const glow = 0.5 + 0.5 * Math.sin(time * 5);
    ctx.fillStyle = PALETTE.oven;
    rr(ctx, o.x, o.y, o.w, o.h, 10);
    ctx.fill();
    ctx.fillStyle = `rgba(255, 90, 42, ${0.55 + 0.35 * glow})`;
    rr(ctx, o.x + 16, o.y + 16, o.w - 32, o.h - 32, 8);
    ctx.fill();
    ctx.strokeStyle = '#22222a';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(o.x + 16, o.y + o.h / 2);
    ctx.lineTo(o.x + o.w - 16, o.y + o.h / 2);
    ctx.stroke();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 20px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('OVEN', o.x + o.w / 2, o.y + o.h / 2 - 12);
  }

  // Knife rail.
  if (world.knife) {
    const k = world.knife;
    ctx.strokeStyle = '#8a8a95';
    ctx.lineWidth = 4;
    ctx.setLineDash([10, 8]);
    ctx.beginPath();
    ctx.moveTo(k.from.x, k.from.y);
    ctx.lineTo(k.to.x, k.to.y);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // Corn.
  for (const c of world.corn) {
    if (c.taken) continue;
    const bob = Math.sin(time * 3 + c.x) * 2;
    cornIcon(ctx, c.x, c.y + bob, 1.6);
  }

  // Gate: a wooden gate in the fence; glows when open.
  const g = world.gate;
  ctx.fillStyle = g.open ? PALETTE.gateGlow : PALETTE.gate;
  rr(ctx, g.x - 4, g.y - 6, g.w + 8, g.h + 12, 6);
  ctx.fill();
  ctx.strokeStyle = '#4a2c10';
  ctx.lineWidth = 3;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.moveTo(g.x, g.y + 12 + i * 28);
    ctx.lineTo(g.x + g.w, g.y + 12 + i * 28);
    ctx.stroke();
  }
  if (g.open) {
    ctx.fillStyle = '#fff8d0';
    ctx.font = 'bold 15px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('EXIT', g.x + g.w / 2, g.y - 12);
  }
}

// ---------- actors ----------

export function drawTurkey(ctx, t, time) {
  ctx.save();
  ctx.translate(t.x, t.y);
  const blink = t.invuln > 0 && Math.floor(time * 12) % 2 === 0;
  if (blink) ctx.globalAlpha = 0.35;
  ctx.rotate(t.facing);
  const waddle = t.moving ? Math.sin(t.stepPhase) * 0.08 : 0;
  ctx.rotate(waddle);

  // Tail fan (behind).
  for (let i = -2; i <= 2; i++) {
    ctx.save();
    ctx.rotate(Math.PI + i * 0.32);
    ctx.fillStyle = i % 2 === 0 ? '#8a5a2b' : '#a06a33';
    ctx.beginPath();
    ctx.ellipse(-26, 0, 20, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#5a3a1a';
    ctx.beginPath();
    ctx.arc(-42, 0, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  // Feet.
  ctx.fillStyle = '#ff9d2e';
  const step = t.moving ? Math.sin(t.stepPhase) * 5 : 0;
  ctx.fillRect(2, -12 + step, 12, 5);
  ctx.fillRect(2, 7 - step, 12, 5);
  // Body.
  ctx.fillStyle = '#7a4a21';
  ctx.beginPath();
  ctx.ellipse(0, 0, 22, 17, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#3a2410';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#96602e';
  ctx.beginPath();
  ctx.ellipse(-2, -3, 16, 11, 0, 0, Math.PI * 2);
  ctx.fill();
  // Wing.
  ctx.fillStyle = '#5f3a18';
  ctx.beginPath();
  ctx.ellipse(-4, 4, 12, 7, 0.4, 0, Math.PI * 2);
  ctx.fill();
  // Head.
  ctx.fillStyle = '#8a5a2b';
  ctx.beginPath();
  ctx.arc(20, 0, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#3a2410';
  ctx.lineWidth = 2;
  ctx.stroke();
  // Beak.
  ctx.fillStyle = '#ff9d2e';
  ctx.beginPath();
  ctx.moveTo(28, -3);
  ctx.lineTo(40, 1);
  ctx.lineTo(28, 5);
  ctx.closePath();
  ctx.fill();
  // Wattle.
  ctx.fillStyle = '#e33';
  ctx.beginPath();
  ctx.arc(27, 7, 4, 0, Math.PI * 2);
  ctx.fill();
  // Eye.
  ctx.fillStyle = '#111';
  ctx.beginPath();
  ctx.arc(23, -3, 2.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Hidden marker: a little hay tuft above the turkey.
  if (t.hidden) {
    ctx.fillStyle = PALETTE.hay;
    ctx.font = 'bold 13px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('HIDDEN', t.x, t.y - 32);
  }
}

export function drawFarmer(ctx, f) {
  ctx.save();
  ctx.translate(f.x, f.y);
  ctx.rotate(f.facing);
  // Pitchfork.
  ctx.strokeStyle = '#8a6a3a';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(6, -14);
  ctx.lineTo(34, -14);
  ctx.stroke();
  ctx.strokeStyle = '#c9c9c9';
  ctx.beginPath();
  ctx.moveTo(34, -20);
  ctx.lineTo(34, -8);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(30, -20);
  ctx.lineTo(30, -8);
  ctx.stroke();
  // Body: blue overalls.
  ctx.fillStyle = '#2b4a8a';
  rr(ctx, -16, -14, 30, 28, 8);
  ctx.fill();
  ctx.fillStyle = '#c0392b';
  ctx.fillRect(-16, -14, 30, 8);
  // Head + straw hat.
  ctx.fillStyle = '#f0c08a';
  ctx.beginPath();
  ctx.arc(16, 0, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e8c85a';
  ctx.beginPath();
  ctx.ellipse(16, -2, 15, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#d9b23a';
  ctx.beginPath();
  ctx.arc(16, -4, 7, 0, Math.PI * 2);
  ctx.fill();
  // Eye (looking where he faces).
  ctx.fillStyle = '#111';
  ctx.beginPath();
  ctx.arc(20, -3, 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // State marker.
  if (f.state === 'chase' || f.state === 'suspicious') {
    ctx.fillStyle = '#e33';
    ctx.font = 'bold 26px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('!', f.x, f.y - 34);
  } else if (f.state === 'search') {
    ctx.fillStyle = '#f5a623';
    ctx.font = 'bold 26px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('?', f.x, f.y - 34);
  }
}

export function drawDog(ctx, d, time) {
  ctx.save();
  ctx.translate(d.x, d.y);
  ctx.rotate(d.facing);
  const wag = Math.sin(time * 10) * 0.3;
  ctx.rotate(wag * 0.1);
  // Tail.
  ctx.strokeStyle = '#6b4423';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(-16, 0);
  ctx.quadraticCurveTo(-24, -6 - wag * 8, -26, -12 - wag * 6);
  ctx.stroke();
  // Body.
  ctx.fillStyle = '#8a5a2b';
  ctx.beginPath();
  ctx.ellipse(0, 0, 17, 10, 0, 0, Math.PI * 2);
  ctx.fill();
  // Ears.
  ctx.fillStyle = '#5f3a18';
  ctx.beginPath();
  ctx.ellipse(12, -7, 6, 4, -0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(12, 7, 6, 4, 0.5, 0, Math.PI * 2);
  ctx.fill();
  // Head.
  ctx.fillStyle = '#8a5a2b';
  ctx.beginPath();
  ctx.arc(14, 0, 8, 0, Math.PI * 2);
  ctx.fill();
  // Snout + nose.
  ctx.fillStyle = '#a06a33';
  ctx.beginPath();
  ctx.ellipse(21, 0, 6, 4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#111';
  ctx.beginPath();
  ctx.arc(25, 0, 2.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawKnife(ctx, k) {
  ctx.save();
  ctx.translate(k.x, k.y);
  ctx.rotate(k.angle);
  // Handle.
  ctx.fillStyle = '#3a2a1a';
  rr(ctx, -26, -5, 18, 10, 3);
  ctx.fill();
  // Blade.
  ctx.fillStyle = '#d7dde3';
  ctx.beginPath();
  ctx.moveTo(-8, -7);
  ctx.lineTo(26, 0);
  ctx.lineTo(-8, 7);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#9aa2ab';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(-8, -7);
  ctx.lineTo(26, 0);
  ctx.lineTo(-8, 7);
  ctx.closePath();
  ctx.stroke();
  ctx.restore();
  // Danger glint.
  ctx.fillStyle = 'rgba(255,60,40,0.85)';
  ctx.font = 'bold 13px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('!', k.x, k.y - 26);
}

export function drawParticles(ctx, particles) {
  for (const p of particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

// ---------- HUD ----------

export function drawHUD(ctx, hud) {
  // Top bar.
  ctx.fillStyle = 'rgba(20, 16, 8, 0.55)';
  rr(ctx, 12, 10, VIEW_W - 24, 46, 10);
  ctx.fill();

  // Hearts.
  for (let i = 0; i < 3; i++) {
    heart(ctx, 44 + i * 34, 33, 1.15, i < hud.hearts ? '#ff4d4d' : 'rgba(255,255,255,0.25)');
  }
  // Corn.
  cornIcon(ctx, 170, 33, 1.3);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 20px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText(`${hud.cornTaken} / ${hud.cornNeeded}`, 188, 40);
  // Score.
  ctx.textAlign = 'center';
  ctx.fillText(`SCORE ${hud.score}`, VIEW_W / 2, 40);
  // Stage + timer.
  ctx.textAlign = 'right';
  ctx.fillText(hud.stageName, VIEW_W - 24, 30);
  ctx.font = '16px Georgia, serif';
  ctx.fillText(`TIME ${hud.timeText}`, VIEW_W - 24, 50);

  // Dash cooldown bar.
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  rr(ctx, 12, 62, 120, 10, 5);
  ctx.fill();
  ctx.fillStyle = hud.dashReady ? '#7be07b' : '#ffd23e';
  rr(ctx, 12, 62, 120 * hud.dashFraction, 10, 5);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = '13px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText(hud.dashReady ? 'DASH READY  [SPACE]' : 'DASH…', 138, 71);

  // Oven heat meter.
  if (hud.heat > 0.02) {
    ctx.fillStyle = 'rgba(255,90,42,0.85)';
    ctx.font = 'bold 16px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('TOO HOT! GET OUT OF THE OVEN!', VIEW_W / 2, 96);
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    rr(ctx, VIEW_W / 2 - 100, 104, 200, 12, 6);
    ctx.fill();
    ctx.fillStyle = '#ff5a2a';
    rr(ctx, VIEW_W / 2 - 100, 104, 200 * hud.heat, 12, 6);
    ctx.fill();
  }

  // Spotted banner.
  if (hud.spotted) {
    ctx.fillStyle = 'rgba(200,20,20,0.9)';
    rr(ctx, VIEW_W / 2 - 90, 76, 180, 34, 8);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 20px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('SPOTTED!', VIEW_W / 2, 100);
  }

  // Gate hint.
  if (hud.gateOpen) {
    ctx.fillStyle = '#ffe27a';
    ctx.font = 'bold 18px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('GATE OPEN — RUN FOR THE EXIT!', VIEW_W / 2, VIEW_H - 18);
  } else if (hud.cornTaken > 0) {
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.font = '15px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(`Collect ${hud.cornNeeded - hud.cornTaken} more corn to open the gate`, VIEW_W / 2, VIEW_H - 18);
  }

  // Mute state.
  ctx.fillStyle = 'rgba(255,255,255,0.7)';
  ctx.font = '13px Georgia, serif';
  ctx.textAlign = 'right';
  ctx.fillText(hud.muted ? 'SOUND OFF [M]' : 'SOUND ON [M]', VIEW_W - 16, VIEW_H - 16);
  ctx.textAlign = 'left';
  ctx.fillText('PAUSE [P]  •  DASH [SPACE]', 16, VIEW_H - 16);
}

// ---------- screens ----------

export function drawButton(ctx, b, hover) {
  ctx.fillStyle = hover ? '#e8a33d' : '#d98f2b';
  rr(ctx, b.x, b.y, b.w, b.h, 10);
  ctx.fill();
  ctx.strokeStyle = '#7a4a10';
  ctx.lineWidth = 3;
  rr(ctx, b.x, b.y, b.w, b.h, 10);
  ctx.stroke();
  ctx.fillStyle = '#2b1a05';
  ctx.font = 'bold 22px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(b.label, b.x + b.w / 2, b.y + b.h / 2 + 8);
}

function dim(ctx) {
  ctx.fillStyle = 'rgba(20, 12, 4, 0.62)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
}

export function drawTitle(ctx, buttons, hoverLabel) {
  // Autumn sky backdrop with a farm silhouette.
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  grad.addColorStop(0, '#f7b733');
  grad.addColorStop(0.55, '#e8803a');
  grad.addColorStop(1, '#8a4a2b');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  // Sun.
  ctx.fillStyle = '#fff3b0';
  ctx.beginPath();
  ctx.arc(1060, 140, 62, 0, Math.PI * 2);
  ctx.fill();
  // Hills.
  ctx.fillStyle = '#7a9a3a';
  ctx.beginPath();
  ctx.ellipse(320, 760, 560, 180, 0, Math.PI, 0);
  ctx.fill();
  ctx.fillStyle = '#5f7f2e';
  ctx.beginPath();
  ctx.ellipse(1020, 780, 620, 200, 0, Math.PI, 0);
  ctx.fill();
  // Barn silhouette.
  ctx.fillStyle = '#7a2a20';
  ctx.fillRect(120, 470, 220, 130);
  ctx.beginPath();
  ctx.moveTo(100, 470);
  ctx.lineTo(230, 400);
  ctx.lineTo(360, 470);
  ctx.closePath();
  ctx.fill();

  ctx.textAlign = 'center';
  ctx.fillStyle = '#fff8e0';
  ctx.font = 'bold 92px Georgia, serif';
  ctx.fillText('TURKEY RUN', VIEW_W / 2, 170);
  ctx.fillStyle = '#ffd23e';
  ctx.font = 'bold 34px Georgia, serif';
  ctx.fillText('Escape the Farm', VIEW_W / 2, 220);
  ctx.fillStyle = '#fff';
  ctx.font = '20px Georgia, serif';
  ctx.fillText('Thanksgiving is coming. The farmer is coming faster.', VIEW_W / 2, 268);
  ctx.fillText('Grab the corn, dodge the farmer and his dogs, and slip out the gate!', VIEW_W / 2, 296);

  // A little turkey, center stage.
  drawTurkey(ctx, { x: VIEW_W / 2, y: 400, facing: -Math.PI / 2, moving: false, stepPhase: 0, invuln: 0, hidden: false }, 0);

  ctx.fillStyle = '#fff8e0';
  ctx.font = '18px Georgia, serif';
  ctx.fillText('Move: WASD / Arrows    •    Dash: SPACE    •    Hide: stand in a haystack', VIEW_W / 2, 480);
  ctx.fillText('Pause: P    •    Sound: M    •    The oven is hot. The knife is sharp.', VIEW_W / 2, 508);

  for (const b of buttons) drawButton(ctx, b, hoverLabel === b.label);
}

export function drawHowTo(ctx, buttons, hoverLabel) {
  dim(ctx);
  ctx.fillStyle = '#fff8e0';
  ctx.textAlign = 'center';
  ctx.font = 'bold 44px Georgia, serif';
  ctx.fillText('HOW TO PLAY', VIEW_W / 2, 110);
  ctx.font = '21px Georgia, serif';
  const lines = [
    'You are the turkey. Thanksgiving dinner is in three days.',
    'Collect all the corn in each stage to unlock the gate, then run through it.',
    'The farmer patrols the farm. If he sees you, he chases — break line of sight',
    'behind a wall, or hide in a haystack until he gives up and goes back to patrol.',
    'Dogs bark when they spot you and point the farmer at you. Dash (SPACE) to',
    'slip away, but it takes a moment to recharge.',
    'In the kitchen, stay out of the oven — it cooks you — and mind the carving',
    'knife sliding on its rail. You have 3 hearts. Lose them all and you are dinner.',
    'Escape all three stages — Farmyard, Barn, Kitchen — to win your freedom.',
  ];
  lines.forEach((l, i) => ctx.fillText(l, VIEW_W / 2, 170 + i * 34));
  ctx.font = 'bold 20px Georgia, serif';
  ctx.fillText('WASD / Arrows — move      SPACE — dash      P — pause      M — sound', VIEW_W / 2, 480);
  for (const b of buttons) drawButton(ctx, b, hoverLabel === b.label);
}

export function drawPause(ctx, buttons, hoverLabel) {
  dim(ctx);
  ctx.fillStyle = '#fff8e0';
  ctx.textAlign = 'center';
  ctx.font = 'bold 56px Georgia, serif';
  ctx.fillText('PAUSED', VIEW_W / 2, 240);
  ctx.font = '22px Georgia, serif';
  ctx.fillText('The turkey holds its breath…', VIEW_W / 2, 290);
  for (const b of buttons) drawButton(ctx, b, hoverLabel === b.label);
}

export function drawStageClear(ctx, info, buttons, hoverLabel) {
  dim(ctx);
  ctx.fillStyle = '#ffe27a';
  ctx.textAlign = 'center';
  ctx.font = 'bold 56px Georgia, serif';
  ctx.fillText('STAGE CLEAR!', VIEW_W / 2, 260);
  ctx.fillStyle = '#fff';
  ctx.font = '26px Georgia, serif';
  ctx.fillText(`${info.stageName} — escaped with ${info.cornTaken} corn`, VIEW_W / 2, 320);
  ctx.fillText(`Time bonus +${info.timeBonus}      Score ${info.score}`, VIEW_W / 2, 360);
  ctx.font = '20px Georgia, serif';
  ctx.fillText('Press ENTER or click Continue for the next stage…', VIEW_W / 2, 430);
  for (const b of buttons) drawButton(ctx, b, hoverLabel === b.label);
}

export function drawEnd(ctx, end, buttons, hoverLabel) {
  dim(ctx);
  ctx.textAlign = 'center';
  if (end.won) {
    ctx.fillStyle = '#7be07b';
    ctx.font = 'bold 72px Georgia, serif';
    ctx.fillText('ESCAPED!', VIEW_W / 2, 210);
    ctx.fillStyle = '#fff8e0';
    ctx.font = '26px Georgia, serif';
    ctx.fillText('The turkey lives to gobble another day.', VIEW_W / 2, 268);
    ctx.fillText('No Thanksgiving dinner this year — not this bird.', VIEW_W / 2, 302);
  } else {
    ctx.fillStyle = '#ff6a4d';
    ctx.font = 'bold 72px Georgia, serif';
    ctx.fillText('CAUGHT!', VIEW_W / 2, 210);
    ctx.fillStyle = '#fff8e0';
    ctx.font = '26px Georgia, serif';
    ctx.fillText('Thanksgiving dinner is served… and it is you.', VIEW_W / 2, 268);
    ctx.fillText('The farmer is already sharpening the carving knife.', VIEW_W / 2, 302);
  }
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 30px Georgia, serif';
  ctx.fillText(`SCORE ${end.score}`, VIEW_W / 2, 380);
  ctx.font = '22px Georgia, serif';
  ctx.fillText(`Stages escaped: ${end.stagesCleared} / 3      Time: ${end.timeText}`, VIEW_W / 2, 420);
  for (const b of buttons) drawButton(ctx, b, hoverLabel === b.label);
}
