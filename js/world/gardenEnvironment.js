import { CONFIG } from "../config.js";

/**
 * Renders the Ancient Imperial Terrace Garden backdrop and architectural elements.
 * Designed to stay visually consistent across all five levels via CONFIG.LEVEL_THEMES.
 */
export class GardenEnvironment {
  constructor(width = CONFIG.WIDTH, height = CONFIG.HEIGHT) {
    this.width = width;
    this.height = height;
    this.themeIndex = 0;
    this.petals = this._createPetals(28);
  }

  get theme() {
    return CONFIG.LEVEL_THEMES[this.themeIndex];
  }

  setLevel(levelNumber) {
    const idx = Math.max(0, Math.min(CONFIG.LEVEL_THEMES.length - 1, levelNumber - 1));
    this.themeIndex = idx;
  }

  _createPetals(count) {
    const petals = [];
    for (let i = 0; i < count; i++) {
      petals.push({
        x: Math.random() * this.width,
        y: Math.random() * this.height,
        size: 3 + Math.random() * 3.5,
        speedX: 10 + Math.random() * 14,
        speedY: 12 + Math.random() * 16,
        phase: Math.random() * Math.PI * 2,
        rot: Math.random() * Math.PI * 2,
      });
    }
    return petals;
  }

  update(dt, elapsed) {
    for (const p of this.petals) {
      p.x += (p.speedX + Math.sin(elapsed * 1.1 + p.phase) * 8) * dt;
      p.y += p.speedY * dt;
      p.rot += dt * 1.2;

      if (p.y > this.height + 10) {
        p.y = -10;
        p.x = Math.random() * this.width;
      }
      if (p.x > this.width + 12) {
        p.x = -12;
      }
    }
  }

  render(ctx, elapsed) {
    const t = this.theme;
    this._drawSky(ctx, t);
    this._drawMountains(ctx, t);
    this._drawPavilion(ctx, t);
    this._drawBambooGroves(ctx, t, elapsed);
    this._drawTerraceWallAndBalustrade(ctx, t);
    this._drawStonePathway(ctx, t);
    this._drawGardenShrubs(ctx, t);
    this._drawBlossomTree(ctx, t, 88, 345, 1.0, elapsed, 0);
    this._drawBlossomTree(ctx, t, this.width - 88, 345, -1.0, elapsed, 1.5);
    this._drawLanterns(ctx, t, elapsed);
    this._drawPetals(ctx, t);
    this._drawSoftVignette(ctx);
  }

  _drawSky(ctx, t) {
    const grad = ctx.createLinearGradient(0, 0, 0, this.height * 0.72);
    grad.addColorStop(0, t.skyTop);
    grad.addColorStop(0.55, t.skyMid);
    grad.addColorStop(1, t.skyBottom);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, this.width, this.height);

    // Soft sun / moon orb
    const ox = this.width * 0.74;
    const oy = 112;
    const glow = ctx.createRadialGradient(ox, oy, 14, ox, oy, 130);
    glow.addColorStop(0, t.sunColor);
    glow.addColorStop(0.35, t.sunGlow);
    glow.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(ox, oy, 130, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = t.sunColor;
    ctx.beginPath();
    ctx.arc(ox, oy, 30, 0, Math.PI * 2);
    ctx.fill();
  }

  _drawMountains(ctx, t) {
    // Far ridge
    ctx.fillStyle = t.mountainFar;
    ctx.beginPath();
    ctx.moveTo(0, 320);
    ctx.quadraticCurveTo(140, 175, 290, 240);
    ctx.quadraticCurveTo(460, 135, 620, 235);
    ctx.quadraticCurveTo(790, 165, this.width, 250);
    ctx.lineTo(this.width, 360);
    ctx.lineTo(0, 360);
    ctx.closePath();
    ctx.fill();

    // Near ridge
    ctx.fillStyle = t.mountainNear;
    ctx.beginPath();
    ctx.moveTo(0, 340);
    ctx.quadraticCurveTo(180, 225, 360, 285);
    ctx.quadraticCurveTo(540, 210, 740, 280);
    ctx.quadraticCurveTo(860, 235, this.width, 290);
    ctx.lineTo(this.width, 380);
    ctx.lineTo(0, 380);
    ctx.closePath();
    ctx.fill();

    // Subtle morning mist band
    const mist = ctx.createLinearGradient(0, 235, 0, 350);
    mist.addColorStop(0, "rgba(255, 255, 255, 0)");
    mist.addColorStop(0.5, "rgba(240, 248, 244, 0.2)");
    mist.addColorStop(1, "rgba(240, 248, 244, 0.04)");
    ctx.fillStyle = mist;
    ctx.fillRect(0, 235, this.width, 115);
  }

  _drawPavilion(ctx, t) {
    const cx = this.width / 2;
    const baseY = 308;

    ctx.save();
    // Wooden pillars
    ctx.fillStyle = t.wood;
    const pillarXs = [cx - 122, cx - 56, cx + 56, cx + 122];
    for (const px of pillarXs) {
      ctx.fillRect(px - 6, baseY - 102, 12, 102);
    }

    // Back lattice wall with jade moon-gate medallion
    ctx.fillStyle = "rgba(38, 56, 52, 0.45)";
    ctx.fillRect(cx - 116, baseY - 92, 232, 84);

    // Carved jade circular medallion
    ctx.strokeStyle = t.jadeBright;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(cx, baseY - 52, 26, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = t.roofEdge;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(cx, baseY - 52, 31, 0, Math.PI * 2);
    ctx.stroke();

    // Lower curved Asian-inspired roof
    this._drawCurvedRoof(ctx, cx, baseY - 102, 168, 38, t.roof, t.roofEdge);
    // Upper pavilion tier
    ctx.fillStyle = t.wood;
    ctx.fillRect(cx - 64, baseY - 156, 128, 24);
    this._drawCurvedRoof(ctx, cx, baseY - 154, 112, 34, t.roof, t.roofEdge);

    // Jade finial on top
    ctx.fillStyle = t.jadeBright;
    ctx.beginPath();
    ctx.arc(cx, baseY - 196, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  _drawCurvedRoof(ctx, cx, y, halfW, height, fill, edge) {
    ctx.beginPath();
    ctx.moveTo(cx - halfW, y - 6);
    ctx.quadraticCurveTo(cx - halfW * 0.65, y - height * 0.25, cx, y - height);
    ctx.quadraticCurveTo(cx + halfW * 0.65, y - height * 0.25, cx + halfW, y - 6);
    ctx.quadraticCurveTo(cx + halfW * 0.85, y + 6, cx + halfW - 14, y + 4);
    ctx.lineTo(cx - halfW + 14, y + 4);
    ctx.quadraticCurveTo(cx - halfW * 0.85, y + 6, cx - halfW, y - 6);
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();

    ctx.strokeStyle = edge;
    ctx.lineWidth = 2.5;
    ctx.stroke();
  }

  _drawBambooGroves(ctx, t, elapsed) {
    const stalks = [
      { x: 185, h: 175, w: 6, phase: 0.2 },
      { x: 204, h: 145, w: 5, phase: 1.1 },
      { x: 222, h: 190, w: 6, phase: 2.0 },
      { x: this.width - 220, h: 182, w: 6, phase: 0.5 },
      { x: this.width - 200, h: 152, w: 5, phase: 1.6 },
      { x: this.width - 180, h: 168, w: 6, phase: 2.4 },
    ];

    const baseY = 342;
    ctx.save();
    for (const s of stalks) {
      const sway = Math.sin(elapsed * 0.9 + s.phase) * 4;
      ctx.strokeStyle = t.foliageMid;
      ctx.lineWidth = s.w;
      ctx.beginPath();
      ctx.moveTo(s.x, baseY);
      ctx.quadraticCurveTo(s.x + sway * 0.5, baseY - s.h * 0.5, s.x + sway, baseY - s.h);
      ctx.stroke();

      // Bamboo leaf clusters
      ctx.fillStyle = t.foliageLight;
      ctx.beginPath();
      ctx.ellipse(s.x + sway + 10, baseY - s.h + 18, 12, 4, -0.35, 0, Math.PI * 2);
      ctx.ellipse(s.x + sway - 9, baseY - s.h + 26, 11, 3.5, 0.4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  _drawTerraceWallAndBalustrade(ctx, t) {
    const railY = 334;
    // Lower terrace deck background
    ctx.fillStyle = t.stoneMid;
    ctx.fillRect(0, railY, this.width, this.height - railY);

    // Top stone handrail
    ctx.fillStyle = t.stoneLight;
    ctx.fillRect(0, railY - 12, this.width, 10);
    ctx.fillStyle = t.stoneDark;
    ctx.fillRect(0, railY + 26, this.width, 6);

    // Baluster posts with jade inlay caps
    const spacing = 80;
    for (let x = 40; x < this.width; x += spacing) {
      // Leave central opening for pavilion view
      if (Math.abs(x - this.width / 2) < 95) continue;

      // Vertical stone post
      ctx.fillStyle = t.stoneLight;
      ctx.fillRect(x - 6, railY - 16, 12, 46);
      ctx.fillStyle = t.stoneDark;
      ctx.fillRect(x + 2, railY - 16, 4, 46);

      // Jade finial ornament
      ctx.fillStyle = t.jade;
      ctx.beginPath();
      ctx.arc(x, railY - 22, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = t.jadeBright;
      ctx.beginPath();
      ctx.arc(x - 1.5, railY - 23.5, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  _drawStonePathway(ctx, t) {
    const cx = this.width / 2;
    const topY = 342;
    const botY = this.height;

    // Perspective stone terrace floor
    const grad = ctx.createLinearGradient(0, topY, 0, botY);
    grad.addColorStop(0, t.stoneMid);
    grad.addColorStop(1, t.stoneDark);
    ctx.fillStyle = grad;
    ctx.fillRect(0, topY, this.width, botY - topY);

    // Central imperial pathway
    ctx.beginPath();
    ctx.moveTo(cx - 110, topY);
    ctx.lineTo(cx + 110, topY);
    ctx.lineTo(cx + 290, botY);
    ctx.lineTo(cx - 290, botY);
    ctx.closePath();
    ctx.fillStyle = t.stoneLight;
    ctx.fill();

    // Jade trim borders along pathway
    ctx.strokeStyle = t.jade;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(cx - 110, topY);
    ctx.lineTo(cx - 290, botY);
    ctx.moveTo(cx + 110, topY);
    ctx.lineTo(cx + 290, botY);
    ctx.stroke();

    // Horizontal flagstone rows
    ctx.strokeStyle = "rgba(50, 62, 58, 0.28)";
    ctx.lineWidth = 2;
    const rows = 6;
    for (let i = 1; i < rows; i++) {
      const ratio = Math.pow(i / rows, 1.35);
      const y = topY + (botY - topY) * ratio;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(this.width, y);
      ctx.stroke();
    }
  }

  _drawGardenShrubs(ctx, t) {
    const clusters = [
      { x: 54, y: 410, r: 34 },
      { x: 112, y: 424, r: 26 },
      { x: 162, y: 432, r: 20 },
      { x: this.width - 54, y: 410, r: 34 },
      { x: this.width - 112, y: 424, r: 26 },
      { x: this.width - 162, y: 432, r: 20 },
    ];

    for (const c of clusters) {
      ctx.fillStyle = t.foliageDark;
      ctx.beginPath();
      ctx.arc(c.x, c.y + 4, c.r, Math.PI, 0);
      ctx.fill();

      ctx.fillStyle = t.foliageMid;
      ctx.beginPath();
      ctx.arc(c.x - 3, c.y + 1, c.r * 0.78, Math.PI, 0);
      ctx.fill();
    }
  }

  _drawBlossomTree(ctx, t, baseX, baseY, dir, elapsed, phase) {
    const sway = Math.sin(elapsed * 0.7 + phase) * 3;
    ctx.save();
    ctx.translate(baseX, baseY);
    ctx.scale(dir, 1);

    // Trunk & curving branch
    ctx.strokeStyle = t.wood;
    ctx.lineCap = "round";
    ctx.lineWidth = 22;
    ctx.beginPath();
    ctx.moveTo(-24, 96);
    ctx.quadraticCurveTo(-8, 12, 22, -70);
    ctx.stroke();

    ctx.lineWidth = 11;
    ctx.beginPath();
    ctx.moveTo(4, -20);
    ctx.quadraticCurveTo(56, -78, 122 + sway, -96);
    ctx.stroke();

    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(-2, -38);
    ctx.quadraticCurveTo(-48, -90, -76 + sway, -120);
    ctx.stroke();

    // Soft blossom canopy layers
    const puffs = [
      { x: 18 + sway, y: -112, r: 58 },
      { x: 78 + sway, y: -118, r: 50 },
      { x: 126 + sway, y: -96, r: 42 },
      { x: -34 + sway, y: -124, r: 48 },
      { x: -68 + sway, y: -102, r: 36 },
    ];

    ctx.fillStyle = t.blossomDark;
    for (const p of puffs) {
      ctx.beginPath();
      ctx.arc(p.x, p.y + 6, p.r, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = t.blossomLight;
    for (const p of puffs) {
      ctx.beginPath();
      ctx.arc(p.x - 4, p.y - 3, p.r * 0.78, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  _drawLanterns(ctx, t, elapsed) {
    const positions = [
      { x: this.width / 2 - 150, y: 222 },
      { x: this.width / 2 + 150, y: 222 },
    ];

    for (let i = 0; i < positions.length; i++) {
      const { x, y } = positions[i];
      const swing = Math.sin(elapsed * 1.4 + i) * 3;

      ctx.save();
      ctx.translate(x, y);

      // Soft warm glow
      const glow = ctx.createRadialGradient(swing, 18, 4, swing, 18, 46);
      glow.addColorStop(0, t.lanternGlow);
      glow.addColorStop(1, "rgba(255, 200, 120, 0)");
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(swing, 18, 46, 0, Math.PI * 2);
      ctx.fill();

      // Cord
      ctx.strokeStyle = t.roofEdge;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(0, -14);
      ctx.lineTo(swing, 6);
      ctx.stroke();

      // Silk lantern body
      ctx.fillStyle = "#f2b866";
      ctx.strokeStyle = t.wood;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.ellipse(swing, 18, 9, 13, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Jade tassel accent
      ctx.fillStyle = t.jadeBright;
      ctx.fillRect(swing - 2, 31, 4, 8);
      ctx.restore();
    }
  }

  _drawPetals(ctx, t) {
    ctx.save();
    ctx.fillStyle = t.petalColor;
    for (const p of this.petals) {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.beginPath();
      ctx.ellipse(0, 0, p.size, p.size * 0.55, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }

  _drawSoftVignette(ctx) {
    const grad = ctx.createRadialGradient(
      this.width / 2,
      this.height / 2,
      this.height * 0.42,
      this.width / 2,
      this.height / 2,
      this.width * 0.65
    );
    grad.addColorStop(0, "rgba(0, 0, 0, 0)");
    grad.addColorStop(1, "rgba(10, 22, 18, 0.36)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, this.width, this.height);
  }
}
