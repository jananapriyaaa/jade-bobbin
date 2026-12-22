import { CONFIG } from "../config.js";
import { GardenEnvironment } from "../world/gardenEnvironment.js";
import { JadeBobbin } from "../entities/jadeBobbin.js";

/**
 * Main scene combining the Imperial Terrace Garden environment
 * with the interactive Jade-Tablet Bobbin assembly and winding HUD.
 */
export class BootScene {
  constructor(width, height) {
    this.width = width;
    this.height = height;
    this.garden = new GardenEnvironment(width, height);
    this.bobbin = new JadeBobbin(width, height);
    this._prevKeys = new Set();
  }

  update(dt, elapsed, input) {
    this.garden.update(dt, elapsed);
    this.bobbin.update(dt);

    if (input) {
      for (let lvl = 1; lvl <= CONFIG.LEVEL_THEMES.length; lvl++) {
        if (input.isDown(`Digit${lvl}`)) {
          this.setLevel(lvl);
        }
      }

      this._handleEdgeKey(input, "KeyR", () => this.bobbin.resetWinding());
      this._handleEdgeKey(input, "KeyZ", () => this.bobbin.undoLastSegment());
      this._handleEdgeKey(input, "Backspace", () => this.bobbin.undoLastSegment());
    }
  }

  _handleEdgeKey(input, code, callback) {
    const down = input.isDown(code);
    const wasDown = this._prevKeys.has(code);
    if (down && !wasDown) callback();
    if (down) this._prevKeys.add(code);
    else this._prevKeys.delete(code);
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
    this.garden.render(ctx, elapsed);
    this.bobbin.render(ctx, elapsed);
    this._renderTopHud(ctx);
    this._renderBottomHud(ctx);
  }

  _renderTopHud(ctx) {
    const theme = this.garden.theme;
    const cfg = this.bobbin.config;

    ctx.save();
    ctx.fillStyle = "rgba(12, 28, 23, 0.68)";
    ctx.beginPath();
    ctx.roundRect(this.width / 2 - 245, 16, 490, 52, 12);
    ctx.fill();
    ctx.strokeStyle = "rgba(232, 200, 125, 0.48)";
    ctx.lineWidth = 1.2;
    ctx.stroke();

    ctx.textAlign = "center";
    ctx.fillStyle = CONFIG.COLORS.textPrimary;
    ctx.font = '600 19px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(`JADE BOBBIN  •  Level ${theme.id}: ${theme.name}`, this.width / 2, 39);

    ctx.fillStyle = CONFIG.COLORS.gold;
    ctx.font = '400 12px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(
      `${cfg.subtitle}  •  Keys 1–5 Level  •  Z Undo  •  R Reset`,
      this.width / 2,
      58
    );
    ctx.restore();
  }

  _renderBottomHud(ctx) {
    const panelW = 560;
    const panelH = 66;
    const px = (this.width - panelW) / 2;
    const py = this.height - panelH - 18;

    const spoolPct = Math.round(this.bobbin.spoolRatio * 100);
    const tensionPct = Math.round(this.bobbin.tension * 100);
    const highTension = this.bobbin.tension > 0.72;

    ctx.save();
    ctx.fillStyle = "rgba(12, 28, 23, 0.74)";
    ctx.beginPath();
    ctx.roundRect(px, py, panelW, panelH, 12);
    ctx.fill();
    ctx.strokeStyle = "rgba(142, 240, 201, 0.35)";
    ctx.lineWidth = 1.2;
    ctx.stroke();

    // Spool meter
    this._drawMeter(ctx, px + 22, py + 16, 175, "SPOOL", `${spoolPct}%`, this.bobbin.spoolRatio, "#6be3b5");

    // Tension meter
    this._drawMeter(
      ctx,
      px + 222,
      py + 16,
      175,
      "TENSION",
      `${tensionPct}%`,
      this.bobbin.tension,
      highTension ? "#f5a85c" : "#f2d58a"
    );

    // Sequence count badge
    ctx.textAlign = "right";
    ctx.fillStyle = CONFIG.COLORS.textMuted;
    ctx.font = '600 11px "Segoe UI", system-ui, sans-serif';
    ctx.fillText("SEQUENCE", px + panelW - 22, py + 24);
    ctx.fillStyle = CONFIG.COLORS.textPrimary;
    ctx.font = '700 16px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(`${this.bobbin.sequence.length} nodes`, px + panelW - 22, py + 43);

    // Live feedback status line
    if (this.bobbin.feedbackText) {
      ctx.textAlign = "center";
      ctx.fillStyle = this.bobbin.feedbackColor;
      ctx.font = '500 12px "Segoe UI", system-ui, sans-serif';
      ctx.fillText(this.bobbin.feedbackText, this.width / 2, py + panelH - 10);
    }

    ctx.restore();
  }

  _drawMeter(ctx, x, y, w, label, valueText, ratio, color) {
    ctx.textAlign = "left";
    ctx.fillStyle = CONFIG.COLORS.textMuted;
    ctx.font = '600 11px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(label, x, y + 6);

    ctx.textAlign = "right";
    ctx.fillStyle = CONFIG.COLORS.textPrimary;
    ctx.fillText(valueText, x + w, y + 6);

    const barY = y + 12;
    const barH = 8;
    ctx.fillStyle = "rgba(255, 255, 255, 0.12)";
    ctx.beginPath();
    ctx.roundRect(x, barY, w, barH, 4);
    ctx.fill();

    const fillW = Math.max(0, Math.min(w, w * ratio));
    if (fillW > 0) {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.roundRect(x, barY, fillW, barH, 4);
      ctx.fill();
    }
  }
}
