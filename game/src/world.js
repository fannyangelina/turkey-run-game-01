// world.js — one job: the stage as a physical place. Builds walls, hay,
// corn, the gate, the oven and the knife rail from a stage definition, and
// answers the two questions the actors ask: "can I stand here?" and
// "can I see that point?".

import { VIEW_W, VIEW_H, WALL_T } from './config.js';
import { dist2 } from './random.js';

export class World {
  constructor(stageDef) {
    this.def = stageDef;
    this.name = stageDef.name;
    this.par = stageDef.par;
    this.cornNeeded = stageDef.cornNeeded;
    // Outer fence walls (the playfield border).
    this.walls = [
      { x: 0, y: 0, w: VIEW_W, h: WALL_T },
      { x: 0, y: VIEW_H - WALL_T, w: VIEW_W, h: WALL_T },
      { x: 0, y: 0, w: WALL_T, h: VIEW_H },
      { x: VIEW_W - WALL_T, y: 0, w: WALL_T, h: VIEW_H },
      ...stageDef.walls.map((w) => ({ ...w })),
    ];
    this.hay = stageDef.hay.map((h) => ({ ...h }));
    this.corn = stageDef.corn.map((c) => ({ x: c.x, y: c.y, taken: false }));
    this.gate = { ...stageDef.gate, open: false };
    this.start = { ...stageDef.start };
    this.oven = stageDef.oven ? { ...stageDef.oven } : null;
    this.knife = stageDef.knife
      ? { from: { ...stageDef.knife.from }, to: { ...stageDef.knife.to } }
      : null;
  }

  cornLeft() {
    return this.corn.filter((c) => !c.taken).length;
  }

  cornTaken() {
    return this.corn.filter((c) => c.taken).length;
  }

  // Is the point inside any haystack? (for hiding)
  inHay(x, y) {
    for (const h of this.hay) {
      if (dist2(x, y, h.x, h.y) < h.r * h.r) return h;
    }
    return null;
  }

  // Is the point inside the oven's hot zone?
  inOven(x, y) {
    if (!this.oven) return false;
    return x >= this.oven.x && x <= this.oven.x + this.oven.w && y >= this.oven.y && y <= this.oven.y + this.oven.h;
  }

  // Push a circle (x, y, r) out of every wall it overlaps. Mutates the
  // position object in place and returns true when a push happened.
  collideCircle(p, r) {
    let pushed = false;
    for (const w of this.walls) {
      const cx = Math.max(w.x, Math.min(p.x, w.x + w.w));
      const cy = Math.max(w.y, Math.min(p.y, w.y + w.h));
      const dx = p.x - cx;
      const dy = p.y - cy;
      const d2 = dx * dx + dy * dy;
      if (d2 < r * r) {
        pushed = true;
        if (d2 > 0.0001) {
          const d = Math.sqrt(d2);
          p.x = cx + (dx / d) * r;
          p.y = cy + (dy / d) * r;
        } else {
          // Center inside the wall: push out along the smallest penetration.
          const left = p.x - w.x;
          const right = w.x + w.w - p.x;
          const top = p.y - w.y;
          const bottom = w.y + w.h - p.y;
          const m = Math.min(left, right, top, bottom);
          if (m === left) p.x = w.x - r;
          else if (m === right) p.x = w.x + w.w + r;
          else if (m === top) p.y = w.y - r;
          else p.y = w.y + w.h + r;
        }
      }
    }
    return pushed;
  }

  // Does the segment (ax,ay)-(bx,by) cross any wall? Used for line of sight.
  blocked(ax, ay, bx, by) {
    for (const w of this.walls) {
      if (this.segmentHitsRect(ax, ay, bx, by, w)) return true;
    }
    return false;
  }

  segmentHitsRect(ax, ay, bx, by, r) {
    // Quick reject: segment bbox vs rect bbox.
    const minX = Math.min(ax, bx);
    const maxX = Math.max(ax, bx);
    const minY = Math.min(ay, by);
    const maxY = Math.max(ay, by);
    if (maxX < r.x || minX > r.x + r.w || maxY < r.y || minY > r.y + r.h) return false;
    // Either endpoint inside the rect?
    if (ax >= r.x && ax <= r.x + r.w && ay >= r.y && ay <= r.y + r.h) return true;
    if (bx >= r.x && bx <= r.x + r.w && by >= r.y && by <= r.y + r.h) return true;
    // Or the segment crosses any of the four edges.
    const edges = [
      [r.x, r.y, r.x + r.w, r.y],
      [r.x + r.w, r.y, r.x + r.w, r.y + r.h],
      [r.x + r.w, r.y + r.h, r.x, r.y + r.h],
      [r.x, r.y + r.h, r.x, r.y],
    ];
    for (const [x1, y1, x2, y2] of edges) {
      if (this.segmentsCross(ax, ay, bx, by, x1, y1, x2, y2)) return true;
    }
    return false;
  }

  segmentsCross(ax, ay, bx, by, cx, cy, dx, dy) {
    const d1 = (dx - cx) * (ay - cy) - (dy - cy) * (ax - cx);
    const d2 = (dx - cx) * (by - cy) - (dy - cy) * (bx - cx);
    const d3 = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
    const d4 = (bx - ax) * (dy - ay) - (by - ay) * (dx - ax);
    return ((d1 > 0 && d2 < 0) || (d1 < 0 && d2 > 0)) && ((d3 > 0 && d4 < 0) || (d3 < 0 && d4 > 0));
  }
}
