// enemies.js — one job: everyone hunting the turkey. The Farmer patrols,
// gets suspicious, chases, searches and gives up; the Dog patrols, barks
// and gives a short chase; the carving Knife slides on its rail. None of
// them know about the score or the game state.

import { FARMER, DOG, KNIFE } from './config.js';
import { angleDiff, angleTo, clamp, dist2 } from './random.js';

// The farmer. States: patrol -> suspicious (brief look) -> chase ->
// search (last seen point) -> patrol. He only chases what he can see.
export class Farmer {
  constructor(waypoints) {
    this.waypoints = waypoints;
    this.wpIndex = 0;
    this.x = waypoints[0].x;
    this.y = waypoints[0].y;
    this.facing = 0;
    this.state = 'patrol';
    this.stateTime = 0;
    this.lastSeen = null;
    this.outOfSight = 0;
    this.alerted = false; // true while chasing (drives the SPOTTED banner)
  }

  reset() {
    this.wpIndex = 0;
    this.x = this.waypoints[0].x;
    this.y = this.waypoints[0].y;
    this.state = 'patrol';
    this.stateTime = 0;
    this.lastSeen = null;
    this.outOfSight = 0;
    this.alerted = false;
  }

  // Returns 'spotted' on the frame the farmer first sees the turkey.
  update(dt, turkey, world) {
    this.stateTime += dt;
    const d2 = dist2(this.x, this.y, turkey.x, turkey.y);
    const sight = turkey.hidden ? FARMER.hiddenSightRadius : FARMER.sightRadius;
    let sees = false;
    if (d2 < sight * sight) {
      const ang = angleTo(this.x, this.y, turkey.x, turkey.y);
      const facingDiff = Math.abs(angleDiff(this.facing, ang));
      const inCone = facingDiff < FARMER.sightHalfAngle || d2 < FARMER.hearRadius * FARMER.hearRadius;
      if (inCone && !world.blocked(this.x, this.y, turkey.x, turkey.y)) sees = true;
    }

    let event = null;
    if (sees) {
      this.lastSeen = { x: turkey.x, y: turkey.y };
      this.outOfSight = 0;
      if (this.state !== 'chase') {
        if (this.state === 'patrol' || this.state === 'search') {
          this.state = 'suspicious';
          this.stateTime = 0;
          event = 'spotted';
        }
      }
    } else if (this.state === 'chase') {
      this.outOfSight += dt;
      if (this.outOfSight > FARMER.loseTime) {
        this.state = 'search';
        this.stateTime = 0;
      }
    }

    let speed = 0;
    let target = null;
    if (this.state === 'patrol') {
      const wp = this.waypoints[this.wpIndex];
      target = wp;
      speed = FARMER.patrolSpeed;
      if (dist2(this.x, this.y, wp.x, wp.y) < 12 * 12) {
        this.wpIndex = (this.wpIndex + 1) % this.waypoints.length;
      }
    } else if (this.state === 'suspicious') {
      // A beat of disbelief, staring at the turkey, then the chase.
      if (this.lastSeen) this.facing = angleTo(this.x, this.y, this.lastSeen.x, this.lastSeen.y);
      if (this.stateTime > 0.45) {
        this.state = 'chase';
        this.stateTime = 0;
      }
    } else if (this.state === 'chase') {
      target = this.lastSeen ?? { x: turkey.x, y: turkey.y };
      speed = FARMER.chaseSpeed;
    } else if (this.state === 'search') {
      target = this.lastSeen;
      speed = FARMER.searchSpeed;
      if (!target || dist2(this.x, this.y, target.x, target.y) < 16 * 16) {
        if (this.stateTime > FARMER.searchTime) {
          this.state = 'patrol';
          this.stateTime = 0;
          this.lastSeen = null;
        }
      }
    }

    if (target && speed > 0) {
      const ang = angleTo(this.x, this.y, target.x, target.y);
      this.facing += clamp(angleDiff(this.facing, ang), -3.2 * dt, 3.2 * dt);
      this.x += Math.cos(this.facing) * speed * dt;
      this.y += Math.sin(this.facing) * speed * dt;
      world.collideCircle(this, FARMER.radius);
    }

    this.alerted = this.state === 'chase' || this.state === 'suspicious';
    return event;
  }

  // Another actor (a barking dog) points the farmer at a spot.
  alertTo(x, y) {
    if (this.state === 'patrol' || this.state === 'search') {
      this.lastSeen = { x, y };
      this.state = 'suspicious';
      this.stateTime = 0;
    }
  }
}

// The dog. Patrols its route; barks when the turkey gets close, which
// alerts the farmer; gives a short chase of its own.
export class Dog {
  constructor(route) {
    this.route = route;
    this.ri = 0;
    this.dir = 1;
    this.x = route[0].x;
    this.y = route[0].y;
    this.facing = 0;
    this.state = 'patrol';
    this.chaseTime = 0;
    this.barkCooldown = 0;
    this.tx = route[0].x;
    this.ty = route[0].y;
  }

  reset() {
    this.ri = 0;
    this.dir = 1;
    this.x = this.route[0].x;
    this.y = this.route[0].y;
    this.state = 'patrol';
    this.chaseTime = 0;
    this.barkCooldown = 0;
  }

  // Returns 'bark' when it barks (caller alerts the farmer).
  update(dt, turkey, world) {
    if (this.barkCooldown > 0) this.barkCooldown -= dt;
    const d2 = dist2(this.x, this.y, turkey.x, turkey.y);
    let event = null;

    if (this.state === 'patrol') {
      const target = this.route[this.ri];
      this.moveToward(dt, target.x, target.y, DOG.patrolSpeed, world);
      if (dist2(this.x, this.y, target.x, target.y) < 14 * 14) {
        this.ri += this.dir;
        if (this.ri >= this.route.length) {
          this.ri = this.route.length - 2;
          this.dir = -1;
        } else if (this.ri < 0) {
          this.ri = 1;
          this.dir = 1;
        }
      }
      if (!turkey.hidden && d2 < DOG.barkRadius * DOG.barkRadius && !world.blocked(this.x, this.y, turkey.x, turkey.y)) {
        if (this.barkCooldown <= 0) {
          this.barkCooldown = 2.5;
          event = 'bark';
        }
        this.state = 'chase';
        this.chaseTime = DOG.chaseTime;
      }
    } else {
      this.chaseTime -= dt;
      this.moveToward(dt, turkey.x, turkey.y, DOG.chaseSpeed, world);
      if (this.chaseTime <= 0 || d2 > (DOG.barkRadius + 120) * (DOG.barkRadius + 120)) {
        this.state = 'patrol';
      }
    }
    return event;
  }

  moveToward(dt, tx, ty, speed, world) {
    const ang = angleTo(this.x, this.y, tx, ty);
    this.facing += clamp(angleDiff(this.facing, ang), -4.5 * dt, 4.5 * dt);
    this.x += Math.cos(this.facing) * speed * dt;
    this.y += Math.sin(this.facing) * speed * dt;
    world.collideCircle(this, DOG.radius);
  }
}

// The carving knife. Slides back and forth along its rail in the kitchen.
export class Knife {
  constructor(rail) {
    this.from = rail.from;
    this.to = rail.to;
    this.t = 0;
    this.dir = 1;
    this.x = rail.from.x;
    this.y = rail.from.y;
    this.angle = 0;
  }

  reset() {
    this.t = 0;
    this.dir = 1;
    this.x = this.from.x;
    this.y = this.from.y;
  }

  update(dt) {
    this.t += this.dir * (KNIFE.speed * dt) / Math.hypot(this.to.x - this.from.x, this.to.y - this.from.y);
    if (this.t >= 1) {
      this.t = 1;
      this.dir = -1;
    } else if (this.t <= 0) {
      this.t = 0;
      this.dir = 1;
    }
    this.x = this.from.x + (this.to.x - this.from.x) * this.t;
    this.y = this.from.y + (this.to.y - this.from.y) * this.t;
    this.angle = this.dir > 0 ? 0 : Math.PI;
  }
}
