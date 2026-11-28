// player.js — one job: the turkey. Movement, dash, hiding in hay, hearts,
// and the oven heat meter. It knows nothing about the farmer or the score.

import { PLAYER } from './config.js';
import { clamp } from './random.js';

export class Turkey {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.vx = 0;
    this.vy = 0;
    this.facing = 0; // radians, for drawing
    this.hearts = PLAYER.hearts;
    this.invuln = 0;
    this.dashTime = 0;
    this.dashCooldown = 0;
    this.dashDir = { x: 1, y: 0 };
    this.hidden = false;
    this.heat = 0; // oven heat meter, 0..1
    this.moving = false;
    this.stepPhase = 0; // walk-cycle phase for the waddle
  }

  reset(x, y) {
    this.x = x;
    this.y = y;
    this.vx = 0;
    this.vy = 0;
    this.invuln = 0;
    this.dashTime = 0;
    this.dashCooldown = 0;
    this.heat = 0;
    this.hidden = false;
  }

  // Returns 'dash' on the frame a dash starts, else null.
  update(dt, input, world) {
    const mv = input.moveVector();
    this.moving = mv.x !== 0 || mv.y !== 0;
    if (this.moving) this.facing = Math.atan2(mv.y, mv.x);

    let startedDash = null;
    if (this.dashCooldown > 0) this.dashCooldown -= dt;
    if (this.invuln > 0) this.invuln -= dt;

    if (input.pressed('Space') && this.dashCooldown <= 0 && this.dashTime <= 0) {
      this.dashTime = PLAYER.dashTime;
      this.dashCooldown = PLAYER.dashCooldown;
      this.dashDir = this.moving ? { x: mv.x, y: mv.y } : { x: Math.cos(this.facing), y: Math.sin(this.facing) };
      startedDash = 'dash';
    }

    let speed = PLAYER.walkSpeed;
    let dx = mv.x;
    let dy = mv.y;
    if (this.dashTime > 0) {
      this.dashTime -= dt;
      speed = PLAYER.dashSpeed;
      dx = this.dashDir.x;
      dy = this.dashDir.y;
    }
    this.vx = dx * speed;
    this.vy = dy * speed;
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    world.collideCircle(this, PLAYER.radius);
    this.x = clamp(this.x, 24 + PLAYER.radius, 1280 - 24 - PLAYER.radius);
    this.y = clamp(this.y, 24 + PLAYER.radius, 720 - 24 - PLAYER.radius);

    // Hiding: standing inside a haystack.
    this.hidden = world.inHay(this.x, this.y) !== null;

    // Oven heat: builds while inside, cools outside.
    if (world.inOven(this.x, this.y)) {
      this.heat = clamp(this.heat + 0.85 * dt, 0, 1);
    } else {
      this.heat = clamp(this.heat - 0.5 * dt, 0, 1);
    }

    if (this.moving) this.stepPhase += dt * 11;
    return startedDash;
  }

  // Called when something catches the turkey. Returns false when already
  // invulnerable (no damage taken).
  hurt() {
    if (this.invuln > 0) return false;
    this.hearts -= 1;
    this.invuln = PLAYER.invulnTime;
    this.heat = 0;
    return true;
  }

  get alive() {
    return this.hearts > 0;
  }

  get dashReady() {
    return this.dashCooldown <= 0;
  }

  get dashFraction() {
    return this.dashReady ? 1 : 1 - this.dashCooldown / PLAYER.dashCooldown;
  }
}
