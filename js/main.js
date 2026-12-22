import { CONFIG } from "./config.js";
import { Renderer } from "./core/renderer.js";
import { GameLoop } from "./core/loop.js";
import { Input } from "./core/input.js";
import { BootScene } from "./scenes/bootScene.js";

const canvas = document.getElementById("game-canvas");
const renderer = new Renderer(canvas, CONFIG.WIDTH, CONFIG.HEIGHT);
const input = new Input();
const scene = new BootScene(CONFIG.WIDTH, CONFIG.HEIGHT);

function getCanvasPoint(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * CONFIG.WIDTH,
    y: ((event.clientY - rect.top) / rect.height) * CONFIG.HEIGHT,
  };
}

canvas.addEventListener("pointermove", (e) => {
  const pt = getCanvasPoint(e);
  scene.handlePointerMove(pt.x, pt.y);
});

canvas.addEventListener("pointerdown", (e) => {
  const pt = getCanvasPoint(e);
  scene.handlePointerDown(pt.x, pt.y);
});

const loop = new GameLoop({
  update(dt, elapsed) {
    scene.update(dt, elapsed, input);
  },
  render(_dt, elapsed) {
    renderer.clear();
    scene.render(renderer.ctx, elapsed);
  },
});

loop.start();
