import { CONFIG } from "../config.js";

/**
 * Handles DPR-aware HTML5 Canvas sizing and core rendering utilities.
 */
export class Renderer {
  constructor(canvas, width = CONFIG.WIDTH, height = CONFIG.HEIGHT) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.width = width;
    this.height = height;

    this.resize();
    window.addEventListener("resize", () => this.resize());
  }

  resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const parent = this.canvas.parentElement;
    const maxW = parent ? parent.clientWidth - 32 : window.innerWidth - 32;
    const maxH = parent ? parent.clientHeight - 32 : window.innerHeight - 32;

    const scale = Math.max(0.1, Math.min(maxW / this.width, maxH / this.height));
    const displayW = Math.floor(this.width * scale);
    const displayH = Math.floor(this.height * scale);

    this.canvas.style.width = `${displayW}px`;
    this.canvas.style.height = `${displayH}px`;
    this.canvas.width = Math.floor(this.width * dpr);
    this.canvas.height = Math.floor(this.height * dpr);

    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  clear() {
    const { ctx, width, height } = this;
    const grad = ctx.createLinearGradient(0, 0, 0, height);
    grad.addColorStop(0, CONFIG.COLORS.bgTop);
    grad.addColorStop(1, CONFIG.COLORS.bgBottom);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);
  }

  drawBackdropGrid(step = 48) {
    const { ctx, width, height } = this;
    ctx.save();
    ctx.strokeStyle = CONFIG.COLORS.grid;
    ctx.lineWidth = 1;

    ctx.beginPath();
    for (let x = step; x < width; x += step) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
    }
    for (let y = step; y < height; y += step) {
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
    }
    ctx.stroke();

    // Inner single-screen border
    ctx.strokeStyle = CONFIG.COLORS.frame;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(18, 18, width - 36, height - 36);
    ctx.restore();
  }
}
