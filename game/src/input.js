// input.js — one job: keyboard and mouse state. The game polls it every
// frame; buttons read clicks from it. No game logic lives here.

export class Input {
  constructor(canvas) {
    this.keys = new Set();
    this.justPressed = new Set();
    this.mouseX = 0;
    this.mouseY = 0;
    this.clicks = []; // queued {x, y} in canvas coordinates
    this.canvas = canvas;

    window.addEventListener('keydown', (e) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
        e.preventDefault();
      }
      if (!e.repeat) this.justPressed.add(e.code);
      this.keys.add(e.code);
    });
    window.addEventListener('keyup', (e) => {
      this.keys.delete(e.code);
    });
    window.addEventListener('blur', () => {
      this.keys.clear();
    });
    canvas.addEventListener('mousemove', (e) => {
      const p = this.toCanvas(e.clientX, e.clientY);
      this.mouseX = p.x;
      this.mouseY = p.y;
    });
    canvas.addEventListener('click', (e) => {
      const p = this.toCanvas(e.clientX, e.clientY);
      this.clicks.push(p);
    });
  }

  toCanvas(clientX, clientY) {
    const r = this.canvas.getBoundingClientRect();
    return {
      x: ((clientX - r.left) / r.width) * this.canvas.width,
      y: ((clientY - r.top) / r.height) * this.canvas.height,
    };
  }

  down(...codes) {
    return codes.some((c) => this.keys.has(c));
  }

  // True once, on the frame the key went down.
  pressed(...codes) {
    return codes.some((c) => this.justPressed.has(c));
  }

  // Movement vector from WASD / arrows, normalised.
  moveVector() {
    let x = 0;
    let y = 0;
    if (this.down('KeyA', 'ArrowLeft')) x -= 1;
    if (this.down('KeyD', 'ArrowRight')) x += 1;
    if (this.down('KeyW', 'ArrowUp')) y -= 1;
    if (this.down('KeyS', 'ArrowDown')) y += 1;
    if (x !== 0 && y !== 0) {
      const s = Math.SQRT1_2;
      x *= s;
      y *= s;
    }
    return { x, y };
  }

  // Take the oldest queued click, or null.
  takeClick() {
    return this.clicks.shift() ?? null;
  }

  // True when the mouse is over a rect {x, y, w, h}.
  hover(rect) {
    return (
      this.mouseX >= rect.x &&
      this.mouseX <= rect.x + rect.w &&
      this.mouseY >= rect.y &&
      this.mouseY <= rect.y + rect.h
    );
  }

  endFrame() {
    this.justPressed.clear();
  }
}
