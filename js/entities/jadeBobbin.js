import { CONFIG } from "../config.js";
import { LEVEL_CONFIGS } from "../data/levels.js";

/**
 * Renders and manages the interactive Jade-Tablet Bobbin assembly.
 * Phase 4 adds sequential thread winding, spool consumption, dynamic
 * thread tension, live preview pathing, and invalid/overlap prevention.
 */
export class JadeBobbin {
  constructor(canvasWidth = CONFIG.WIDTH, canvasHeight = CONFIG.HEIGHT) {
    this.canvasWidth = canvasWidth;
    this.canvasHeight = canvasHeight;

    // Tablet geometry shifted slightly right to make room for the Pattern Reference Card
    this.width = 560;
    this.height = 300;
    this.x = canvasWidth - this.width - 36;
    this.y = (canvasHeight - this.height) / 2 + 8;

    this.innerPadX = 48;
    this.innerPadY = 38;

    this.levelIndex = 0;
    this.nodes = [];
    this.edges = [];
    this.targetPattern = [];
    this.targetEdges = new Set();
    this.sequence = [];
    this.woundEdges = new Set();
    this.correctCount = 0;
    this.incorrectCount = 0;
    this.hoveredNodeId = null;
    this.focusedNodeId = null;
    this.pointer = { x: 0, y: 0, active: false };

    this.spoolCapacity = 800;
    this.usedThread = 0;
    this.tension = 0; // 0..1
    this.completed = false;
    this.spoolDepleted = false;
    this.gameState = "playing"; // "playing" | "completed" | "failed_spool" | "failed_shadow"
    this.hazards = [];
    this.movingHazards = [];
    this.shadowConfig = null;
    this.shadowElapsed = 0;
    this.shadowProgress = 0; // index along this.sequence
    this.shadowPos = null;
    this.shadowActive = false;
    this.shadowCaught = false;
    this.stats = {
      moves: 0,
      undos: 0,
      invalidAttempts: 0,
    };
    this.efficiencyStars = 0;
    this.efficiencyBonus = 0;
    this.totalScore = 0;

    this.feedbackText = "";
    this.feedbackColor = "#8ef0c9";
    this.feedbackTimer = 0;
    this.lastSuccessFlash = 0;

    this.loadLevel(1);
  }

  get config() {
    return LEVEL_CONFIGS[this.levelIndex];
  }

  get activeNodeId() {
    return this.sequence.length > 0 ? this.sequence[this.sequence.length - 1] : null;
  }

  get remainingThread() {
    return Math.max(0, this.spoolCapacity - this.usedThread);
  }

  get spoolRatio() {
    return this.spoolCapacity > 0 ? this.remainingThread / this.spoolCapacity : 0;
  }

  loadLevel(levelNumber) {
    const idx = Math.max(0, Math.min(LEVEL_CONFIGS.length - 1, levelNumber - 1));
    this.levelIndex = idx;
    const cfg = LEVEL_CONFIGS[idx];

    const areaW = this.width - this.innerPadX * 2;
    const areaH = this.height - this.innerPadY * 2;

    this.nodes = cfg.nodes.map((n) => ({
      ...n,
      px: this.x + this.innerPadX + n.x * areaW,
      py: this.y + this.innerPadY + n.y * areaH,
      radius: n.type === "lotus" ? 24 : n.type === "anchor" || n.type === "seal" ? 22 : 19,
      angle: 0,
      angularVel: 0,
    }));

    this.nodeMap = new Map(this.nodes.map((n) => [n.id, n]));
    this.segmentProgress = new Map();
    this.edges = cfg.edges.map(([a, b]) => ({ a, b, key: this._edgeKey(a, b) }));
    this.targetPattern = cfg.targetPattern ? [...cfg.targetPattern] : [];
    this.targetEdges = new Set();
    for (let i = 1; i < this.targetPattern.length; i++) {
      this.targetEdges.add(this._edgeKey(this.targetPattern[i - 1], this.targetPattern[i]));
    }
    this.spoolCapacity = cfg.spoolCapacity || 900;
    this.shadowConfig = cfg.shadowHazard || null;
    this.hazards = (cfg.hazards || []).map((h) => ({
      px: this.x + this.innerPadX + h.x * areaW,
      py: this.y + this.innerPadY + h.y * areaH,
      r: h.r || 11,
      kind: h.kind || "stud",
    }));
    this.movingHazards = (cfg.movingHazards || []).map((m, i) => ({
      ax: this.x + this.innerPadX + m.x1 * areaW,
      ay: this.y + this.innerPadY + m.y1 * areaH,
      bx: this.x + this.innerPadX + m.x2 * areaW,
      by: this.y + this.innerPadY + m.y2 * areaH,
      px: this.x + this.innerPadX + m.x1 * areaW,
      py: this.y + this.innerPadY + m.y1 * areaH,
      r: m.r || 13,
      speed: m.speed || 0.7,
      phase: i * 1.4,
    }));

    this.resetWinding();
  }

  resetWinding() {
    const anchor = this.nodes.find((n) => n.type === "anchor") || this.nodes[0];
    this.sequence = anchor ? [anchor.id] : [];
    this.woundEdges = new Set();
    this.segmentProgress = new Map();
    for (const n of this.nodes) {
      n.angle = 0;
      n.angularVel = 0;
    }
    this.focusedNodeId = null;
    this.completed = false;
    this.spoolDepleted = false;
    this.shadowElapsed = 0;
    this.shadowProgress = 0;
    this.shadowPos = null;
    this.shadowActive = false;
    this.shadowCaught = false;
    this.gameState = "playing";
    this.stats = { moves: 0, undos: 0, invalidAttempts: 0 };
    this.efficiencyStars = 0;
    this.efficiencyBonus = 0;
    this._recalculateMetrics();
    this._setFeedback("Spool reset. Begin winding from the gold anchor node.", "#8ef0c9", 2.8);
  }

  undoLastSegment() {
    if (this.sequence.length <= 1) {
      this._setFeedback("Already at the starting anchor node.", "rgba(238,250,244,0.75)", 1.6);
      return;
    }
    const last = this.sequence.pop();
    const prev = this.sequence[this.sequence.length - 1];
    this.woundEdges.delete(this._edgeKey(prev, last));
    this.completed = false;
    this.spoolDepleted = false;
    this.gameState = "playing";
    this.stats.undos += 1;
    this._recalculateMetrics();
    this._setFeedback("Unwound last segment — thread returned to spool.", "#8ef0c9", 1.6);
  }

  _edgeKey(a, b) {
    return a < b ? `${a}-${b}` : `${b}-${a}`;
  }

  _segmentLength(aId, bId) {
    const a = this.nodeMap.get(aId);
    const b = this.nodeMap.get(bId);
    if (!a || !b) return 0;
    return Math.hypot(b.px - a.px, b.py - a.py);
  }

  _recalculateMetrics() {
    let total = 0;
    let turnPenalty = 0;

    for (let i = 1; i < this.sequence.length; i++) {
      total += this._segmentLength(this.sequence[i - 1], this.sequence[i]);
      if (i >= 2) {
        const p0 = this.nodeMap.get(this.sequence[i - 2]);
        const p1 = this.nodeMap.get(this.sequence[i - 1]);
        const p2 = this.nodeMap.get(this.sequence[i]);
        const v1x = p0.px - p1.px;
        const v1y = p0.py - p1.py;
        const v2x = p2.px - p1.px;
        const v2y = p2.py - p1.py;
        const m1 = Math.hypot(v1x, v1y) || 1;
        const m2 = Math.hypot(v2x, v2y) || 1;
        const dot = Math.max(-1, Math.min(1, (v1x * v2x + v1y * v2y) / (m1 * m2)));
        const angle = Math.acos(dot); // smaller angle = sharper bend = more tension
        turnPenalty += Math.max(0, (Math.PI - angle) / Math.PI) * 0.14;
      }
    }

    this.usedThread = total;
    const usageRatio = this.spoolCapacity > 0 ? total / this.spoolCapacity : 0;
    this.tension = Math.min(1, usageRatio * 0.72 + turnPenalty);

    let correct = 0;
    let incorrect = 0;
    for (const key of this.woundEdges) {
      if (this.targetEdges.has(key)) correct++;
      else incorrect++;
    }
    this.correctCount = correct;
    this.incorrectCount = incorrect;
  }

  _setFeedback(text, color = "#8ef0c9", duration = 2.0) {
    this.feedbackText = text;
    this.feedbackColor = color;
    this.feedbackTimer = duration;
  }

  update(dt) {
    if (this.feedbackTimer > 0) {
      this.feedbackTimer = Math.max(0, this.feedbackTimer - dt);
    }
    if (this.lastSuccessFlash > 0) {
      this.lastSuccessFlash = Math.max(0, this.lastSuccessFlash - dt * 2.5);
    }

    // Smooth bobbin node rotation with angular damping
    const damping = Math.exp(-3.4 * dt);
    for (const n of this.nodes) {
      n.angle += n.angularVel * dt;
      n.angularVel *= damping;
      if (Math.abs(n.angularVel) < 0.005) n.angularVel = 0;
    }

    // Animate newly wound thread segments smoothly to full tension
    const windSpeed = 4.2 - this.tension * 1.1; // tighter tension feels heavier
    for (const [key, prog] of this.segmentProgress.entries()) {
      if (prog < 1) {
        this.segmentProgress.set(key, Math.min(1, prog + windSpeed * dt));
      }
    }

    // Smoothly oscillate moving garden obstacles
    for (const m of this.movingHazards) {
      m.phase += m.speed * dt;
      const t = 0.5 + 0.5 * Math.sin(m.phase);
      m.px = m.ax + (m.bx - m.ax) * t;
      m.py = m.ay + (m.by - m.ay) * t;
    }

    // Trailing shadow hazard: retraces player's previous path after delay
    if (this.shadowConfig && this.gameState === "playing" && this.sequence.length >= 2) {
      this.shadowElapsed += dt;
      if (this.shadowElapsed >= this.shadowConfig.delay) {
        this.shadowActive = true;
        const maxIdx = this.sequence.length - 1;
        this.shadowProgress = Math.min(maxIdx, this.shadowProgress + this.shadowConfig.speed * dt);

        const segIdx = Math.min(Math.floor(this.shadowProgress), Math.max(0, maxIdx - 1));
        const localT = this.shadowProgress - segIdx;
        const a = this.nodeMap.get(this.sequence[segIdx]);
        const b = this.nodeMap.get(this.sequence[segIdx + 1]);
        if (a && b) {
          this.shadowPos = {
            x: a.px + (b.px - a.px) * localT,
            y: a.py + (b.py - a.py) * localT,
          };
        }

        if (this.shadowProgress >= maxIdx - 0.02) {
          this.shadowCaught = true;
          this.gameState = "failed_shadow";
          this._setFeedback("Shadow caught the bobbin! Press R to restart.", "#ff9a9a", 6.0);
        }
      }
    }
  }

  getAdjacentCandidateIds() {
    const activeId = this.activeNodeId;
    if (!activeId) return [];
    const ids = [];
    for (const e of this.edges) {
      if (this.woundEdges.has(e.key)) continue;
      if (e.a === activeId) ids.push(e.b);
      else if (e.b === activeId) ids.push(e.a);
    }
    return ids;
  }

  cycleFocus(direction = 1) {
    const candidates = this.getAdjacentCandidateIds();
    if (candidates.length === 0) {
      this.focusedNodeId = null;
      return;
    }
    const idx = candidates.indexOf(this.focusedNodeId);
    const nextIdx = idx === -1 ? 0 : (idx + direction + candidates.length) % candidates.length;
    this.focusedNodeId = candidates[nextIdx];
    const node = this.nodeMap.get(this.focusedNodeId);
    if (node) {
      this._setFeedback(`Selected node ${node.label} — press Space to wind.`, "#8ef0c9", 1.5);
    }
  }

  windToFocused() {
    if (!this.focusedNodeId) {
      this.cycleFocus(1);
      return;
    }
    const target = this.nodeMap.get(this.focusedNodeId);
    if (!target) return;
    this.handlePointerDown(target.px, target.py);
    this.focusedNodeId = null;
  }

  handlePointerMove(x, y) {
    this.pointer.x = x;
    this.pointer.y = y;
    this.pointer.active = true;
    const hit = this._findNodeAt(x, y);
    this.hoveredNodeId = hit ? hit.id : null;
    if (hit) this.focusedNodeId = hit.id;
    return Boolean(hit);
  }

  handlePointerDown(x, y) {
    const hit = this._findNodeAt(x, y);
    if (!hit) return;

    const currentId = this.activeNodeId;
    if (!currentId) return;

    // Clicking the previous node conveniently unwinds one step
    if (this.sequence.length >= 2 && hit.id === this.sequence[this.sequence.length - 2]) {
      this.undoLastSegment();
      return;
    }

    if (hit.id === currentId) {
      return;
    }

    const check = this._validateConnection(currentId, hit.id);
    if (!check.valid) {
      this.stats.invalidAttempts += 1;
      if (check.isHazard) {
        this.totalScore = Math.max(0, this.totalScore - 25);
        this.tension = Math.min(1, this.tension + 0.08);
      }
      this._setFeedback(check.reason, "#f29494", 2.2);
      return;
    }

    const key = this._edgeKey(currentId, hit.id);
    this.woundEdges.add(key);
    this.segmentProgress.set(key, 0);
    this.sequence.push(hit.id);
    this.stats.moves += 1;
    this._recalculateMetrics();

    // Impart smooth rotational impulse to both connected bobbin nodes
    const fromNode = this.nodeMap.get(currentId);
    if (fromNode) fromNode.angularVel += 4.2;
    hit.angularVel += 5.4;

    const isCorrectEdge = this.targetEdges.has(key);
    if (isCorrectEdge) {
      this.lastSuccessFlash = 1.0;
    }

    if (
      this.targetEdges.size > 0 &&
      this.correctCount === this.targetEdges.size &&
      this.incorrectCount === 0
    ) {
      this.completed = true;
      this.gameState = "completed";
      // Efficiency reward based on remaining spool thread
      if (this.spoolRatio >= 0.35) {
        this.efficiencyStars = 3;
        this.efficiencyBonus = 300;
      } else if (this.spoolRatio >= 0.18) {
        this.efficiencyStars = 2;
        this.efficiencyBonus = 180;
      } else {
        this.efficiencyStars = 1;
        this.efficiencyBonus = 100;
      }
      this.noMistakeBonus = this.stats.invalidAttempts === 0 ? 100 : 0;
      this.levelScore = this.efficiencyBonus + this.noMistakeBonus;
      this.totalScore += this.levelScore;
      this._setFeedback(
        `Matched! ${"★".repeat(this.efficiencyStars)} +${this.levelScore} pts${this.noMistakeBonus ? " (No-Mistake!)" : ""} • Enter for next`,
        "#f5d88c",
        6.0
      );
    } else if (this._checkSpoolDepleted()) {
      this.spoolDepleted = true;
      this.gameState = "failed_spool";
      this._setFeedback(
        "Spool empty! No thread left for next move — press Z or R.",
        "#ff9a9a",
        5.0
      );
    } else if (!isCorrectEdge) {
      this._setFeedback(
        "Off-pattern seam detected — press Z to unwind.",
        "#f29494",
        2.6
      );
    } else {
      this._setFeedback(
        `Correct seam! (${this.correctCount}/${this.targetEdges.size} matched)`,
        "#8ef0c9",
        1.8
      );
    }
  }

  _checkSpoolDepleted() {
    const activeId = this.activeNodeId;
    if (!activeId) return true;
    const candidates = this.edges.filter(
      (e) =>
        (e.a === activeId || e.b === activeId) && !this.woundEdges.has(e.key)
    );
    if (candidates.length === 0) return false;
    return candidates.every((e) => {
      const other = e.a === activeId ? e.b : e.a;
      return this._segmentLength(activeId, other) > this.remainingThread + 0.01;
    });
  }

  _validateConnection(fromId, toId) {
    if (this.completed) {
      return { valid: false, reason: "Pattern complete. Press R to rewind or 1–5 for next level." };
    }
    if (this.spoolDepleted) {
      return { valid: false, reason: "Spool empty! Press Z to unwind or R to restart level." };
    }
    if (this.shadowCaught) {
      return { valid: false, reason: "Shadow caught the bobbin! Press R to restart level." };
    }

    const key = this._edgeKey(fromId, toId);
    const exists = this.edges.some((e) => e.key === key);
    if (!exists) {
      return { valid: false, reason: "Invalid connection — follow carved jade channels." };
    }

    if (this.woundEdges.has(key)) {
      return { valid: false, reason: "Thread already wound along this channel." };
    }

    const segLen = this._segmentLength(fromId, toId);
    if (segLen > this.remainingThread + 0.01) {
      return { valid: false, reason: "Insufficient spool thread remaining." };
    }

    // Check geometric crossing against all existing wound segments
    const a = this.nodeMap.get(fromId);
    const b = this.nodeMap.get(toId);
    for (let i = 1; i < this.sequence.length; i++) {
      const cId = this.sequence[i - 1];
      const dId = this.sequence[i];
      // Ignore segments that share an endpoint with (fromId, toId)
      if (cId === fromId || cId === toId || dId === fromId || dId === toId) continue;

      const c = this.nodeMap.get(cId);
      const d = this.nodeMap.get(dId);
      if (this._segmentsIntersect(a.px, a.py, b.px, b.py, c.px, c.py, d.px, d.py)) {
        return { valid: false, reason: "Overlapping thread detected — crossing blocked." };
      }
    }

    // Check collision against tablet hazard studs & moving garden obstacles
    for (const h of this.hazards) {
      if (this._segmentHitsCircle(a.px, a.py, b.px, b.py, h.px, h.py, h.r)) {
        return {
          valid: false,
          isHazard: true,
          reason:
            h.kind === "stone"
              ? "Cracking stone counterweight blocked path (-25 pts)!"
              : "Hazard stud blocked path (-25 pts)!",
        };
      }
    }
    for (const m of this.movingHazards) {
      if (this._segmentHitsCircle(a.px, a.py, b.px, b.py, m.px, m.py, m.r)) {
        return {
          valid: false,
          isHazard: true,
          reason: "Moving garden vine blocked path (-25 pts) — wait to pass!",
        };
      }
    }

    return { valid: true };
  }

  _segmentHitsCircle(ax, ay, bx, by, cx, cy, r) {
    const abx = bx - ax;
    const aby = by - ay;
    const lenSq = abx * abx + aby * aby || 1;
    const t = Math.max(0, Math.min(1, ((cx - ax) * abx + (cy - ay) * aby) / lenSq));
    const px = ax + abx * t;
    const py = ay + aby * t;
    return Math.hypot(cx - px, cy - py) <= r;
  }

  _segmentsIntersect(ax, ay, bx, by, cx, cy, dx, dy) {
    const ccw = (p1x, p1y, p2x, p2y, p3x, p3y) =>
      (p3y - p1y) * (p2x - p1x) > (p2y - p1y) * (p3x - p1x);
    return (
      ccw(ax, ay, cx, cy, dx, dy) !== ccw(bx, by, cx, cy, dx, dy) &&
      ccw(ax, ay, bx, by, cx, cy) !== ccw(ax, ay, bx, by, dx, dy)
    );
  }

  _findNodeAt(x, y) {
    for (const n of this.nodes) {
      const dx = x - n.px;
      const dy = y - n.py;
      if (dx * dx + dy * dy <= (n.radius + 8) * (n.radius + 8)) {
        return n;
      }
    }
    return null;
  }

  render(ctx, elapsed) {
    this._drawTabletBase(ctx);
    this._drawDecorativePatterns(ctx);
    this._drawConnectionPaths(ctx);
    this._drawHazards(ctx, elapsed);
    this._drawPreviewThread(ctx);
    this._drawWoundSequence(ctx, elapsed);
    this._drawShadowHazard(ctx, elapsed);
    this._drawNodes(ctx, elapsed);
  }

  _drawShadowHazard(ctx, elapsed) {
    if (!this.shadowConfig || this.sequence.length < 2) return;

    // Pre-activation countdown ring on the anchor node
    if (!this.shadowActive && this.gameState === "playing") {
      const rem = Math.max(0, this.shadowConfig.delay - this.shadowElapsed);
      const anchor = this.nodeMap.get(this.sequence[0]);
      if (anchor) {
        ctx.save();
        ctx.strokeStyle = "rgba(186, 128, 255, 0.75)";
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(anchor.px, anchor.py, anchor.radius + 11, -Math.PI / 2, -Math.PI / 2 + (rem / this.shadowConfig.delay) * Math.PI * 2);
        ctx.stroke();

        ctx.textAlign = "center";
        ctx.fillStyle = "#e0c2ff";
        ctx.font = '700 11px "Segoe UI", system-ui, sans-serif';
        ctx.fillText(`${rem.toFixed(1)}s`, anchor.px, anchor.py - anchor.radius - 14);
        ctx.restore();
      }
      return;
    }

    if (!this.shadowPos) return;
    const pulse = 0.85 + Math.sin(elapsed * 7) * 0.15;
    ctx.save();
    ctx.translate(this.shadowPos.x, this.shadowPos.y);

    const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, 22 * pulse);
    glow.addColorStop(0, "rgba(128, 64, 196, 0.92)");
    glow.addColorStop(0.55, "rgba(58, 24, 92, 0.6)");
    glow.addColorStop(1, "rgba(24, 10, 38, 0)");
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, 22 * pulse, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#1a0b29";
    ctx.strokeStyle = "#c799ff";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  _drawHazards(ctx, elapsed) {
    for (const h of this.hazards) {
      const pulse = 0.75 + Math.sin(elapsed * 2.8 + h.px) * 0.2;
      ctx.save();
      ctx.translate(h.px, h.py);
      ctx.fillStyle = `rgba(214, 92, 92, ${0.24 * pulse})`;
      ctx.beginPath();
      ctx.arc(0, 0, h.r + 5, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = h.kind === "stone" ? "#4e5450" : "#3a1e22";
      ctx.strokeStyle = h.kind === "stone" ? "#c2c9c2" : "#e07b7b";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, h.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Fracture lines for cracking stone counterweight or X for stud
      if (h.kind === "stone") {
        ctx.strokeStyle = "#e8a87c";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(-h.r * 0.5, -h.r * 0.35);
        ctx.lineTo(0, 0.5);
        ctx.lineTo(h.r * 0.55, -h.r * 0.25);
        ctx.moveTo(0, 0.5);
        ctx.lineTo(-h.r * 0.2, h.r * 0.6);
        ctx.stroke();
      } else {
        ctx.strokeStyle = "#f2b2b2";
        ctx.lineWidth = 1.6;
        const s = h.r * 0.42;
        ctx.beginPath();
        ctx.moveTo(-s, -s);
        ctx.lineTo(s, s);
        ctx.moveTo(s, -s);
        ctx.lineTo(-s, s);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Moving garden vine obstacles
    for (const m of this.movingHazards) {
      ctx.save();
      ctx.strokeStyle = "rgba(124, 230, 160, 0.18)";
      ctx.lineWidth = 2;
      ctx.setLineDash([4, 5]);
      ctx.beginPath();
      ctx.moveTo(m.ax, m.ay);
      ctx.lineTo(m.bx, m.by);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.translate(m.px, m.py);
      ctx.fillStyle = "rgba(74, 148, 92, 0.35)";
      ctx.beginPath();
      ctx.arc(0, 0, m.r + 6, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#2d5938";
      ctx.strokeStyle = "#a3e89c";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, m.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Leaf cross mark
      ctx.strokeStyle = "#e8f7d2";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-m.r * 0.45, 0);
      ctx.lineTo(m.r * 0.45, 0);
      ctx.moveTo(0, -m.r * 0.45);
      ctx.lineTo(0, m.r * 0.45);
      ctx.stroke();
      ctx.restore();
    }
  }

  _drawTabletBase(ctx) {
    const { x, y, width, height } = this;

    ctx.save();
    ctx.shadowColor = "rgba(6, 18, 14, 0.55)";
    ctx.shadowBlur = 28;
    ctx.shadowOffsetY = 12;

    const rimGrad = ctx.createLinearGradient(x, y, x + width, y + height);
    rimGrad.addColorStop(0, "#1c4b3c");
    rimGrad.addColorStop(0.5, "#2f7a61");
    rimGrad.addColorStop(1, "#163b2f");
    ctx.fillStyle = rimGrad;
    this._roundRect(ctx, x, y, width, height, 22);
    ctx.fill();
    ctx.restore();

    ctx.save();
    const faceGrad = ctx.createLinearGradient(x, y, x, y + height);
    faceGrad.addColorStop(0, "rgba(38, 102, 82, 0.94)");
    faceGrad.addColorStop(0.5, "rgba(25, 76, 61, 0.96)");
    faceGrad.addColorStop(1, "rgba(18, 56, 45, 0.97)");
    ctx.fillStyle = faceGrad;
    this._roundRect(ctx, x + 10, y + 10, width - 20, height - 20, 15);
    ctx.fill();

    ctx.strokeStyle = "rgba(232, 200, 125, 0.65)";
    ctx.lineWidth = 2;
    this._roundRect(ctx, x + 10, y + 10, width - 20, height - 20, 15);
    ctx.stroke();

    const sheen = ctx.createLinearGradient(x, y, x + width * 0.6, y + height * 0.6);
    sheen.addColorStop(0, "rgba(170, 248, 220, 0.14)");
    sheen.addColorStop(0.5, "rgba(170, 248, 220, 0.03)");
    sheen.addColorStop(1, "rgba(170, 248, 220, 0)");
    ctx.fillStyle = sheen;
    this._roundRect(ctx, x + 10, y + 10, width - 20, height - 20, 15);
    ctx.fill();
    ctx.restore();
  }

  _drawDecorativePatterns(ctx) {
    const { x, y, width, height } = this;
    ctx.save();
    ctx.strokeStyle = "rgba(142, 240, 201, 0.16)";
    ctx.lineWidth = 1.5;
    this._roundRect(ctx, x + 22, y + 22, width - 44, height - 44, 10);
    ctx.stroke();

    ctx.strokeStyle = "rgba(232, 200, 125, 0.55)";
    ctx.lineWidth = 2;
    const cs = 16;
    const pad = 18;
    const corners = [
      { cx: x + pad, cy: y + pad, sx: 1, sy: 1 },
      { cx: x + width - pad, cy: y + pad, sx: -1, sy: 1 },
      { cx: x + pad, cy: y + height - pad, sx: 1, sy: -1 },
      { cx: x + width - pad, cy: y + height - pad, sx: -1, sy: -1 },
    ];
    for (const c of corners) {
      ctx.beginPath();
      ctx.moveTo(c.cx, c.cy + c.sy * cs);
      ctx.lineTo(c.cx, c.cy);
      ctx.lineTo(c.cx + c.sx * cs, c.cy);
      ctx.stroke();
    }

    const mcx = x + width / 2;
    const mcy = y + height / 2;
    ctx.strokeStyle = "rgba(142, 240, 201, 0.08)";
    ctx.lineWidth = 1.5;
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      ctx.save();
      ctx.translate(mcx, mcy);
      ctx.rotate(a);
      ctx.beginPath();
      ctx.ellipse(0, -34, 10, 24, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
  }

  _drawConnectionPaths(ctx) {
    const activeId = this.activeNodeId;
    for (const edge of this.edges) {
      const a = this.nodeMap.get(edge.a);
      const b = this.nodeMap.get(edge.b);
      if (!a || !b) continue;

      const isWound = this.woundEdges.has(edge.key);
      const isCandidate = !this.completed && activeId && (edge.a === activeId || edge.b === activeId) && !isWound;

      ctx.save();
      ctx.lineCap = "round";
      ctx.strokeStyle = "rgba(10, 30, 24, 0.65)";
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.moveTo(a.px, a.py);
      ctx.lineTo(b.px, b.py);
      ctx.stroke();

      ctx.strokeStyle = isCandidate
        ? "rgba(232, 200, 125, 0.72)"
        : "rgba(142, 240, 201, 0.25)";
      ctx.lineWidth = isCandidate ? 3 : 2;
      ctx.setLineDash([6, 6]);
      ctx.beginPath();
      ctx.moveTo(a.px, a.py);
      ctx.lineTo(b.px, b.py);
      ctx.stroke();
      ctx.restore();
    }

    // Moving garden vine obstacles
    for (const m of this.movingHazards) {
      ctx.save();
      ctx.strokeStyle = "rgba(124, 230, 160, 0.18)";
      ctx.lineWidth = 2;
      ctx.setLineDash([4, 5]);
      ctx.beginPath();
      ctx.moveTo(m.ax, m.ay);
      ctx.lineTo(m.bx, m.by);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.translate(m.px, m.py);
      ctx.fillStyle = "rgba(74, 148, 92, 0.35)";
      ctx.beginPath();
      ctx.arc(0, 0, m.r + 6, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#2d5938";
      ctx.strokeStyle = "#a3e89c";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, m.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Leaf cross mark
      ctx.strokeStyle = "#e8f7d2";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-m.r * 0.45, 0);
      ctx.lineTo(m.r * 0.45, 0);
      ctx.moveTo(0, -m.r * 0.45);
      ctx.lineTo(0, m.r * 0.45);
      ctx.stroke();
      ctx.restore();
    }
  }

  _drawPreviewThread(ctx) {
    const targetId = this.hoveredNodeId || this.focusedNodeId;
    if (this.completed || !targetId || targetId === this.activeNodeId) {
      return;
    }
    const from = this.nodeMap.get(this.activeNodeId);
    const to = this.nodeMap.get(targetId);
    if (!from || !to) return;

    const check = this._validateConnection(from.id, to.id);
    ctx.save();
    ctx.lineCap = "round";
    ctx.setLineDash([8, 6]);
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = check.valid ? "rgba(142, 240, 201, 0.85)" : "rgba(242, 126, 126, 0.85)";
    ctx.beginPath();
    ctx.moveTo(from.px, from.py);
    ctx.lineTo(to.px, to.py);
    ctx.stroke();
    ctx.restore();
  }

  _drawWoundSequence(ctx, elapsed) {
    if (this.sequence.length < 2) return;

    const highTension = this.tension > 0.72;
    const pulse = 0.85 + Math.sin(elapsed * (highTension ? 6.0 : 3.0)) * 0.15;

    ctx.save();
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    for (let i = 1; i < this.sequence.length; i++) {
      const a = this.nodeMap.get(this.sequence[i - 1]);
      const b = this.nodeMap.get(this.sequence[i]);
      const key = this._edgeKey(a.id, b.id);
      const isCorrect = this.targetEdges.has(key);
      const prog = this.segmentProgress.get(key) ?? 1;
      const eased = 1 - Math.pow(1 - prog, 3);
      const ex = a.px + (b.px - a.px) * eased;
      const ey = a.py + (b.py - a.py) * eased;

      // Subtle tension-based tautness vibration near the midpoint
      const dx = ex - a.px;
      const dy = ey - a.py;
      const len = Math.hypot(dx, dy) || 1;
      const nx = -dy / len;
      const ny = dx / len;
      const vibAmp = highTension ? Math.sin(elapsed * 28 + i) * 1.15 : 0;
      const mx = (a.px + ex) * 0.5 + nx * vibAmp;
      const my = (a.py + ey) * 0.5 + ny * vibAmp;

      if (isCorrect) {
        // Correct seam: radiant jade-gold glow + solid silk core
        ctx.strokeStyle = this.completed
          ? `rgba(245, 216, 140, ${0.58 * pulse})`
          : `rgba(142, 240, 201, ${0.46 * pulse})`;
        ctx.lineWidth = 12 + this.lastSuccessFlash * 4;
        ctx.setLineDash([]);
        ctx.beginPath();
        ctx.moveTo(a.px, a.py);
        ctx.quadraticCurveTo(mx, my, ex, ey);
        ctx.stroke();

        ctx.strokeStyle = highTension ? "#ffd28a" : "#f5dc93";
        ctx.lineWidth = 4.2;
        ctx.stroke();
      } else {
        // Incorrect / off-pattern seam: coral-red warning dash
        ctx.strokeStyle = "rgba(242, 118, 118, 0.42)";
        ctx.lineWidth = 11;
        ctx.setLineDash([]);
        ctx.beginPath();
        ctx.moveTo(a.px, a.py);
        ctx.quadraticCurveTo(mx, my, ex, ey);
        ctx.stroke();

        ctx.strokeStyle = "#ff9a9a";
        ctx.lineWidth = 4;
        ctx.setLineDash([7, 6]);
        ctx.stroke();
        ctx.setLineDash([]);
      }
    }
    ctx.restore();
  }

  _drawNodes(ctx, elapsed) {
    const activeId = this.activeNodeId;
    for (const n of this.nodes) {
      const isHovered = this.hoveredNodeId === n.id;
      const isFocused = this.focusedNodeId === n.id;
      const isActive = activeId === n.id;
      const isVisited = this.sequence.includes(n.id);
      const pulse = Math.sin(elapsed * 3.0 + n.px * 0.02) * 1.8;

      ctx.save();
      ctx.translate(n.px, n.py);

      // Active tip, keyboard focus, or hover ring
      if (isActive || isHovered || isFocused) {
        ctx.strokeStyle = isActive ? "#f5d88c" : "#8ef0c9";
        ctx.lineWidth = isFocused && !isActive ? 3.5 : 3;
        ctx.beginPath();
        ctx.arc(0, 0, n.radius + 7 + (isActive ? pulse : 0), 0, Math.PI * 2);
        ctx.stroke();
      }

      // Drop shadow
      ctx.fillStyle = "rgba(5, 16, 12, 0.5)";
      ctx.beginPath();
      ctx.arc(0, 3, n.radius, 0, Math.PI * 2);
      ctx.fill();

      // Base disc color per node type
      const grad = ctx.createRadialGradient(-4, -5, 2, 0, 0, n.radius);
      if (n.type === "anchor") {
        grad.addColorStop(0, "#ffe4a0");
        grad.addColorStop(1, "#b88a3b");
      } else if (n.type === "seal") {
        grad.addColorStop(0, "#ffbfd0");
        grad.addColorStop(1, "#a64d68");
      } else if (n.type === "lotus") {
        grad.addColorStop(0, "#b8ffe3");
        grad.addColorStop(1, "#2f9471");
      } else {
        grad.addColorStop(0, isVisited ? "#c6ffe8" : "#91ebd0");
        grad.addColorStop(1, isVisited ? "#2d8f6e" : "#256e57");
      }

      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, 0, n.radius, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = n.type === "anchor" || isActive ? "#fff0c4" : "rgba(232, 200, 125, 0.85)";
      ctx.lineWidth = 2.5;
      ctx.stroke();

      // Rotating groove ticks showing smooth bobbin spin
      ctx.save();
      ctx.rotate(n.angle);
      ctx.strokeStyle = "rgba(18, 48, 38, 0.5)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, n.radius - 6, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = "rgba(232, 200, 125, 0.55)";
      ctx.lineWidth = 1.6;
      for (let t = 0; t < 4; t++) {
        const a = (t * Math.PI) / 2;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * (n.radius - 8), Math.sin(a) * (n.radius - 8));
        ctx.lineTo(Math.cos(a) * (n.radius - 2), Math.sin(a) * (n.radius - 2));
        ctx.stroke();
      }
      ctx.restore();

      ctx.fillStyle = n.type === "anchor" ? "#3b2808" : "#102a22";
      if (n.type === "lotus") {
        ctx.beginPath();
        for (let i = 0; i < 8; i++) {
          const r = i % 2 === 0 ? 7 : 3;
          const a = (i * Math.PI) / 4;
          if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
          else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
        }
        ctx.closePath();
        ctx.fill();
      } else {
        ctx.font = '700 11px "Segoe UI", system-ui, sans-serif';
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(n.label, 0, 0.5);
      }

      ctx.restore();
    }

    // Moving garden vine obstacles
    for (const m of this.movingHazards) {
      ctx.save();
      ctx.strokeStyle = "rgba(124, 230, 160, 0.18)";
      ctx.lineWidth = 2;
      ctx.setLineDash([4, 5]);
      ctx.beginPath();
      ctx.moveTo(m.ax, m.ay);
      ctx.lineTo(m.bx, m.by);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.translate(m.px, m.py);
      ctx.fillStyle = "rgba(74, 148, 92, 0.35)";
      ctx.beginPath();
      ctx.arc(0, 0, m.r + 6, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#2d5938";
      ctx.strokeStyle = "#a3e89c";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, m.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Leaf cross mark
      ctx.strokeStyle = "#e8f7d2";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-m.r * 0.45, 0);
      ctx.lineTo(m.r * 0.45, 0);
      ctx.moveTo(0, -m.r * 0.45);
      ctx.lineTo(0, m.r * 0.45);
      ctx.stroke();
      ctx.restore();
    }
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
