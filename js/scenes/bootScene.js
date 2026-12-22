import { CONFIG } from "../config.js";
import { GardenEnvironment } from "../world/gardenEnvironment.js";
import { JadeBobbin } from "../entities/jadeBobbin.js";
import { AudioEngine } from "../core/audio.js";

/**
 * Main scene combining the Imperial Terrace Garden environment,
 * the interactive Jade-Tablet Bobbin assembly, and the Pattern Reference Card.
 */
export class BootScene {
  constructor(width, height) {
    this.width = width;
    this.height = height;
    this.garden = new GardenEnvironment(width, height);
    this.bobbin = new JadeBobbin(width, height);
    this.audio = new AudioEngine();
    this.particles = [];
    this._wasCompleted = false;
    this._prevKeys = new Set();
    this.levelTimer = 0;
    this.screenMode = "menu"; // "menu" | "playing" | "paused"
    this.unlockedLevel = Number(sessionStorage.getItem("jb_unlocked") || 1);
    this.levelScores = JSON.parse(sessionStorage.getItem("jb_scores") || "{}");
    this.hoveredButton = null;
    this.buttons = [
      { id: "undo", label: "Undo (Z)", x: 32, y: this.height - 84, w: 94, h: 40 },
      { id: "reset", label: "Reset (R)", x: 134, y: this.height - 84, w: 94, h: 40 },
      { id: "menu", label: "Menu", x: 236, y: this.height - 84, w: 92, h: 40 },
    ];
  }

  update(dt, elapsed, input) {
    this.garden.update(dt, elapsed);
    this.audio.update(dt);

    if (input) {
      this._handleEdgeKey(input, "KeyM", () => this.audio.toggleMute());
      this._handleEdgeKey(input, "KeyP", () => this._togglePause());
      this._handleEdgeKey(input, "Escape", () => this._togglePause());
    }

    if (this.screenMode !== "playing") {
      return;
    }

    this.bobbin.update(dt);

    // Trigger celebratory jade-gold particle burst on level completion
    if (this.bobbin.completed && !this._wasCompleted) {
      this._wasCompleted = true;
      this.audio.playComplete();
      this._spawnBurst(this.bobbin.x + this.bobbin.width / 2, this.bobbin.y + this.bobbin.height / 2, 36);
    } else if (!this.bobbin.completed) {
      this._wasCompleted = false;
    }

    // Update celebration particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 120 * dt;
      p.life -= dt;
      if (p.life <= 0) this.particles.splice(i, 1);
    }

    if (this.bobbin.gameState === "playing") {
      this.levelTimer += dt;
    } else if (this.bobbin.completed) {
      const lvl = this.garden.theme.id;
      if (this.levelScores[lvl] === undefined) {
        this.levelScores[lvl] = this.bobbin.levelScore || this.bobbin.efficiencyBonus;
        this.unlockedLevel = Math.max(this.unlockedLevel, Math.min(CONFIG.LEVEL_THEMES.length, lvl + 1));
        sessionStorage.setItem("jb_unlocked", String(this.unlockedLevel));
        sessionStorage.setItem("jb_scores", JSON.stringify(this.levelScores));
      }
    }

    if (input) {
      for (let lvl = 1; lvl <= CONFIG.LEVEL_THEMES.length; lvl++) {
        if (input.isDown(`Digit${lvl}`)) {
          this.setLevel(lvl);
        }
      }

      this._handleEdgeKey(input, "KeyM", () => this.audio.toggleMute());
      this._handleEdgeKey(input, "KeyR", () => {
        this.audio.unlock();
        this.bobbin.resetWinding();
        this.audio.playUndo();
      });
      this._handleEdgeKey(input, "KeyZ", () => this.bobbin.undoLastSegment());
      this._handleEdgeKey(input, "KeyU", () => this.bobbin.undoLastSegment());
      this._handleEdgeKey(input, "Backspace", () => this.bobbin.undoLastSegment());
      this._handleEdgeKey(input, "ArrowRight", () => this.bobbin.cycleFocus(1));
      this._handleEdgeKey(input, "ArrowDown", () => this.bobbin.cycleFocus(1));
      this._handleEdgeKey(input, "ArrowLeft", () => this.bobbin.cycleFocus(-1));
      this._handleEdgeKey(input, "ArrowUp", () => this.bobbin.cycleFocus(-1));
      this._handleEdgeKey(input, "Tab", () => this.bobbin.cycleFocus(1));
      this._handleEdgeKey(input, "Space", () => {
        if (this.bobbin.completed) {
          this.setLevel((this.garden.theme.id % CONFIG.LEVEL_THEMES.length) + 1);
        } else {
          this.bobbin.windToFocused();
        }
      });
      this._handleEdgeKey(input, "Enter", () => {
        if (this.bobbin.completed) {
          const next = (this.garden.theme.id % CONFIG.LEVEL_THEMES.length) + 1;
          this.setLevel(next);
        } else {
          this.bobbin.windToFocused();
        }
      });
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
    this.levelTimer = 0;
  }

  _formatTime(seconds) {
    const s = Math.floor(seconds);
    const mins = Math.floor(s / 60);
    const secs = s % 60;
    return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  }

  _togglePause() {
    if (this.screenMode === "playing") this.screenMode = "paused";
    else if (this.screenMode === "paused") this.screenMode = "playing";
  }

  _startLevel(levelNumber) {
    this.garden.setLevel(levelNumber);
    this.bobbin.loadLevel(levelNumber);
    this.levelTimer = 0;
    this.screenMode = "playing";
  }

  _hitButton(x, y) {
    if (this.screenMode !== "playing") return null;
    for (const b of this.buttons) {
      if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) {
        return b;
      }
    }
    return null;
  }

  handlePointerMove(x, y) {
    const overBtn = this._hitButton(x, y);
    this.hoveredButton = overBtn ? overBtn.id : null;
    const overNode = this.bobbin.handlePointerMove(x, y);
    const canvas = document.getElementById("game-canvas");
    if (canvas) {
      canvas.style.cursor = overBtn || overNode ? "pointer" : "default";
    }
  }

  handlePointerDown(x, y) {
    this.audio.unlock();

    // Main Menu clicks (Play + Level Select 1–5)
    if (this.screenMode === "menu") {
      const cx = this.width / 2;
      if (x >= cx - 105 && x <= cx + 105 && y >= 278 && y <= 326) {
        this._startLevel(Math.min(this.unlockedLevel, 5));
        this.audio.playWind();
        return;
      }
      for (let i = 0; i < 5; i++) {
        const bx = cx - 190 + i * 78;
        const by = 362;
        if (x >= bx && x <= bx + 66 && y >= by && y <= by + 44) {
          this._startLevel(i + 1);
          this.audio.playWind();
          return;
        }
      }
      return;
    }

    // Pause Menu clicks
    if (this.screenMode === "paused") {
      const cx = this.width / 2;
      if (x >= cx - 95 && x <= cx + 95 && y >= 256 && y <= 298) {
        this.screenMode = "playing";
      } else if (x >= cx - 95 && x <= cx + 95 && y >= 310 && y <= 352) {
        this._startLevel(this.garden.theme.id);
      } else if (x >= cx - 95 && x <= cx + 95 && y >= 364 && y <= 406) {
        this.screenMode = "menu";
      }
      return;
    }

    const btn = this._hitButton(x, y);
    if (btn) {
      if (btn.id === "undo") {
        this.bobbin.undoLastSegment();
        this.audio.playUndo();
      } else if (btn.id === "reset") {
        this.bobbin.resetWinding();
        this.levelTimer = 0;
        this.audio.playUndo();
      } else if (btn.id === "menu") {
        this.screenMode = "menu";
        this.audio.playUndo();
      }
      return;
    }
    const prevMoves = this.bobbin.stats.moves;
    const prevInvalid = this.bobbin.stats.invalidAttempts;
    this.bobbin.handlePointerDown(x, y);
    if (this.bobbin.stats.moves > prevMoves) this.audio.playWind();
    else if (this.bobbin.stats.invalidAttempts > prevInvalid) this.audio.playWarning();
  }

  _spawnBurst(cx, cy, count = 28) {
    const colors = ["#8ef0c9", "#f5d88c", "#ffbfd0", "#eefaf4"];
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 70 + Math.random() * 190;
      this.particles.push({
        x: cx,
        y: cy,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 40,
        size: 3 + Math.random() * 4,
        color: colors[i % colors.length],
        life: 0.7 + Math.random() * 0.65,
      });
    }
  }

  render(ctx, elapsed) {
    this.garden.render(ctx, elapsed);

    if (this.screenMode === "menu") {
      this._renderMainMenu(ctx, elapsed);
      return;
    }

    this._renderReferenceCard(ctx, elapsed);
    this.bobbin.render(ctx, elapsed);
    this._renderTutorialCallout(ctx, elapsed);
    this._renderActionButtons(ctx);
    this._renderTopHud(ctx);
    this._renderBottomHud(ctx);
    this._renderParticles(ctx);

    if (this.screenMode === "paused") {
      this._renderPauseOverlay(ctx);
    } else if (this.bobbin.gameState === "failed_spool" || this.bobbin.gameState === "failed_shadow") {
      this._renderLoseOverlay(ctx);
    } else if (this.bobbin.completed && !this.bobbin.config.isFinal) {
      this._renderLevelVictoryOverlay(ctx);
    } else {
      this._renderFinalVictory(ctx, elapsed);
    }
  }

  _renderMainMenu(ctx, elapsed) {
    const cx = this.width / 2;
    const pulse = 0.85 + Math.sin(elapsed * 2.2) * 0.15;

    ctx.save();
    ctx.fillStyle = "rgba(8, 22, 18, 0.72)";
    ctx.beginPath();
    ctx.roundRect(cx - 260, 128, 520, 316, 22);
    ctx.fill();
    ctx.strokeStyle = "rgba(232, 200, 125, 0.72)";
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.textAlign = "center";
    ctx.fillStyle = "#8ef0c9";
    ctx.font = '600 13px "Segoe UI", system-ui, sans-serif';
    ctx.fillText("IMPERIAL TERRACE PUZZLE", cx, 174);

    ctx.fillStyle = "#eefaf4";
    ctx.font = '700 44px "Segoe UI", system-ui, sans-serif';
    ctx.fillText("JADE BOBBIN", cx, 226);

    ctx.fillStyle = "rgba(238, 250, 244, 0.76)";
    ctx.font = '400 13.5px "Segoe UI", system-ui, sans-serif';
    ctx.fillText("Wind silk thread across five imperial garden sanctuaries", cx, 256);

    // Play Button
    ctx.fillStyle = `rgba(62, 180, 137, ${0.88 + 0.12 * pulse})`;
    ctx.beginPath();
    ctx.roundRect(cx - 105, 278, 210, 48, 12);
    ctx.fill();
    ctx.strokeStyle = "#f5d88c";
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = "#092119";
    ctx.font = '700 18px "Segoe UI", system-ui, sans-serif';
    ctx.fillText("PLAY", cx, 309);

    // Level Select Label
    ctx.fillStyle = CONFIG.COLORS.gold;
    ctx.font = '600 11.5px "Segoe UI", system-ui, sans-serif';
    ctx.fillText("SELECT LEVEL", cx, 350);

    for (let i = 0; i < 5; i++) {
      const lvl = i + 1;
      const bx = cx - 190 + i * 78;
      const by = 362;
      const done = this.levelScores[lvl] !== undefined;
      ctx.fillStyle = done ? "rgba(42, 108, 86, 0.92)" : "rgba(18, 44, 36, 0.9)";
      ctx.beginPath();
      ctx.roundRect(bx, by, 66, 44, 10);
      ctx.fill();
      ctx.strokeStyle = done ? "#f5d88c" : "rgba(142, 240, 201, 0.45)";
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.fillStyle = "#eefaf4";
      ctx.font = '700 15px "Segoe UI", system-ui, sans-serif';
      ctx.fillText(`${lvl}`, bx + 33, by + 23);
      ctx.fillStyle = done ? "#f5d88c" : "rgba(238, 250, 244, 0.55)";
      ctx.font = '500 9.5px "Segoe UI", system-ui, sans-serif';
      ctx.fillText(done ? "DONE" : "PLAY", bx + 33, by + 36);
    }
    ctx.restore();
  }

  _renderPauseOverlay(ctx) {
    const cx = this.width / 2;
    ctx.save();
    ctx.fillStyle = "rgba(6, 18, 14, 0.72)";
    ctx.fillRect(0, 0, this.width, this.height);

    ctx.fillStyle = "rgba(12, 34, 27, 0.95)";
    ctx.strokeStyle = "#f5d88c";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(cx - 160, 182, 320, 250, 18);
    ctx.fill();
    ctx.stroke();

    ctx.textAlign = "center";
    ctx.fillStyle = "#eefaf4";
    ctx.font = '700 26px "Segoe UI", system-ui, sans-serif';
    ctx.fillText("PAUSED", cx, 228);

    const items = [
      { label: "Resume (P)", y: 256 },
      { label: "Restart Level (R)", y: 310 },
      { label: "Main Menu", y: 364 },
    ];
    for (const item of items) {
      ctx.fillStyle = "rgba(32, 86, 68, 0.9)";
      ctx.beginPath();
      ctx.roundRect(cx - 95, item.y, 190, 42, 10);
      ctx.fill();
      ctx.strokeStyle = "rgba(142, 240, 201, 0.55)";
      ctx.lineWidth = 1.4;
      ctx.stroke();
      ctx.fillStyle = "#eefaf4";
      ctx.font = '600 14px "Segoe UI", system-ui, sans-serif';
      ctx.fillText(item.label, cx, item.y + 26);
    }
    ctx.restore();
  }

  _renderLevelVictoryOverlay(ctx) {
    const cx = this.width / 2;
    ctx.save();
    ctx.fillStyle = "rgba(12, 34, 27, 0.9)";
    ctx.strokeStyle = "#f5d88c";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(cx - 190, 18, 380, 50, 12);
    ctx.fill();
    ctx.stroke();

    ctx.textAlign = "center";
    ctx.fillStyle = "#f5d88c";
    ctx.font = '700 14px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(
      `Level ${this.garden.theme.id} Complete!  +${this.bobbin.levelScore || this.bobbin.efficiencyBonus} pts  •  Press Enter`,
      cx,
      48
    );
    ctx.restore();
  }

  _renderLoseOverlay(ctx) {
    const cx = this.width / 2;
    const reason =
      this.bobbin.gameState === "failed_shadow"
        ? "Shadow Caught the Bobbin"
        : "Thread Spool Empty";

    ctx.save();
    ctx.fillStyle = "rgba(42, 14, 18, 0.9)";
    ctx.strokeStyle = "#ff9a9a";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(cx - 210, 18, 420, 50, 12);
    ctx.fill();
    ctx.stroke();

    ctx.textAlign = "center";
    ctx.fillStyle = "#ffb8b8";
    ctx.font = '700 14px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(`${reason}  •  Press R to Restart`, cx, 48);
    ctx.restore();
  }

  _renderParticles(ctx) {
    ctx.save();
    for (const p of this.particles) {
      ctx.globalAlpha = Math.max(0, Math.min(1, p.life));
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  _renderFinalVictory(ctx, elapsed) {
    if (!this.bobbin.completed || !this.bobbin.config.isFinal) return;

    const pulse = 0.85 + Math.sin(elapsed * 3.2) * 0.15;
    const cx = this.width / 2;
    const cy = this.height / 2;

    ctx.save();
    ctx.fillStyle = "rgba(8, 22, 18, 0.78)";
    ctx.fillRect(0, 0, this.width, this.height);

    // Radiant jade-gold halo
    const grad = ctx.createRadialGradient(cx, cy, 24, cx, cy, 240 * pulse);
    grad.addColorStop(0, "rgba(245, 216, 140, 0.42)");
    grad.addColorStop(0.55, "rgba(142, 240, 201, 0.22)");
    grad.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(cx, cy, 240 * pulse, 0, Math.PI * 2);
    ctx.fill();

    // Victory card
    ctx.fillStyle = "rgba(12, 34, 27, 0.94)";
    ctx.strokeStyle = "#f5d88c";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(cx - 240, cy - 92, 480, 184, 20);
    ctx.fill();
    ctx.stroke();

    ctx.textAlign = "center";
    ctx.fillStyle = "#f5d88c";
    ctx.font = '700 13px "Segoe UI", system-ui, sans-serif';
    ctx.fillText("ACHIEVEMENT UNLOCKED", cx, cy - 52);

    ctx.fillStyle = "#eefaf4";
    ctx.font = '700 28px "Segoe UI", system-ui, sans-serif';
    ctx.fillText("Master of the Jade Bobbin", cx, cy - 12);

    ctx.fillStyle = "#8ef0c9";
    ctx.font = '600 15px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(
      `Final Score: ${this.bobbin.totalScore}  •  Time: ${this._formatTime(this.levelTimer)}`,
      cx,
      cy + 26
    );

    ctx.fillStyle = "rgba(238, 250, 244, 0.78)";
    ctx.font = '400 12.5px "Segoe UI", system-ui, sans-serif';
    ctx.fillText("Press R to replay  •  Press Enter to start from Level 1", cx, cy + 62);
    ctx.restore();
  }

  _renderTutorialCallout(ctx, elapsed) {
    const cfg = this.bobbin.config;
    if (!cfg.tutorial || this.bobbin.completed) return;

    const targetNode = this.bobbin.nodes.find((n) => n.type === "seal");
    if (!targetNode) return;

    const bob = Math.sin(elapsed * 3.5) * 4;
    const bx = targetNode.px;
    const by = targetNode.py - targetNode.radius - 32 + bob;

    ctx.save();
    // Subtle pill prompt above the destination node
    ctx.fillStyle = "rgba(12, 30, 24, 0.9)";
    ctx.beginPath();
    ctx.roundRect(bx - 66, by - 16, 132, 24, 8);
    ctx.fill();
    ctx.strokeStyle = "#f5d88c";
    ctx.lineWidth = 1.4;
    ctx.stroke();

    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#f5d88c";
    ctx.font = '600 11.5px "Segoe UI", system-ui, sans-serif';
    ctx.fillText("Click here to wind", bx, by - 4);

    // Downward pointer arrow
    ctx.beginPath();
    ctx.moveTo(bx - 5, by + 8);
    ctx.lineTo(bx + 5, by + 8);
    ctx.lineTo(bx, by + 15);
    ctx.closePath();
    ctx.fillStyle = "#f5d88c";
    ctx.fill();
    ctx.restore();
  }

  _renderActionButtons(ctx) {
    ctx.save();
    for (const b of this.buttons) {
      const hovered = this.hoveredButton === b.id;
      ctx.fillStyle = hovered ? "rgba(42, 108, 86, 0.92)" : "rgba(12, 30, 24, 0.78)";
      ctx.beginPath();
      ctx.roundRect(b.x, b.y, b.w, b.h, 10);
      ctx.fill();
      ctx.strokeStyle = hovered ? "#f5d88c" : "rgba(142, 240, 201, 0.4)";
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = CONFIG.COLORS.textPrimary;
      ctx.font = '600 13px "Segoe UI", system-ui, sans-serif';
      ctx.fillText(b.label, b.x + b.w / 2, b.y + b.h / 2 + 0.5);
    }
    ctx.restore();
  }

  _renderReferenceCard(ctx, elapsed) {
    const cfg = this.bobbin.config;
    const x = 32;
    const y = this.bobbin.y;
    const w = 296;
    const h = 300;

    ctx.save();
    ctx.fillStyle = "rgba(12, 30, 24, 0.78)";
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 18);
    ctx.fill();
    ctx.strokeStyle = this.bobbin.completed
      ? "rgba(245, 216, 140, 0.9)"
      : "rgba(232, 200, 125, 0.45)";
    ctx.lineWidth = this.bobbin.completed ? 2.5 : 1.5;
    ctx.stroke();

    // Header
    ctx.textAlign = "center";
    ctx.fillStyle = CONFIG.COLORS.gold;
    ctx.font = '600 12px "Segoe UI", system-ui, sans-serif';
    ctx.fillText("TARGET SEAM PATTERN", x + w / 2, y + 28);

    ctx.fillStyle = CONFIG.COLORS.textPrimary;
    ctx.font = '500 13px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(cfg.subtitle, x + w / 2, y + 48);

    // Mini tablet diagram area
    const mx = x + 26;
    const my = y + 66;
    const mw = w - 52;
    const mh = 172;

    ctx.fillStyle = "rgba(20, 56, 45, 0.92)";
    ctx.beginPath();
    ctx.roundRect(mx, my, mw, mh, 12);
    ctx.fill();
    ctx.strokeStyle = "rgba(142, 240, 201, 0.28)";
    ctx.lineWidth = 1.2;
    ctx.stroke();

    const pos = new Map();
    for (const n of cfg.nodes) {
      pos.set(n.id, {
        px: mx + 22 + n.x * (mw - 44),
        py: my + 22 + n.y * (mh - 44),
        type: n.type,
        label: n.label,
      });
    }

    // Faint background channels
    ctx.strokeStyle = "rgba(142, 240, 201, 0.14)";
    ctx.lineWidth = 2;
    for (const [aId, bId] of cfg.edges) {
      const a = pos.get(aId);
      const b = pos.get(bId);
      if (!a || !b) continue;
      ctx.beginPath();
      ctx.moveTo(a.px, a.py);
      ctx.lineTo(b.px, b.py);
      ctx.stroke();
    }

    // Highlighted required pattern
    const pat = cfg.targetPattern || [];
    if (pat.length >= 2) {
      const glow = 0.72 + Math.sin(elapsed * 2.5) * 0.22;
      ctx.strokeStyle = `rgba(142, 240, 201, ${0.42 * glow})`;
      ctx.lineWidth = 8;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.beginPath();
      pat.forEach((id, i) => {
        const p = pos.get(id);
        if (i === 0) ctx.moveTo(p.px, p.py);
        else ctx.lineTo(p.px, p.py);
      });
      ctx.stroke();

      ctx.strokeStyle = "#f5dc93";
      ctx.lineWidth = 2.8;
      ctx.stroke();
    }

    // Mini nodes
    for (const [, p] of pos) {
      const inTarget = pat.includes(p.id);
      ctx.fillStyle =
        p.type === "anchor"
          ? "#f2cb72"
          : p.type === "seal"
          ? "#e38ea5"
          : inTarget
          ? "#8ef0c9"
          : "#3e7863";
      ctx.beginPath();
      ctx.arc(p.px, p.py, p.type === "anchor" || p.type === "seal" ? 9 : 7, 0, Math.PI * 2);
      ctx.fill();
    }

    // Objective footer text
    ctx.textAlign = "center";
    ctx.fillStyle = this.bobbin.completed ? "#f5d88c" : CONFIG.COLORS.textMuted;
    ctx.font = '500 11.5px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(
      this.bobbin.completed
        ? "Seal Completed! Press Enter for next level."
        : cfg.objective,
      x + w / 2,
      y + h - 30
    );

    // Match counter
    const totalSeams = this.bobbin.targetEdges.size;
    if (this.bobbin.completed) {
      ctx.fillStyle = "#f5d88c";
      ctx.font = '700 13px "Segoe UI", system-ui, sans-serif';
      ctx.fillText(
        `${"★".repeat(this.bobbin.efficiencyStars)}${"☆".repeat(3 - this.bobbin.efficiencyStars)}  +${this.bobbin.efficiencyBonus} pts`,
        x + w / 2,
        y + h - 12
      );
    } else {
      ctx.fillStyle = this.bobbin.incorrectCount > 0 ? "#ff9a9a" : "#8ef0c9";
      ctx.font = '600 12px "Segoe UI", system-ui, sans-serif';
      ctx.fillText(
        `Matched: ${this.bobbin.correctCount}/${totalSeams} seams`,
        x + w / 2,
        y + h - 12
      );
    }

    ctx.restore();
  }

  _renderTopHud(ctx) {
    const theme = this.garden.theme;
    const cfg = this.bobbin.config;
    const barW = 896;
    const barX = (this.width - barW) / 2;

    ctx.save();
    ctx.fillStyle = "rgba(10, 24, 20, 0.84)";
    ctx.beginPath();
    ctx.roundRect(barX, 16, barW, 54, 12);
    ctx.fill();
    ctx.strokeStyle = this.bobbin.completed
      ? "rgba(245, 216, 140, 0.85)"
      : this.bobbin.spoolDepleted
      ? "rgba(255, 138, 138, 0.75)"
      : "rgba(232, 200, 125, 0.48)";
    ctx.lineWidth = 1.4;
    ctx.stroke();

    // Left: Title & Level
    ctx.textAlign = "left";
    ctx.fillStyle = CONFIG.COLORS.textPrimary;
    ctx.font = '600 18px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(`JADE BOBBIN  •  Lv.${theme.id} ${theme.name}`, barX + 18, 39);

    ctx.fillStyle = CONFIG.COLORS.gold;
    ctx.font = '400 12px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(cfg.objective, barX + 18, 57);

    // Subtle divider before right-side readouts
    ctx.strokeStyle = "rgba(142, 240, 201, 0.2)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(barX + barW - 182, 26);
    ctx.lineTo(barX + barW - 182, 60);
    ctx.moveTo(barX + barW - 92, 26);
    ctx.lineTo(barX + barW - 92, 60);
    ctx.stroke();

    // Right: Timer & Seam progress readouts
    ctx.textAlign = "right";
    ctx.fillStyle = CONFIG.COLORS.textMuted;
    ctx.font = '600 10.5px "Segoe UI", system-ui, sans-serif';
    ctx.fillText("TIMER", barX + barW - 108, 32);
    ctx.fillText("SEAMS", barX + barW - 20, 32);

    ctx.fillStyle = this.bobbin.completed ? "#f5d88c" : CONFIG.COLORS.textPrimary;
    ctx.font = '700 16px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(this._formatTime(this.levelTimer), barX + barW - 108, 52);

    ctx.fillStyle = this.bobbin.incorrectCount > 0 ? "#ff9a9a" : "#8ef0c9";
    ctx.fillText(
      `${this.bobbin.correctCount}/${this.bobbin.targetEdges.size}`,
      barX + barW - 20,
      52
    );
    ctx.restore();
  }

  _renderBottomHud(ctx) {
    const panelW = 560;
    const panelH = 66;
    const px = this.bobbin.x;
    const py = this.height - panelH - 18;

    const spoolRem = Math.round(this.bobbin.remainingThread);
    const spoolCap = Math.round(this.bobbin.spoolCapacity);
    const spoolPct = Math.round(this.bobbin.spoolRatio * 100);
    const tensionPct = Math.round(this.bobbin.tension * 100);
    const highTension = this.bobbin.tension > 0.72;

    ctx.save();
    ctx.fillStyle = "rgba(12, 28, 23, 0.74)";
    ctx.beginPath();
    ctx.roundRect(px, py, panelW, panelH, 12);
    ctx.fill();
    ctx.strokeStyle = this.bobbin.spoolDepleted
      ? "rgba(255, 138, 138, 0.65)"
      : "rgba(142, 240, 201, 0.35)";
    ctx.lineWidth = 1.2;
    ctx.stroke();

    this._drawMeter(
      ctx,
      px + 22,
      py + 16,
      195,
      "SPOOL",
      `${spoolRem}/${spoolCap} (${spoolPct}%)`,
      this.bobbin.spoolRatio,
      this.bobbin.spoolDepleted ? "#ff9a9a" : "#6be3b5"
    );

    this._drawMeter(
      ctx,
      px + 236,
      py + 16,
      165,
      "TENSION",
      `${tensionPct}%`,
      this.bobbin.tension,
      highTension ? "#f5a85c" : "#f2d58a"
    );

    ctx.textAlign = "right";
    ctx.fillStyle = CONFIG.COLORS.textMuted;
    ctx.font = '600 11px "Segoe UI", system-ui, sans-serif';
    ctx.fillText("SCORE", px + panelW - 22, py + 24);
    ctx.fillStyle = CONFIG.COLORS.gold;
    ctx.font = '700 16px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(`${this.bobbin.totalScore}`, px + panelW - 22, py + 43);

    if (this.bobbin.feedbackText) {
      ctx.textAlign = "center";
      ctx.fillStyle = this.bobbin.feedbackColor;
      ctx.font = '500 12px "Segoe UI", system-ui, sans-serif';
      ctx.fillText(this.bobbin.feedbackText, px + panelW / 2, py + panelH - 10);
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
