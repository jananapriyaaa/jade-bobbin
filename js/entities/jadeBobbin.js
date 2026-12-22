import { CONFIG } from "../config.js";
import { LEVEL_CONFIGS } from "../data/levels.js";

/**
 * Renders and manages the interactive Jade-Tablet Bobbin assembly.
 * Features carved jade-green surfaces, decorative corner inlays,
 * distinct node types, thread winding points, and connection paths.
 */
export class JadeBobbin {
  constructor(canvasWidth = CONFIG.WIDTH, canvasHeight = CONFIG.HEIGHT) {
    this.canvasWidth = canvasWidth;
    this.canvasHeight = canvasHeight;

    // Tablet geometry centered cleanly over the terrace garden
    this.width = 560;
    this.height = 310;
    this.x = (canvasWidth - this.width) / 2;
    this.y = (canvasHeight - this.height) / 2 + 12;

    this.innerPadX = 48;
    this.innerPadY = 40;

    this.levelIndex = 0;
    this.nodes = [];
    this.edges = [];
    this.woundEdges = new Set();
    this.hoveredNodeId = null;
    this.selectedNodeId = null;

    this.loadLevel(1);
  }

  get config() {
    return LEVEL_CONFIGS[this.levelIndex];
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
    }));

    this.nodeMap = new Map(this.nodes.map((n) => [n.id, n]));
    this.edges = cfg.edges.map(([a, b]) => ({ a, b, key: this._edgeKey(a, b) }));
    this.woundEdges = new Set(cfg.initialWound.map(([a, b]) => this._edgeKey(a, b)));
    this.selectedNodeId = null;
    this.hoveredNodeId = null;
  }

  _edgeKey(a, b) {
    return a < b ? `${a}-${b}` : `${b}-${a}`;
  }

  handlePointerMove(x, y) {
    const hit = this._findNodeAt(x, y);
    this.hoveredNodeId = hit ? hit.id : null;
  }

  handlePointerDown(x, y) {
    const hit = this._findNodeAt(x, y);
    if (!hit) {
      this.selectedNodeId = null;
      return;
    }

    if (this.selectedNodeId && this.selectedNodeId !== hit.id) {
      const key = this._edgeKey(this.selectedNodeId, hit.id);
      const valid = this.edges.some((e) => e.key === key);
      if (valid) {
        if (this.woundEdges.has(key)) {
          this.woundEdges.delete(key);
        } else {
          this.woundEdges.add(key);
        }
        this.selectedNodeId = hit.id;
        return;
      }
    }

    this.selectedNodeId = this.selectedNodeId === hit.id ? null : hit.id;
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
    this._drawConnectionPaths(ctx, elapsed);
    this._drawNodes(ctx, elapsed);
  }

  _drawTabletBase(ctx) {
    const { x, y, width, height } = this;

    ctx.save();
    // Soft elevation shadow
    ctx.shadowColor = "rgba(6, 18, 14, 0.55)";
    ctx.shadowBlur = 28;
    ctx.shadowOffsetY = 12;

    // Outer carved jade rim
    const rimGrad = ctx.createLinearGradient(x, y, x + width, y + height);
    rimGrad.addColorStop(0, "#1c4b3c");
    rimGrad.addColorStop(0.5, "#2f7a61");
    rimGrad.addColorStop(1, "#163b2f");
    ctx.fillStyle = rimGrad;
    this._roundRect(ctx, x, y, width, height, 22);
    ctx.fill();
    ctx.restore();

    // Inner jade tablet face
    ctx.save();
    const faceGrad = ctx.createLinearGradient(x, y, x, y + height);
    faceGrad.addColorStop(0, "rgba(38, 102, 82, 0.94)");
    faceGrad.addColorStop(0.5, "rgba(25, 76, 61, 0.96)");
    faceGrad.addColorStop(1, "rgba(18, 56, 45, 0.97)");
    ctx.fillStyle = faceGrad;
    this._roundRect(ctx, x + 10, y + 10, width - 20, height - 20, 15);
    ctx.fill();

    // Gold border inlay
    ctx.strokeStyle = "rgba(232, 200, 125, 0.65)";
    ctx.lineWidth = 2;
    this._roundRect(ctx, x + 10, y + 10, width - 20, height - 20, 15);
    ctx.stroke();

    // Subtle specular sheen across the top-left of the jade tablet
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

    // Inner engraved frame
    this._roundRect(ctx, x + 22, y + 22, width - 44, height - 44, 10);
    ctx.stroke();

    // Traditional corner key-fret brackets in soft gold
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

    // Subtle lotus watermark at tablet center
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

  _drawConnectionPaths(ctx, elapsed) {
    for (const edge of this.edges) {
      const a = this.nodeMap.get(edge.a);
      const b = this.nodeMap.get(edge.b);
      if (!a || !b) continue;

      const isWound = this.woundEdges.has(edge.key);
      const isCandidate =
        this.selectedNodeId &&
        (edge.a === this.selectedNodeId || edge.b === this.selectedNodeId);

      // Recessed carved channel on the jade tablet
      ctx.save();
      ctx.lineCap = "round";
      ctx.strokeStyle = "rgba(10, 30, 24, 0.65)";
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.moveTo(a.px, a.py);
      ctx.lineTo(b.px, b.py);
      ctx.stroke();

      // Inner guide inlay
      ctx.strokeStyle = isCandidate
        ? "rgba(232, 200, 125, 0.72)"
        : "rgba(142, 240, 201, 0.25)";
      ctx.lineWidth = isCandidate ? 3 : 2;
      ctx.setLineDash(isWound ? [] : [6, 6]);
      ctx.beginPath();
      ctx.moveTo(a.px, a.py);
      ctx.lineTo(b.px, b.py);
      ctx.stroke();
      ctx.setLineDash([]);

      // Active wound silk thread
      if (isWound) {
        const pulse = 0.85 + Math.sin(elapsed * 3.0) * 0.15;
        ctx.strokeStyle = `rgba(142, 240, 201, ${0.45 * pulse})`;
        ctx.lineWidth = 12;
        ctx.beginPath();
        ctx.moveTo(a.px, a.py);
        ctx.lineTo(b.px, b.py);
        ctx.stroke();

        ctx.strokeStyle = "#f2d58a";
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(a.px, a.py);
        ctx.lineTo(b.px, b.py);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  _drawNodes(ctx, elapsed) {
    for (const n of this.nodes) {
      const isHovered = this.hoveredNodeId === n.id;
      const isSelected = this.selectedNodeId === n.id;
      const pulse = Math.sin(elapsed * 2.6 + n.px * 0.02) * 1.5;

      ctx.save();
      ctx.translate(n.px, n.py);

      // Outer interactive halo
      if (isHovered || isSelected) {
        ctx.strokeStyle = isSelected ? "#f5d88c" : "#8ef0c9";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(0, 0, n.radius + 7 + (isSelected ? pulse : 0), 0, Math.PI * 2);
        ctx.stroke();
      }

      // Node drop shadow
      ctx.fillStyle = "rgba(5, 16, 12, 0.5)";
      ctx.beginPath();
      ctx.arc(0, 3, n.radius, 0, Math.PI * 2);
      ctx.fill();

      // Base disc color per distinguishable node type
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
        grad.addColorStop(0, "#91ebd0");
        grad.addColorStop(1, "#256e57");
      }

      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, 0, n.radius, 0, Math.PI * 2);
      ctx.fill();

      // Gold rim
      ctx.strokeStyle = n.type === "anchor" ? "#fff0c4" : "rgba(232, 200, 125, 0.85)";
      ctx.lineWidth = 2.5;
      ctx.stroke();

      // Thread winding groove ring
      ctx.strokeStyle = "rgba(18, 48, 38, 0.5)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, n.radius - 6, 0, Math.PI * 2);
      ctx.stroke();

      // Distinct center glyph by node type
      ctx.fillStyle = n.type === "anchor" ? "#3b2808" : "#102a22";
      if (n.type === "lotus") {
        // 4-petal diamond star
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
