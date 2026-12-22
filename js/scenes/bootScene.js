import { CONFIG } from "../config.js";

/**
 * Initial Phase 1 scene demonstrating the running game loop and renderer.
 */
export class BootScene {
  constructor(width, height) {
    this.width = width;
    this.height = height;
    this.angle = 0;
  }

  update(dt) {
    this.angle += dt * 0.9;
  }

  render(ctx, elapsed) {
    const cx = this.width / 2;
    const cy = this.height / 2 - 24;
    const bobOffset = Math.sin(elapsed * 2.2) * 8;

    // Animated jade bobbin emblem
    ctx.save();
    ctx.translate(cx, cy + bobOffset);
    ctx.rotate(Math.sin(this.angle) * 0.12);

    // Soft glow
    const glow = ctx.createRadialGradient(0, 0, 8, 0, 0, 74);
    glow.addColorStop(0, "rgba(142, 240, 201, 0.28)");
    glow.addColorStop(1, "rgba(142, 240, 201, 0)");
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, 74, 0, Math.PI * 2);
    ctx.fill();

    // Thread wrap (core)
    ctx.fillStyle = CONFIG.COLORS.jadeMid;
    ctx.fillRect(-28, -26, 56, 52);

    // Subtle thread lines
    ctx.strokeStyle = CONFIG.COLORS.jadeDark;
    ctx.lineWidth = 2;
    for (let y = -18; y <= 18; y += 9) {
      ctx.beginPath();
      ctx.moveTo(-28, y);
      ctx.lineTo(28, y);
      ctx.stroke();
    }

    // Top and bottom bobbin flanges
    ctx.fillStyle = CONFIG.COLORS.jadeLight;
    ctx.strokeStyle = CONFIG.COLORS.gold;
    ctx.lineWidth = 2;

    this._roundRect(ctx, -40, -38, 80, 14, 6);
    ctx.fill();
    ctx.stroke();

    this._roundRect(ctx, -40, 24, 80, 14, 6);
    ctx.fill();
    ctx.stroke();

    ctx.restore();

    // Title & status text
    ctx.save();
    ctx.textAlign = "center";
    ctx.fillStyle = CONFIG.COLORS.textPrimary;
    ctx.font = '600 44px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(CONFIG.TITLE.toUpperCase(), cx, cy + 92);

    ctx.fillStyle = CONFIG.COLORS.textMuted;
    ctx.font = '400 16px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(
      "Phase 1 Ready • Canvas, Game Loop & Renderer Initialized",
      cx,
      cy + 126
    );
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
