import { CONFIG } from "./config.js";
import { Renderer } from "./core/renderer.js";
import { GameLoop } from "./core/loop.js";
import { Input } from "./core/input.js";
import { BootScene } from "./scenes/bootScene.js";

const canvas = document.getElementById("game-canvas");
const renderer = new Renderer(canvas, CONFIG.WIDTH, CONFIG.HEIGHT);
const input = new Input();
const scene = new BootScene(CONFIG.WIDTH, CONFIG.HEIGHT);

const loop = new GameLoop({
  update(dt, elapsed) {
    scene.update(dt, elapsed, input);
  },
  render(_dt, elapsed) {
    renderer.clear();
    renderer.drawBackdropGrid();
    scene.render(renderer.ctx, elapsed);
  },
});

loop.start();
