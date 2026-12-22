import { CONFIG } from "../config.js";

/**
 * Fixed-safe requestAnimationFrame game loop with delta-time clamping.
 */
export class GameLoop {
  constructor({ update, render }) {
    this.update = update;
    this.render = render;
    this.running = false;
    this.rafId = null;
    this.lastTime = 0;
    this.elapsed = 0;
    this._tick = this._tick.bind(this);
  }

  start() {
    if (this.running) return;
    this.running = true;
    this.lastTime = performance.now();
    this.rafId = requestAnimationFrame(this._tick);
  }

  stop() {
    this.running = false;
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  _tick(now) {
    if (!this.running) return;

    const rawDt = (now - this.lastTime) / 1000;
    this.lastTime = now;
    const dt = Math.min(Math.max(rawDt, 0), CONFIG.MAX_DT);
    this.elapsed += dt;

    this.update(dt, this.elapsed);
    this.render(dt, this.elapsed);

    this.rafId = requestAnimationFrame(this._tick);
  }
}
