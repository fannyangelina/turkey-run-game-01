// game.js — one job: the game itself. The state machine (title / how to /
// playing / paused / stage clear / end), the fixed-step loop, scoring,
// collisions, particles and screen shake. Drawing lives in render.js.

import { VIEW_W, VIEW_H, STAGES, PLAYER, FARMER, DOG, KNIFE } from './config.js';
import { World } from './world.js';
import { Turkey } from './player.js';
import { Farmer, Dog, Knife } from './enemies.js';
import { AudioBus } from './audio.js';
import { clamp, dist2 } from './random.js';
import * as Render from './render.js';

const BUTTONS = {
  title: [
    { label: 'START', x: VIEW_W / 2 - 260, y: 560, w: 240, h: 56, action: 'start' },
    { label: 'HOW TO PLAY', x: VIEW_W / 2 + 20, y: 560, w: 240, h: 56, action: 'howto' },
  ],
  howto: [
    { label: 'BACK', x: VIEW_W / 2 - 120, y: 540, w: 240, h: 56, action: 'title' },
  ],
  paused: [
    { label: 'RESUME', x: VIEW_W / 2 - 260, y: 360, w: 240, h: 56, action: 'resume' },
    { label: 'RESTART', x: VIEW_W / 2 + 20, y: 360, w: 240, h: 56, action: 'restart' },
  ],
  stageclear: [
    { label: 'CONTINUE', x: VIEW_W / 2 - 120, y: 480, w: 240, h: 56, action: 'next' },
  ],
  end: [
    { label: 'PLAY AGAIN', x: VIEW_W / 2 - 260, y: 480, w: 240, h: 56, action: 'restart' },
    { label: 'MENU', x: VIEW_W / 2 + 20, y: 480, w: 240, h: 56, action: 'title' },
  ],
};

export class Game {
  constructor(canvas, input) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.input = input;
    this.audio = new AudioBus();
    this.mode = 'title';
    this.stageIndex = 0;
    this.score = 0;
    this.time = 0; // seconds of play, all stages
    this.stageTime = 0;
    this.stagesCleared = 0;
    this.particles = [];
    this.trauma = 0;
    this.hitStop = 0;
    this.stageClearInfo = null;
    this.endInfo = null;
    this.shakeX = 0;
    this.shakeY = 0;
    this.loadStage(0);
  }

  loadStage(index) {
    this.stageIndex = index;
    const def = STAGES[index];
    this.world = new World(def);
    this.turkey = new Turkey(def.start.x, def.start.y);
    this.farmer = new Farmer(def.farmer.waypoints);
    this.dogs = def.dogs.map((d) => new Dog(d.route));
    this.knife = def.knife ? new Knife(def.knife) : null;
    this.stageTime = 0;
  }

  startGame() {
    this.audio.ensure();
    this.audio.startMusic();
    this.score = 0;
    this.time = 0;
    this.stagesCleared = 0;
    this.particles = [];
    this.loadStage(0);
    this.mode = 'playing';
  }

  restart() {
    this.startGame();
  }

  toTitle() {
    this.mode = 'title';
    this.loadStage(0);
  }

  formatTime(sec) {
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    return `${m}:${String(s).padStart(2, '0')}`;
  }

  burst(x, y, color, n, speed = 160) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const v = speed * (0.4 + Math.random() * 0.6);
      this.particles.push({
        x,
        y,
        vx: Math.cos(a) * v,
        vy: Math.sin(a) * v,
        life: 0.5 + Math.random() * 0.3,
        maxLife: 0.8,
        size: 2 + Math.random() * 3,
        color,
      });
    }
  }

  hurtTurkey(fromX, fromY) {
    if (!this.turkey.hurt()) return;
    this.audio.squawk();
    this.trauma = Math.min(1, this.trauma + 0.7);
    this.hitStop = 0.09;
    this.burst(this.turkey.x, this.turkey.y, '#ff4d4d', 14, 200);
    // Knockback away from whatever caught the turkey.
    const dx = this.turkey.x - fromX;
    const dy = this.turkey.y - fromY;
    const d = Math.hypot(dx, dy) || 1;
    this.turkey.x += (dx / d) * 56;
    this.turkey.y += (dy / d) * 56;
    this.world.collideCircle(this.turkey, PLAYER.radius);
    if (!this.turkey.alive) {
      this.endGame(false);
    }
  }

  collectCorn(c) {
    c.taken = true;
    this.score += 100;
    this.audio.gobble();
    this.burst(c.x, c.y, '#ffd23e', 10, 140);
    if (this.world.cornTaken() >= this.world.cornNeeded && !this.world.gate.open) {
      this.world.gate.open = true;
      this.audio.gateOpen();
    }
  }

  stageCleared() {
    const timeBonus = Math.max(0, Math.round((this.world.par - this.stageTime) * 10));
    this.score += 500 + timeBonus;
    this.stagesCleared += 1;
    this.audio.stageClear();
    this.burst(this.turkey.x, this.turkey.y, '#7be07b', 24, 220);
    this.stageClearInfo = {
      stageName: this.world.name,
      cornTaken: this.world.cornTaken(),
      timeBonus,
      score: this.score,
    };
    if (this.stageIndex >= STAGES.length - 1) {
      this.score += 1000;
      this.endGame(true);
    } else {
      this.mode = 'stageclear';
    }
  }

  endGame(won) {
    this.mode = 'end';
    this.audio.stopMusic();
    if (won) this.audio.escaped();
    else this.audio.caught();
    this.endInfo = {
      won,
      score: this.score,
      stagesCleared: this.stagesCleared,
      timeText: this.formatTime(this.time),
    };
  }

  nextStage() {
    this.loadStage(this.stageIndex + 1);
    this.mode = 'playing';
  }

  // ---- per-frame update ----

  update(dt) {
    if (this.hitStop > 0) {
      this.hitStop -= dt;
      return;
    }
    this.trauma = Math.max(0, this.trauma - dt * 1.6);

    if (this.mode === 'playing') {
      this.time += dt;
      this.stageTime += dt;
      const dash = this.turkey.update(dt, this.input, this.world);
      if (dash === 'dash') this.audio.dash();

      // Corn pickup.
      for (const c of this.world.corn) {
        if (!c.taken && dist2(this.turkey.x, this.turkey.y, c.x, c.y) < (PLAYER.radius + 14) ** 2) {
          this.collectCorn(c);
        }
      }

      // Gate.
      if (this.world.gate.open) {
        const g = this.world.gate;
        if (
          this.turkey.x + PLAYER.radius > g.x - 4 &&
          this.turkey.x - PLAYER.radius < g.x + g.w + 4 &&
          this.turkey.y + PLAYER.radius > g.y - 6 &&
          this.turkey.y - PLAYER.radius < g.y + g.h + 6
        ) {
          this.stageCleared();
          return;
        }
      }

      // Farmer.
      const spot = this.farmer.update(dt, this.turkey, this.world);
      if (spot === 'spotted') this.audio.spotted();
      if (
        this.turkey.invuln <= 0 &&
        dist2(this.turkey.x, this.turkey.y, this.farmer.x, this.farmer.y) <
          (PLAYER.radius + FARMER.catchRadius) ** 2
      ) {
        this.hurtTurkey(this.farmer.x, this.farmer.y);
        if (this.mode !== 'playing') return;
      }

      // Dogs.
      for (const dog of this.dogs) {
        const bark = dog.update(dt, this.turkey, this.world);
        if (bark === 'bark') {
          this.audio.bark();
          this.farmer.alertTo(this.turkey.x, this.turkey.y);
        }
        if (
          this.turkey.invuln <= 0 &&
          dist2(this.turkey.x, this.turkey.y, dog.x, dog.y) < (PLAYER.radius + DOG.catchRadius) ** 2
        ) {
          this.hurtTurkey(dog.x, dog.y);
          if (this.mode !== 'playing') return;
        }
      }

      // Knife.
      if (this.knife) {
        this.knife.update(dt);
        if (
          this.turkey.invuln <= 0 &&
          dist2(this.turkey.x, this.turkey.y, this.knife.x, this.knife.y) <
            (PLAYER.radius + KNIFE.radius) ** 2
        ) {
          this.hurtTurkey(this.knife.x, this.knife.y);
          if (this.mode !== 'playing') return;
        }
      }

      // Oven heat cooks the turkey.
      if (this.turkey.heat >= 1) {
        this.hurtTurkey(this.world.oven.x + this.world.oven.w / 2, this.world.oven.y + this.world.oven.h / 2);
        if (this.mode !== 'playing') return;
      }

      // Pause.
      if (this.input.pressed('KeyP', 'Escape')) {
        this.mode = 'paused';
      }
    } else if (this.mode === 'stageclear') {
      if (this.input.pressed('Enter', 'Space')) this.nextStage();
    } else if (this.mode === 'paused') {
      if (this.input.pressed('KeyP', 'Escape')) this.mode = 'playing';
    } else if (this.mode === 'title') {
      if (this.input.pressed('Enter')) this.startGame();
    }

    // Mute works everywhere.
    if (this.input.pressed('KeyM')) {
      this.audio.ensure();
      this.audio.toggleMute();
    }

    // Particles always animate.
    for (const p of this.particles) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.92;
      p.vy *= 0.92;
      p.life -= dt;
    }
    this.particles = this.particles.filter((p) => p.life > 0);
  }

  // ---- input: clicks on buttons ----

  handleClicks() {
    let click;
    while ((click = this.input.takeClick())) {
      const list = BUTTONS[this.mode];
      if (!list) continue;
      for (const b of list) {
        if (click.x >= b.x && click.x <= b.x + b.w && click.y >= b.y && click.y <= b.y + b.h) {
          this.audio.ensure();
          this.audio.click();
          this.doAction(b.action);
          break;
        }
      }
    }
  }

  doAction(action) {
    if (action === 'start') this.startGame();
    else if (action === 'howto') this.mode = 'howto';
    else if (action === 'title') this.toTitle();
    else if (action === 'resume') this.mode = 'playing';
    else if (action === 'restart') this.restart();
    else if (action === 'next') this.nextStage();
  }

  hoverLabel() {
    const list = BUTTONS[this.mode];
    if (!list) return null;
    for (const b of list) {
      if (this.input.hover(b)) return b.label;
    }
    return null;
  }

  // ---- render ----

  render(time) {
    const ctx = this.ctx;
    ctx.save();
    // Screen shake.
    const s = this.trauma * this.trauma;
    this.shakeX = (Math.random() * 2 - 1) * 14 * s;
    this.shakeY = (Math.random() * 2 - 1) * 14 * s;
    ctx.translate(this.shakeX, this.shakeY);

    if (this.mode === 'title') {
      Render.drawTitle(ctx, BUTTONS.title, this.hoverLabel());
      ctx.restore();
      return;
    }
    if (this.mode === 'howto') {
      Render.drawBackground(ctx, 0, this.world, time);
      Render.drawHowTo(ctx, BUTTONS.howto, this.hoverLabel());
      ctx.restore();
      return;
    }

    Render.drawBackground(ctx, this.stageIndex, this.world, time);
    if (this.knife) Render.drawKnife(ctx, this.knife);
    for (const dog of this.dogs) Render.drawDog(ctx, dog, time);
    Render.drawFarmer(ctx, this.farmer);
    Render.drawTurkey(ctx, this.turkey, time);
    Render.drawParticles(ctx, this.particles);

    const hud = {
      hearts: Math.max(0, this.turkey.hearts),
      cornTaken: this.world.cornTaken(),
      cornNeeded: this.world.cornNeeded,
      score: this.score,
      stageName: this.world.name,
      timeText: this.formatTime(this.time),
      dashReady: this.turkey.dashReady,
      dashFraction: this.turkey.dashFraction,
      heat: this.turkey.heat,
      spotted: this.farmer.alerted || this.dogs.some((d) => d.state === 'chase'),
      gateOpen: this.world.gate.open,
      muted: this.audio.muted,
    };
    Render.drawHUD(ctx, hud);

    if (this.mode === 'paused') Render.drawPause(ctx, BUTTONS.paused, this.hoverLabel());
    else if (this.mode === 'stageclear') {
      Render.drawStageClear(ctx, this.stageClearInfo, BUTTONS.stageclear, this.hoverLabel());
    } else if (this.mode === 'end') Render.drawEnd(ctx, this.endInfo, BUTTONS.end, this.hoverLabel());

    ctx.restore();
  }

  // ---- test hooks (openai-develop-web-game skill) ----

  renderGameToText() {
    const payload = {
      mode: this.mode,
      stage: this.stageIndex,
      stageName: this.world.name,
      player: {
        x: Math.round(this.turkey.x),
        y: Math.round(this.turkey.y),
        hearts: this.turkey.hearts,
        hidden: this.turkey.hidden,
        dashReady: this.turkey.dashReady,
      },
      farmer: { x: Math.round(this.farmer.x), y: Math.round(this.farmer.y), state: this.farmer.state },
      dogs: this.dogs.map((d) => ({ x: Math.round(d.x), y: Math.round(d.y), state: d.state })),
      knife: this.knife ? { x: Math.round(this.knife.x), y: Math.round(this.knife.y) } : null,
      cornTaken: this.world.cornTaken(),
      cornNeeded: this.world.cornNeeded,
      gateOpen: this.world.gate.open,
      score: this.score,
      time: Math.round(this.time),
    };
    return JSON.stringify(payload);
  }
}
