import { CONFIG } from "../config.js";
import { GardenEnvironment } from "../world/gardenEnvironment.js";
import { JadeBobbin } from "../entities/jadeBobbin.js";

/**
 * Main scene combining the Imperial Terrace Garden environment
 * with the interactive Jade-Tablet Bobbin assembly across all 5 levels.
 */
export class BootScene {
  constructor(width, height) {
    this.width = width;
    this.height = height;
    this.garden = new GardenEnvironment(width, height);
    this.bobbin = new JadeBobbin(width, height);
  }

  update(dt, elapsed, input) {
    this.garden.update(dt, elapsed);

    if (input) {
      for (let lvl = 1; lvl <= CONFIG.LEVEL_THEMES.length; lvl++) {
        if (input.isDown(`Digit${lvl}`)) {
          this.setLevel(lvl);
        }
      }
    }
  }

  setLevel(levelNumber) {
    if (this.garden.theme.id === levelNumber) return;
    this.garden.setLevel(levelNumber);
    this.bobbin.loadLevel(levelNumber);
  }

  handlePointerMove(x, y) {
    this.bobbin.handlePointerMove(x, y);
  }

  handlePointerDown(x, y) {
    this.bobbin.handlePointerDown(x, y);
  }

  render(ctx, elapsed) {
    // 1. Imperial Terrace Garden backdrop
    this.garden.render(ctx, elapsed);

    // 2. Jade-Tablet Bobbin assembly
    this.bobbin.render(ctx, elapsed);

    // 3. Compact top HUD header
    const theme = this.garden.theme;
    const cfg = this.bobbin.config;
    ctx.save();
    ctx.fillStyle = "rgba(12, 28, 23, 0.62)";
    ctx.beginPath();
    ctx.roundRect(this.width / 2 - 230, 18, 460, 54, 12);
    ctx.fill();
    ctx.strokeStyle = "rgba(232, 200, 125, 0.45)";
    ctx.lineWidth = 1.2;
    ctx.stroke();

    ctx.textAlign = "center";
    ctx.fillStyle = CONFIG.COLORS.textPrimary;
    ctx.font = '600 20px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(`JADE BOBBIN  •  Level ${theme.id}: ${theme.name}`, this.width / 2, 43);

    ctx.fillStyle = CONFIG.COLORS.gold;
    ctx.font = '400 12px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(
      `${cfg.subtitle}  •  Click nodes to wind thread  •  Keys 1–5 switch level`,
      this.width / 2,
      62
    );
    ctx.restore();
  }
}
