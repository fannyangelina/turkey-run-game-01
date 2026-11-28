// main.js — one job: boot the game. Fixed-timestep loop, the ?shot=
// screenshot poses, and the test hooks (render_game_to_text, advanceTime).

import { VIEW_W, VIEW_H } from './config.js';
import { Input } from './input.js';
import { Game } from './game.js';

const canvas = document.getElementById('game');
canvas.width = VIEW_W;
canvas.height = VIEW_H;
const input = new Input(canvas);
const game = new Game(canvas, input);

// Screenshot poses: ?shot=start|play|kitchen|end&seed=N renders one fixed
// state of the real game, so the screenshots are true renders of its code.
function applyShot() {
  const q = new URLSearchParams(window.location.search);
  const shot = q.get('shot');
  if (!shot) return;
  if (shot === 'start') {
    game.mode = 'title';
  } else if (shot === 'play') {
    game.startGame();
    game.score = 250;
    game.time = 23;
    game.turkey.x = 620;
    game.turkey.y = 480;
    game.turkey.facing = Math.PI / 4;
    game.world.corn[0].taken = true;
    game.world.corn[1].taken = true;
    game.farmer.x = 760;
    game.farmer.y = 340;
    game.farmer.state = 'chase';
    game.farmer.lastSeen = { x: 620, y: 480 };
    game.farmer.facing = Math.atan2(480 - 340, 620 - 760);
    game.dogs[0].x = 900;
    game.dogs[0].y = 470;
    game.dogs[0].state = 'chase';
    game.mode = 'playing';
  } else if (shot === 'kitchen') {
    game.startGame();
    game.loadStage(2);
    game.mode = 'playing';
    game.score = 1240;
    game.time = 96;
    game.turkey.x = 500;
    game.turkey.y = 300;
    game.turkey.facing = 0;
    game.turkey.hearts = 2;
    game.world.corn[0].taken = true;
    game.world.corn[1].taken = true;
    game.world.corn[2].taken = true;
    game.world.corn[3].taken = true;
    game.farmer.x = 640;
    game.farmer.y = 200;
    game.farmer.state = 'chase';
    game.farmer.lastSeen = { x: 500, y: 300 };
    game.farmer.facing = Math.atan2(300 - 200, 500 - 640);
    game.dogs[0].x = 800;
    game.dogs[0].y = 360;
    game.dogs[0].state = 'patrol';
    game.knife.t = 0.55;
    game.knife.update(0);
  } else if (shot === 'end') {
    game.startGame();
    game.loadStage(2);
    game.mode = 'playing';
    game.score = 3850;
    game.time = 192;
    game.stagesCleared = 3;
    for (const c of game.world.corn) c.taken = true;
    game.world.gate.open = true;
    game.turkey.x = 1180;
    game.turkey.y = 645;
    game.turkey.facing = 0;
    game.endGame(true);
  }
  game.render(0);
}

// Fixed timestep: simulate at 60 Hz, render every animation frame.
const STEP = 1 / 60;
let last = performance.now();
let acc = 0;
let elapsed = 0;

function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  acc += dt;
  while (acc >= STEP) {
    game.handleClicks();
    game.update(STEP);
    input.endFrame();
    acc -= STEP;
    elapsed += STEP;
  }
  game.render(elapsed);
  requestAnimationFrame(frame);
}

applyShot();
if (!new URLSearchParams(window.location.search).get('shot')) {
  requestAnimationFrame(frame);
}

// Test hooks for automated play-testing.
window.render_game_to_text = () => game.renderGameToText();
window.advanceTime = (ms) => {
  const steps = Math.max(1, Math.round(ms / (1000 / 60)));
  for (let i = 0; i < steps; i++) {
    game.handleClicks();
    game.update(STEP);
    input.endFrame();
    elapsed += STEP;
  }
  game.render(elapsed);
};
window.__game = game;
