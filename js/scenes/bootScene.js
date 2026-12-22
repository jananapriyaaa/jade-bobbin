import { CONFIG } from "../config.js";
import { GardenEnvironment } from "../world/gardenEnvironment.js";

/**
 * Initial scene displaying the Imperial Terrace Garden environment
 * and the Jade Bobbin title emblem. Press keys 1–5 to preview each level theme.
 */
export class BootScene {
  constructor(width, height) {
    this.width = width;
    this.height = height;
    this.angle = 0;
    this.garden = new GardenEnvironment(width, height);
  }

  update(dt, _elapsed, input) {
    this.angle += dt * 0.9;
    this.garden.update(dt, this.angle);

    if (input) {
      for (let lvl = 1; lvl <= CONFIG.LEVEL_THEMES.length; lvl++) {
        if (input.isDown(`Digit${lvl}`)) {
          this.garden.setLevel(lvl);
        }
      }
    }
  }

  render(ctx, elapsed) {
    // 1. Imperial Terrace Garden background
    this.garden.render(ctx, elapsed);

    const cx = this.width / 2;
    const cy = this.height / 2 - 22;
    const bobOffset = Math.sin(elapsed * 2.1) * 6;

    // 2. Soft jade backdrop behind the emblem for readability
    ctx.save();
    ctx.fillStyle = "rgba(14, 30, 25, 0.42)";
    this._roundRect(ctx, cx - 230, cy - 72, 460, 210, 18);
    ctx.fill();
    ctx.strokeStyle = "rgba(142, 240, 201, 0.38)";
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.restore();

    // 3. Animated Jade Bobbin emblem
    ctx.save();
    ctx.translate(cx, cy - 8 + bobOffset);
    ctx.rotate(Math.sin(this.angle) * 0.1);

    const glow = ctx.createRadialGradient(0, 0, 6, 0, 0, 62);
    glow.addColorStop(0, "rgba(142, 240, 201, 0.32)");
    glow.addColorStop(1, "rgba(142, 240, 201, 0)");
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, 62, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = CONFIG.COLORS.jadeMid;
    ctx.fillRect(-24, -22, 48, 44);

    ctx.strokeStyle = CONFIG.COLORS.jadeDark;
    ctx.lineWidth = 2;
    for (let y = -14; y <= 14; y += 7) {
      ctx.beginPath();
      ctx.moveTo(-24, y);
      ctx.lineTo(24, y);
      ctx.stroke();
    }

    ctx.fillStyle = CONFIG.COLORS.jadeLight;
    ctx.strokeStyle = CONFIG.COLORS.gold;
    ctx.lineWidth = 2;

    this._roundRect(ctx, -34, -32, 68, 12, 5);
    ctx.fill();
    ctx.stroke();

    this._roundRect(ctx, -34, 20, 68, 12, 5);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // 4. Title & current garden theme indicator
    const theme = this.garden.theme;
    ctx.save();
    ctx.textAlign = "center";
    ctx.fillStyle = CONFIG.COLORS.textPrimary;
    ctx.font = '600 40px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(CONFIG.TITLE.toUpperCase(), cx, cy + 72);

    ctx.fillStyle = CONFIG.COLORS.gold;
    ctx.font = '500 15px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(
      `Imperial Terrace Garden  •  Level ${theme.id}: ${theme.name}`,
      cx,
      cy + 100
    );

    ctx.fillStyle = CONFIG.COLORS.textMuted;
    ctx.font = '400 13px "Segoe UI", system-ui, sans-serif';
    ctx.fillText("Press 1–5 to preview all five level atmospheres", cx, cy + 122);
    ctx.restore();
  }

  _roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }
}
