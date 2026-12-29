import { CANVAS_HEIGHT, CANVAS_WIDTH, getSegmentLength, makeEdgeKey } from './state.js';

const BOBBIN_RADIUS = 22;
const POINT_RADIUS = 14;
const HIT_PADDING = 10;

function getNodeById(state, id) {
  return state.nodes.find((node) => node.id === id) || null;
}

function getNodeRadius(node) {
  return node.type === 'bobbin' ? BOBBIN_RADIUS : POINT_RADIUS;
}

function spawnRipple(state, x, y, color = '#f5d77f') {
  state.effects.push({
    x,
    y,
    color,
    startTime: performance.now(),
    duration: 420,
  });
}

function activateNode(state, target, callbacks) {
  if (state.completed || !target) return;

  state.focusedNodeId = target.id;
  if (state.hazardsEnabled) {
    state.playerPath.push({ x: target.x, y: target.y, time: performance.now() });
  }

  if (!state.selectedNodeId) {
    state.selectedNodeId = target.id;
    spawnRipple(state, target.x, target.y, '#6ee7b7');
    return;
  }

  if (state.selectedNodeId === target.id) {
    state.selectedNodeId = null;
    return;
  }

  const key = makeEdgeKey(state.selectedNodeId, target.id);
  const guideExists = state.guides.some((guide) => guide.key === key);

  if (guideExists && !state.connections.has(key)) {
    const fromNode = getNodeById(state, state.selectedNodeId);
    const cost = getSegmentLength(fromNode, target);
    state.threadRemaining = Math.max(0, state.threadRemaining - cost);

    state.connections.add(key);
    state.threads.push({
      from: state.selectedNodeId,
      to: target.id,
      key,
      startTime: performance.now(),
      duration: 380,
    });
    state.score += 100;
    spawnRipple(state, target.x, target.y, '#f5d77f');
    callbacks.onScoreChange(state.score);
    callbacks.onThreadChange?.(state.threadRemaining, state.threadMax);
    callbacks.onProgressChange?.(state.connections.size, state.guides.length, key);
    callbacks.onFeedback?.('correct', 'Correct seam matched!');

    if (state.connections.size === state.guides.length) {
      state.completed = true;
      callbacks.onLevelComplete();
    }
  } else if (!guideExists) {
    state.invalidLinks.push({
      from: state.selectedNodeId,
      to: target.id,
      startTime: performance.now(),
      duration: 550,
    });
    spawnRipple(state, target.x, target.y, '#f87171');
    callbacks.onFeedback?.('incorrect', 'Incorrect link — follow the target pattern.');
  } else {
    spawnRipple(state, target.x, target.y, '#6ee7b7');
    callbacks.onFeedback?.('info', 'Seam already connected.');
  }

  state.selectedNodeId = target.id;
}

export function triggerHint(state) {
  if (state.completed) return null;
  const nextGuide = state.guides.find((guide) => !state.connections.has(guide.key));
  if (!nextGuide) return null;

  const fromNode = getNodeById(state, nextGuide.from);
  const toNode = getNodeById(state, nextGuide.to);
  if (!fromNode || !toNode) return null;

  state.hint = {
    key: nextGuide.key,
    from: nextGuide.from,
    to: nextGuide.to,
    expiresAt: performance.now() + 3500,
  };
  return { fromLabel: fromNode.label, toLabel: toNode.label };
}

export function findNodeAt(state, x, y) {
  for (let i = state.nodes.length - 1; i >= 0; i -= 1) {
    const node = state.nodes[i];
    const hitRadius = getNodeRadius(node) + HIT_PADDING;
    const dx = x - node.x;
    const dy = y - node.y;
    if (dx * dx + dy * dy <= hitRadius * hitRadius) {
      return node;
    }
  }
  return null;
}

export function handleBoardHover(state, x, y) {
  state.pointerPos = { x, y };
  const node = findNodeAt(state, x, y);
  state.hoveredNodeId = node ? node.id : null;
  if (node) {
    state.focusedNodeId = node.id;
  }
  return Boolean(node);
}

export function handleBoardLeave(state) {
  state.hoveredNodeId = null;
  state.pointerPos = null;
}

export function handleBoardClick(state, x, y, callbacks) {
  if (state.completed) return;

  const clicked = findNodeAt(state, x, y);
  if (!clicked) {
    state.selectedNodeId = null;
    return;
  }

  activateNode(state, clicked, callbacks);
}

export function handleBoardKeyDown(state, event, callbacks) {
  if (state.completed || state.nodes.length === 0) return false;

  const key = event.key;
  const currentIndex = Math.max(
    0,
    state.nodes.findIndex((node) => node.id === state.focusedNodeId)
  );

  if (key === 'Tab' || key === 'ArrowRight' || key === 'ArrowDown' || key === 'd' || key === 's') {
    event.preventDefault();
    const step = key === 'Tab' && event.shiftKey ? -1 : 1;
    const nextIndex = (currentIndex + step + state.nodes.length) % state.nodes.length;
    state.focusedNodeId = state.nodes[nextIndex].id;
    return true;
  }

  if (key === 'ArrowLeft' || key === 'ArrowUp' || key === 'a' || key === 'w') {
    event.preventDefault();
    const nextIndex = (currentIndex - 1 + state.nodes.length) % state.nodes.length;
    state.focusedNodeId = state.nodes[nextIndex].id;
    return true;
  }

  if (key === 'Enter' || key === ' ') {
    event.preventDefault();
    const target = state.nodes[currentIndex];
    activateNode(state, target, callbacks);
    return true;
  }

  if (key === 'Escape') {
    event.preventDefault();
    state.selectedNodeId = null;
    return true;
  }

  return false;
}

function drawRoundedRect(ctx, x, y, width, height, radius) {
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + width - radius, y);
  ctx.quadraticCurveTo(x + width, y, x + width, y + radius);
  ctx.lineTo(x + width, y + height - radius);
  ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
  ctx.lineTo(x + radius, y + height);
  ctx.quadraticCurveTo(x, y + height, x, y + height - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

function drawJadeGardenBackground(ctx, time) {
  // Soft peaceful jade-green terrace gradient
  const bg = ctx.createLinearGradient(0, 0, 0, CANVAS_HEIGHT);
  bg.addColorStop(0, '#0f3d31');
  bg.addColorStop(0.5, '#134a3b');
  bg.addColorStop(1, '#0b2f26');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

  // Soft warm sunlight / lantern wash
  const sun = ctx.createRadialGradient(
    CANVAS_WIDTH * 0.5,
    CANVAS_HEIGHT * 0.16,
    20,
    CANVAS_WIDTH * 0.5,
    CANVAS_HEIGHT * 0.3,
    460
  );
  sun.addColorStop(0, 'rgba(255, 240, 195, 0.22)');
  sun.addColorStop(0.45, 'rgba(110, 231, 183, 0.08)');
  sun.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = sun;
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

  // Jade-green terrace tiles
  ctx.strokeStyle = 'rgba(167, 243, 208, 0.09)';
  ctx.lineWidth = 1;
  for (let x = 0; x <= CANVAS_WIDTH; x += 64) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, CANVAS_HEIGHT);
    ctx.stroke();
  }
  for (let y = 0; y <= CANVAS_HEIGHT; y += 50) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(CANVAS_WIDTH, y);
    ctx.stroke();
  }

  // Serene koi ponds (bottom-left and bottom-right corners)
  const ponds = [
    { x: 96, y: 425, rx: 112, ry: 68, phase: 0.2 },
    { x: 706, y: 420, rx: 110, ry: 66, phase: 1.7 },
  ];
  for (const pond of ponds) {
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(pond.x, pond.y, pond.rx, pond.ry, 0, 0, Math.PI * 2);
    const water = ctx.createRadialGradient(pond.x, pond.y, 12, pond.x, pond.y, pond.rx);
    water.addColorStop(0, 'rgba(45, 138, 126, 0.55)');
    water.addColorStop(0.75, 'rgba(18, 76, 70, 0.52)');
    water.addColorStop(1, 'rgba(212, 175, 55, 0.22)');
    ctx.fillStyle = water;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = 'rgba(167, 243, 208, 0.22)';
    ctx.stroke();

    // Gentle expanding ripple
    const r = ((time * 0.015 + pond.phase * 40) % 42) + 8;
    ctx.beginPath();
    ctx.ellipse(pond.x - 10, pond.y + 4, r, r * 0.55, 0, 0, Math.PI * 2);
    ctx.strokeStyle = `rgba(220, 252, 231, ${Math.max(0, 0.28 - r / 160)})`;
    ctx.lineWidth = 1.2;
    ctx.stroke();

    // Small lily pad
    ctx.beginPath();
    ctx.arc(pond.x + 24, pond.y - 8, 9, 0.25, Math.PI * 2 - 0.25);
    ctx.lineTo(pond.x + 24, pond.y - 8);
    ctx.closePath();
    ctx.fillStyle = 'rgba(52, 168, 118, 0.65)';
    ctx.fill();
    ctx.restore();
  }

  // Decorative stone stepping pattern between ponds and center table
  const stones = [
    [205, 456, 16, 9],
    [248, 466, 13, 8],
    [555, 464, 15, 9],
    [598, 454, 13, 8],
    [400, 48, 22, 10],
    [350, 52, 14, 7],
    [450, 52, 14, 7],
  ];
  for (const [sx, sy, rx, ry] of stones) {
    ctx.beginPath();
    ctx.ellipse(sx, sy, rx, ry, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(180, 205, 192, 0.2)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(212, 175, 55, 0.22)';
    ctx.lineWidth = 1;
    ctx.stroke();
  }

  // Bamboo stalks framing left and right edges
  const stalks = [
    { x: 34, tilt: 0.04, width: 7 },
    { x: 52, tilt: -0.02, width: 5 },
    { x: 748, tilt: 0.02, width: 5 },
    { x: 766, tilt: -0.04, width: 7 },
  ];
  for (const s of stalks) {
    ctx.save();
    ctx.translate(s.x, CANVAS_HEIGHT);
    ctx.rotate(s.tilt);
    ctx.fillStyle = 'rgba(68, 155, 108, 0.52)';
    ctx.fillRect(-s.width / 2, -CANVAS_HEIGHT, s.width, CANVAS_HEIGHT);
    // Bamboo nodes
    ctx.fillStyle = 'rgba(167, 243, 208, 0.35)';
    for (let y = -60; y > -CANVAS_HEIGHT; y -= 76) {
      ctx.fillRect(-s.width / 2 - 2, y, s.width + 4, 3);
    }
    ctx.restore();
  }

  // Subtle cherry blossom clusters in top corners
  const blossoms = [
    [68, 42], [92, 58], [116, 36], [52, 74], [84, 88],
    [732, 44], [708, 60], [684, 38], [748, 76], [716, 90],
  ];
  for (const [bx, by] of blossoms) {
    ctx.beginPath();
    ctx.arc(bx, by, 7, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(251, 207, 232, 0.55)';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(bx, by, 2.5, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(253, 230, 138, 0.7)';
    ctx.fill();
  }

  // Gently drifting cherry blossom petals
  const petals = [
    [140, 110, 0.0],
    [290, 70, 1.2],
    [520, 95, 2.4],
    [650, 140, 0.7],
    [190, 310, 3.1],
    [610, 300, 1.9],
  ];
  for (const [px, py, phase] of petals) {
    const x = px + Math.sin(time * 0.001 + phase) * 18;
    const y = (py + time * 0.012 + phase * 40) % CANVAS_HEIGHT;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(time * 0.0015 + phase);
    ctx.beginPath();
    ctx.ellipse(0, 0, 5, 2.6, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(251, 207, 232, 0.65)';
    ctx.fill();
    ctx.restore();
  }

  // Delicate outer gold terrace frame
  ctx.strokeStyle = 'rgba(212, 175, 55, 0.45)';
  ctx.lineWidth = 2;
  ctx.strokeRect(14, 14, CANVAS_WIDTH - 28, CANVAS_HEIGHT - 28);
}

function drawShadowGardenBackground(ctx, time) {
  // Deep midnight indigo-slate gradient (distinct from Level 1's warm jade terrace)
  const bg = ctx.createLinearGradient(0, 0, 0, CANVAS_HEIGHT);
  bg.addColorStop(0, '#0b1026');
  bg.addColorStop(0.5, '#151b3a');
  bg.addColorStop(1, '#090b1a');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

  // Subtle starlight speckles in upper sky
  const stars = [
    [95, 48], [160, 82], [240, 38], [330, 74], [460, 44],
    [550, 68], [620, 36], [705, 58], [410, 96], [285, 110],
  ];
  for (let i = 0; i < stars.length; i += 1) {
    const [sx, sy] = stars[i];
    const twinkle = 0.35 + 0.45 * Math.sin(time * 0.002 + i * 1.4);
    ctx.beginPath();
    ctx.arc(sx, sy, i % 3 === 0 ? 1.8 : 1.1, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(224, 231, 255, ${twinkle})`;
    ctx.fill();
  }

  // Large luminous silver-lavender moon on upper left
  const moonX = 165;
  const moonY = 92;
  const moonGlow = ctx.createRadialGradient(moonX, moonY, 12, moonX, moonY, 210);
  moonGlow.addColorStop(0, 'rgba(224, 231, 255, 0.36)');
  moonGlow.addColorStop(0.42, 'rgba(129, 140, 248, 0.14)');
  moonGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = moonGlow;
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

  ctx.beginPath();
  ctx.arc(moonX, moonY, 42, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(238, 242, 255, 0.9)';
  ctx.fill();

  // Dark indigo river across the bottom
  const river = ctx.createLinearGradient(0, 390, 0, CANVAS_HEIGHT);
  river.addColorStop(0, 'rgba(23, 32, 68, 0.72)');
  river.addColorStop(1, 'rgba(8, 12, 30, 0.92)');
  ctx.fillStyle = river;
  ctx.fillRect(0, 390, CANVAS_WIDTH, CANVAS_HEIGHT - 390);

  // Ancient arched stone bridge silhouette across the river
  ctx.save();
  ctx.fillStyle = 'rgba(30, 36, 66, 0.92)';
  ctx.strokeStyle = 'rgba(199, 210, 254, 0.25)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(110, 458);
  ctx.quadraticCurveTo(400, 315, 690, 458);
  ctx.lineTo(690, 492);
  ctx.quadraticCurveTo(400, 372, 110, 492);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // Standing ancient jade tablets
  const tablets = [
    [130, 56, 36, 64],
    [634, 56, 36, 64],
  ];
  for (const [tx, ty, tw, th] of tablets) {
    drawRoundedRect(ctx, tx, ty, tw, th, 8);
    ctx.fillStyle = 'rgba(20, 62, 68, 0.48)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(251, 146, 60, 0.28)';
    ctx.lineWidth = 1;
    ctx.stroke();
  }

  // Dark silhouetted bamboo shadows
  const shadows = [
    { x: 24, tilt: 0.05, width: 9 },
    { x: 46, tilt: -0.03, width: 6 },
    { x: 64, tilt: 0.02, width: 4 },
    { x: 736, tilt: -0.02, width: 4 },
    { x: 754, tilt: 0.03, width: 6 },
    { x: 776, tilt: -0.05, width: 9 },
  ];
  for (const s of shadows) {
    ctx.save();
    ctx.translate(s.x, CANVAS_HEIGHT);
    ctx.rotate(s.tilt);
    ctx.fillStyle = 'rgba(5, 7, 18, 0.85)';
    ctx.fillRect(-s.width / 2, -CANVAS_HEIGHT, s.width, CANVAS_HEIGHT);
    ctx.restore();
  }

  // Drifting silver-blue mist bands
  const mistShift = Math.sin(time * 0.0005) * 35;
  for (let i = 0; i < 3; i += 1) {
    const my = 355 + i * 38;
    const mist = ctx.createLinearGradient(0, my - 22, 0, my + 22);
    mist.addColorStop(0, 'rgba(199, 210, 254, 0)');
    mist.addColorStop(0.5, 'rgba(199, 210, 254, 0.09)');
    mist.addColorStop(1, 'rgba(199, 210, 254, 0)');
    ctx.fillStyle = mist;
    ctx.fillRect(mistShift * (i % 2 === 0 ? 1 : -1) - 40, my - 22, CANVAS_WIDTH + 80, 44);
  }

  // Warm crimson-amber imperial paper lanterns
  const lanterns = [
    [92, 118, 0.0],
    [708, 118, 1.4],
    [290, 62, 2.2],
    [510, 62, 0.7],
  ];
  for (const [lx, ly, phase] of lanterns) {
    const flicker = 0.8 + 0.16 * Math.sin(time * 0.004 + phase);
    const halo = ctx.createRadialGradient(lx, ly, 4, lx, ly, 56);
    halo.addColorStop(0, `rgba(251, 113, 60, ${0.46 * flicker})`);
    halo.addColorStop(0.5, `rgba(245, 158, 11, ${0.18 * flicker})`);
    halo.addColorStop(1, 'rgba(245, 158, 11, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(lx, ly, 56, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = 'rgba(251, 191, 36, 0.45)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(lx, 14);
    ctx.lineTo(lx, ly - 10);
    ctx.stroke();

    ctx.beginPath();
    ctx.ellipse(lx, ly, 9, 12, 0, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(251, 113, 60, ${0.92 * flicker})`;
    ctx.fill();
    ctx.strokeStyle = 'rgba(253, 224, 71, 0.7)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }

  // Cool silver-gold outer frame
  ctx.strokeStyle = 'rgba(199, 210, 254, 0.34)';
  ctx.lineWidth = 2;
  ctx.strokeRect(14, 14, CANVAS_WIDTH - 28, CANVAS_HEIGHT - 28);
}

function drawImperialSanctuaryBackground(ctx, time) {
  // Rich royal emerald-gold twilight gradient
  const bg = ctx.createLinearGradient(0, 0, 0, CANVAS_HEIGHT);
  bg.addColorStop(0, '#0a1f1b');
  bg.addColorStop(0.45, '#12382f');
  bg.addColorStop(1, '#081a16');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

  // Grand golden sanctuary radiance
  const aura = ctx.createRadialGradient(
    CANVAS_WIDTH / 2,
    CANVAS_HEIGHT * 0.48,
    30,
    CANVAS_WIDTH / 2,
    CANVAS_HEIGHT * 0.48,
    460
  );
  aura.addColorStop(0, 'rgba(242, 209, 107, 0.22)');
  aura.addColorStop(0.5, 'rgba(16, 185, 129, 0.14)');
  aura.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = aura;
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

  // Symmetrical turquoise-jade water channels along both sides
  const shimmer = 0.22 + 0.12 * Math.sin(time * 0.0025);
  const canals = [
    [42, 20, 62, CANVAS_HEIGHT - 40],
    [CANVAS_WIDTH - 104, 20, 62, CANVAS_HEIGHT - 40],
  ];
  for (const [cx, cy, cw, ch] of canals) {
    const water = ctx.createLinearGradient(cx, cy, cx + cw, cy);
    water.addColorStop(0, 'rgba(13, 148, 136, 0.18)');
    water.addColorStop(0.5, `rgba(94, 234, 212, ${shimmer})`);
    water.addColorStop(1, 'rgba(13, 148, 136, 0.18)');
    ctx.fillStyle = water;
    ctx.fillRect(cx, cy, cw, ch);

    ctx.strokeStyle = 'rgba(212, 175, 55, 0.45)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(cx, cy, cw, ch);
  }

  // Ancient golden-roofed temple silhouettes on upper horizon
  ctx.save();
  ctx.fillStyle = 'rgba(12, 34, 29, 0.85)';
  ctx.strokeStyle = 'rgba(212, 175, 55, 0.45)';
  ctx.lineWidth = 1.5;
  // Center main temple roof
  ctx.beginPath();
  ctx.moveTo(290, 82);
  ctx.quadraticCurveTo(400, 26, 510, 82);
  ctx.lineTo(486, 86);
  ctx.quadraticCurveTo(400, 44, 314, 86);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // Twin glowing jade guardian statues flanking the terrace
  const statues = [
    [73, 185],
    [CANVAS_WIDTH - 73, 185],
  ];
  for (const [sx, sy] of statues) {
    const pulse = 0.72 + 0.22 * Math.sin(time * 0.003);
    const halo = ctx.createRadialGradient(sx, sy, 4, sx, sy, 44);
    halo.addColorStop(0, `rgba(52, 211, 153, ${0.55 * pulse})`);
    halo.addColorStop(1, 'rgba(52, 211, 153, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(sx, sy, 44, 0, Math.PI * 2);
    ctx.fill();

    // Pedestal
    ctx.fillStyle = '#1f3f35';
    ctx.fillRect(sx - 16, sy + 18, 32, 16);
    ctx.strokeStyle = '#d4af37';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(sx - 16, sy + 18, 32, 16);

    // Statue silhouette
    ctx.beginPath();
    ctx.arc(sx, sy - 6, 12, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(110, 231, 183, ${0.88 * pulse})`;
    ctx.fill();
    ctx.strokeStyle = '#fff3c4';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }

  // Grand double golden imperial borders
  ctx.strokeStyle = 'rgba(212, 175, 55, 0.7)';
  ctx.lineWidth = 2.5;
  ctx.strokeRect(12, 12, CANVAS_WIDTH - 24, CANVAS_HEIGHT - 24);
  ctx.strokeStyle = 'rgba(242, 209, 107, 0.35)';
  ctx.lineWidth = 1;
  ctx.strokeRect(20, 20, CANVAS_WIDTH - 40, CANVAS_HEIGHT - 40);
}

function drawGardenBackground(ctx, time) {
  const bg = ctx.createLinearGradient(0, 0, 0, CANVAS_HEIGHT);
  bg.addColorStop(0, '#09261e');
  bg.addColorStop(0.5, '#0e372c');
  bg.addColorStop(1, '#071f18');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

  const glow = ctx.createRadialGradient(
    CANVAS_WIDTH / 2,
    CANVAS_HEIGHT / 2,
    40,
    CANVAS_WIDTH / 2,
    CANVAS_HEIGHT / 2,
    420
  );
  glow.addColorStop(0, 'rgba(212, 175, 55, 0.12)');
  glow.addColorStop(0.55, 'rgba(52, 211, 153, 0.08)');
  glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

  ctx.strokeStyle = 'rgba(212, 175, 55, 0.06)';
  ctx.lineWidth = 1;
  for (let x = 0; x <= CANVAS_WIDTH; x += 50) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, CANVAS_HEIGHT);
    ctx.stroke();
  }
  for (let y = 0; y <= CANVAS_HEIGHT; y += 50) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(CANVAS_WIDTH, y);
    ctx.stroke();
  }

  ctx.strokeStyle = 'rgba(212, 175, 55, 0.42)';
  ctx.lineWidth = 2;
  ctx.strokeRect(14, 14, CANVAS_WIDTH - 28, CANVAS_HEIGHT - 28);

  const motes = [
    [70, 60, 0.0],
    [730, 80, 1.3],
    [60, 440, 2.1],
    [740, 420, 0.8],
    [400, 42, 1.9],
  ];
  for (const [mx, my, phase] of motes) {
    const pulse = 0.45 + 0.35 * Math.sin(time * 0.002 + phase);
    const offsetY = Math.sin(time * 0.0012 + phase) * 5;
    ctx.beginPath();
    ctx.arc(mx, my + offsetY, 3, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(253, 230, 138, ${pulse})`;
    ctx.fill();
  }
}

function drawCounterweights(ctx, state, time) {
  if (!state.hazardsEnabled || !state.counterweights || state.counterweights.length === 0) return;

  const cycleMs = 8000;
  for (const cw of state.counterweights) {
    const t = (time + (cw.phaseOffset || 0)) % cycleMs;
    // 0..4200 calm, 4200..6500 warning (cracking), 6500..8000 active drop pulse
    const isWarning = t >= 4200 && t < 6500;
    const isActive = t >= 6500;
    const shake = isWarning ? Math.sin(time * 0.04) * 2 : isActive ? Math.sin(time * 0.07) * 3 : 0;

    ctx.save();
    ctx.translate(shake, 0);

    // Limited affected area highlight during warning / active
    if (isWarning || isActive) {
      ctx.strokeStyle = isActive ? 'rgba(248, 113, 113, 0.85)' : 'rgba(251, 191, 36, 0.78)';
      ctx.lineWidth = isActive ? 3 : 2;
      ctx.setLineDash([5, 5]);
      drawRoundedRect(ctx, cw.x - 6, cw.y - 6, cw.width + 12, cw.height + 12, 12);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Stone counterweight block
    drawRoundedRect(ctx, cw.x, cw.y, cw.width, cw.height, 8);
    ctx.fillStyle = isActive ? '#5c2a2a' : isWarning ? '#4b3b2a' : '#263238';
    ctx.fill();
    ctx.strokeStyle = isActive ? '#f87171' : isWarning ? '#fbbf24' : 'rgba(148, 163, 184, 0.45)';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Cracking stone lines during warning / active
    if (isWarning || isActive) {
      ctx.strokeStyle = isActive ? '#fca5a5' : '#fde68a';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(cw.x + 14, cw.y + 6);
      ctx.lineTo(cw.x + cw.width * 0.48, cw.y + cw.height * 0.45);
      ctx.lineTo(cw.x + cw.width * 0.36, cw.y + cw.height * 0.86);
      ctx.moveTo(cw.x + cw.width * 0.48, cw.y + cw.height * 0.45);
      ctx.lineTo(cw.x + cw.width - 12, cw.y + cw.height * 0.65);
      ctx.stroke();
    }

    // Clear label
    ctx.font = '700 9px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = isActive ? '#fecaca' : isWarning ? '#fef3c7' : '#cbd5e1';
    const label = isActive ? 'ACTIVE' : isWarning ? 'CRACKING' : 'STONE';
    ctx.fillText(label, cw.x + cw.width / 2, cw.y + cw.height / 2 + 3);
    ctx.restore();
  }
}

function drawJadeTables(ctx, tables) {
  for (const table of tables) {
    ctx.save();
    ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
    drawRoundedRect(ctx, table.x + 4, table.y + 6, table.width, table.height, 14);
    ctx.fill();
    ctx.restore();

    const slab = ctx.createLinearGradient(table.x, table.y, table.x, table.y + table.height);
    slab.addColorStop(0, '#165242');
    slab.addColorStop(0.5, '#114134');
    slab.addColorStop(1, '#0b2f25');
    ctx.fillStyle = slab;
    drawRoundedRect(ctx, table.x, table.y, table.width, table.height, 14);
    ctx.fill();

    ctx.strokeStyle = 'rgba(212, 175, 55, 0.58)';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.strokeStyle = 'rgba(167, 243, 208, 0.16)';
    ctx.lineWidth = 1;
    drawRoundedRect(ctx, table.x + 8, table.y + 8, table.width - 16, table.height - 16, 9);
    ctx.stroke();

    if (table.label) {
      ctx.font = '600 11px Georgia, serif';
      ctx.fillStyle = 'rgba(235, 210, 140, 0.6)';
      ctx.textAlign = 'center';
      ctx.fillText(table.label.toUpperCase(), table.x + table.width / 2, table.y + 24);
    }

    const inset = 13;
    const corners = [
      [table.x + inset, table.y + inset],
      [table.x + table.width - inset, table.y + inset],
      [table.x + inset, table.y + table.height - inset],
      [table.x + table.width - inset, table.y + table.height - inset],
    ];
    for (const [cx, cy] of corners) {
      ctx.beginPath();
      ctx.arc(cx, cy, 2.5, 0, Math.PI * 2);
      ctx.fillStyle = '#d4af37';
      ctx.fill();
    }
  }
}

function drawSilkSeam(ctx, a, b, progress, time, isPreview = false) {
  const eased = 1 - (1 - progress) * (1 - progress) * (1 - progress);
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len;
  const ny = dx / len;
  const wave = isPreview ? 6 : 8 * Math.sin(time * 0.0022 + (a.x + a.y) * 0.01);

  const cx = (a.x + b.x) / 2 + nx * wave;
  const cy = (a.y + b.y) / 2 + ny * wave;

  const endX = (1 - eased) * (1 - eased) * a.x + 2 * (1 - eased) * eased * cx + eased * eased * b.x;
  const endY = (1 - eased) * (1 - eased) * a.y + 2 * (1 - eased) * eased * cy + eased * eased * b.y;
  const midX = a.x + (cx - a.x) * eased;
  const midY = a.y + (cy - a.y) * eased;

  ctx.save();
  ctx.lineCap = 'round';

  if (isPreview) {
    ctx.setLineDash([6, 7]);
    ctx.lineDashOffset = -time * 0.04;
    ctx.strokeStyle = 'rgba(255, 240, 184, 0.72)';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.quadraticCurveTo(cx, cy, b.x, b.y);
    ctx.stroke();
    ctx.restore();
    return;
  }

  // Soft golden aura
  ctx.strokeStyle = 'rgba(242, 209, 107, 0.3)';
  ctx.lineWidth = 11;
  ctx.beginPath();
  ctx.moveTo(a.x, a.y);
  ctx.quadraticCurveTo(midX, midY, endX, endY);
  ctx.stroke();

  // Core silk thread
  const grad = ctx.createLinearGradient(a.x, a.y, endX, endY);
  grad.addColorStop(0, '#6ee7b7');
  grad.addColorStop(0.5, '#f5d77f');
  grad.addColorStop(1, '#fff3c4');
  ctx.strokeStyle = grad;
  ctx.lineWidth = 4.2;
  ctx.beginPath();
  ctx.moveTo(a.x, a.y);
  ctx.quadraticCurveTo(midX, midY, endX, endY);
  ctx.stroke();

  // Animated flowing stitch shimmer along the seam
  ctx.setLineDash([5, 11]);
  ctx.lineDashOffset = -time * 0.032;
  ctx.strokeStyle = 'rgba(255, 252, 232, 0.85)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(a.x, a.y);
  ctx.quadraticCurveTo(midX, midY, endX, endY);
  ctx.stroke();

  // Glowing needle/tip while winding
  if (eased < 1) {
    ctx.setLineDash([]);
    ctx.beginPath();
    ctx.arc(endX, endY, 5, 0, Math.PI * 2);
    ctx.fillStyle = '#fff8dc';
    ctx.fill();
  }

  ctx.restore();
}

function drawConnections(ctx, state, time) {
  for (const guide of state.guides) {
    if (state.connections.has(guide.key)) continue;
    const a = getNodeById(state, guide.from);
    const b = getNodeById(state, guide.to);
    if (!a || !b) continue;

    ctx.save();
    ctx.setLineDash([7, 7]);
    ctx.strokeStyle = 'rgba(235, 210, 140, 0.28)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
    ctx.restore();
  }

  // Pulsing golden hint seam when player clicks Hint
  if (state.hint && time < state.hint.expiresAt && !state.connections.has(state.hint.key)) {
    const a = getNodeById(state, state.hint.from);
    const b = getNodeById(state, state.hint.to);
    if (a && b) {
      const pulse = 0.5 + 0.5 * Math.sin(time * 0.01);
      ctx.save();
      ctx.strokeStyle = `rgba(254, 243, 199, ${0.45 + 0.45 * pulse})`;
      ctx.lineWidth = 8;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();

      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 3;
      ctx.setLineDash([8, 6]);
      ctx.lineDashOffset = -time * 0.05;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
      ctx.restore();
    }
  } else if (state.hint && (time >= state.hint.expiresAt || state.connections.has(state.hint.key))) {
    state.hint = null;
  }

  // Animated wound silk seam threads
  for (const thread of state.threads) {
    const a = getNodeById(state, thread.from);
    const b = getNodeById(state, thread.to);
    if (!a || !b) continue;
    const progress = Math.min(1, Math.max(0, (time - thread.startTime) / thread.duration));
    drawSilkSeam(ctx, a, b, progress, time, false);
  }

  // Brief feedback flash for incorrect connection attempts
  state.invalidLinks = state.invalidLinks.filter((link) => time - link.startTime < link.duration);
  for (const link of state.invalidLinks) {
    const a = getNodeById(state, link.from);
    const b = getNodeById(state, link.to);
    if (!a || !b) continue;
    const t = (time - link.startTime) / link.duration;
    ctx.save();
    ctx.globalAlpha = 1 - t;
    ctx.setLineDash([6, 6]);
    ctx.strokeStyle = '#f87171';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
    ctx.restore();
  }

  // Live preview thread from selected node to hovered node or pointer
  if (state.selectedNodeId) {
    const fromNode = getNodeById(state, state.selectedNodeId);
    const targetNode = state.hoveredNodeId ? getNodeById(state, state.hoveredNodeId) : null;
    const targetPos = targetNode || state.pointerPos;

    if (fromNode && targetPos && targetNode !== fromNode) {
      drawSilkSeam(ctx, fromNode, targetPos, 1, time, true);
    }
  }
}

function drawEffects(ctx, state, now) {
  state.effects = state.effects.filter((fx) => now - fx.startTime < fx.duration);
  for (const fx of state.effects) {
    const t = (now - fx.startTime) / fx.duration;
    const radius = 16 + t * 38;
    const alpha = (1 - t) * 0.75;
    ctx.save();
    ctx.beginPath();
    ctx.arc(fx.x, fx.y, radius, 0, Math.PI * 2);
    ctx.strokeStyle = fx.color;
    ctx.globalAlpha = alpha;
    ctx.lineWidth = 3 * (1 - t) + 1;
    ctx.stroke();
    ctx.restore();
  }
}

function drawNodes(ctx, state, time) {
  const pulse = 1 + 0.08 * Math.sin(time * 0.005);

  for (const node of state.nodes) {
    const isSelected = state.selectedNodeId === node.id;
    const isHovered = state.hoveredNodeId === node.id;
    const isFocused = state.focusedNodeId === node.id;
    const radius = getNodeRadius(node);

    if (isFocused && !isSelected && !isHovered) {
      ctx.save();
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.arc(node.x, node.y, radius + 9, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(167, 243, 208, 0.55)';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();
    }

    if (isSelected || isHovered) {
      ctx.beginPath();
      ctx.arc(node.x, node.y, (radius + 9) * (isSelected ? pulse : 1), 0, Math.PI * 2);
      ctx.strokeStyle = isSelected ? '#fff0b8' : 'rgba(110, 231, 183, 0.8)';
      ctx.lineWidth = isSelected ? 3 : 2;
      ctx.stroke();
    }

    if (node.type === 'bobbin') {
      ctx.beginPath();
      ctx.arc(node.x, node.y, radius, 0, Math.PI * 2);
      ctx.fillStyle = node.color || '#f2d16b';
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#fff3c4';
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(node.x, node.y, radius * 0.56, 0, Math.PI * 2);
      ctx.fillStyle = '#0e372c';
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#d4af37';
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(node.x, node.y, 4, 0, Math.PI * 2);
      ctx.fillStyle = '#fde68a';
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.arc(node.x, node.y, radius, 0, Math.PI * 2);
      ctx.fillStyle = '#0a2920';
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = node.color || '#6ee7b7';
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(node.x, node.y, 5, 0, Math.PI * 2);
      ctx.fillStyle = '#a7f3d0';
      ctx.fill();
    }

    ctx.font = '600 11px system-ui, sans-serif';
    ctx.fillStyle = 'rgba(244, 234, 210, 0.85)';
    ctx.textAlign = 'center';
    ctx.fillText(node.label, node.x, node.y + radius + 16);
  }
}

function drawShadowHazard(ctx, state, time) {
  if (!state.hazardsEnabled || state.completed || state.playerPath.length === 0) return;

  const first = state.playerPath[0];
  const delayedTime = time - state.shadowDelayMs;

  if (delayedTime < first.time) {
    const secsLeft = Math.max(0.1, (first.time - delayedTime) / 1000).toFixed(1);
    const label = `Shadow retracing in ${secsLeft}s`;
    ctx.save();
    ctx.font = '600 12px system-ui, sans-serif';
    const pillW = ctx.measureText(label).width + 24;
    const pillX = (CANVAS_WIDTH - pillW) / 2;
    const pillY = 26;
    drawRoundedRect(ctx, pillX, pillY, pillW, 26, 13);
    ctx.fillStyle = 'rgba(20, 14, 40, 0.84)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(167, 139, 250, 0.65)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = '#ddd6fe';
    ctx.textAlign = 'center';
    ctx.fillText(label, CANVAS_WIDTH / 2, pillY + 17);
    ctx.restore();
    return;
  }

  // Interpolate predictable shadow position along recorded player path
  let sx = first.x;
  let sy = first.y;
  const trail = [{ x: first.x, y: first.y }];

  for (let i = 0; i < state.playerPath.length; i += 1) {
    const curr = state.playerPath[i];
    if (curr.time <= delayedTime) {
      sx = curr.x;
      sy = curr.y;
      trail.push({ x: curr.x, y: curr.y });
    } else if (i > 0) {
      const prev = state.playerPath[i - 1];
      const span = Math.max(1, curr.time - prev.time);
      const t = Math.min(1, Math.max(0, (delayedTime - prev.time) / span));
      sx = prev.x + (curr.x - prev.x) * t;
      sy = prev.y + (curr.y - prev.y) * t;
      trail.push({ x: sx, y: sy });
      break;
    }
  }

  ctx.save();
  // Faint shadow echo trail
  if (trail.length > 1) {
    ctx.setLineDash([5, 6]);
    ctx.strokeStyle = 'rgba(167, 139, 250, 0.45)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(trail[0].x, trail[0].y);
    for (let i = 1; i < trail.length; i += 1) {
      ctx.lineTo(trail[i].x, trail[i].y);
    }
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // Shadow wisp outer aura
  const pulse = 1 + 0.12 * Math.sin(time * 0.008);
  const aura = ctx.createRadialGradient(sx, sy, 4, sx, sy, 32 * pulse);
  aura.addColorStop(0, 'rgba(167, 139, 250, 0.72)');
  aura.addColorStop(0.55, 'rgba(76, 29, 149, 0.42)');
  aura.addColorStop(1, 'rgba(15, 10, 30, 0)');
  ctx.fillStyle = aura;
  ctx.beginPath();
  ctx.arc(sx, sy, 32 * pulse, 0, Math.PI * 2);
  ctx.fill();

  // Core dark shadow orb
  ctx.beginPath();
  ctx.arc(sx, sy, 13, 0, Math.PI * 2);
  ctx.fillStyle = '#1e1038';
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = '#c4b5fd';
  ctx.stroke();

  ctx.font = '700 9px system-ui, sans-serif';
  ctx.fillStyle = '#ede9fe';
  ctx.textAlign = 'center';
  ctx.fillText('SHADOW', sx, sy - 20);
  ctx.restore();
}

function drawTutorialOverlay(ctx, state, time) {
  if (!state.tutorial || state.completed || state.nodes.length < 2) return;

  const first = state.nodes[0];
  const second = state.nodes[1];
  const target = state.selectedNodeId === first.id ? second : first;
  const label =
    state.selectedNodeId === first.id
      ? 'Step 2: Click Bobbin B to wind the seam'
      : 'Step 1: Click Bobbin A to select it';

  const pulse = 0.55 + 0.45 * Math.sin(time * 0.006);
  const beaconRadius = 30 + 9 * Math.sin(time * 0.005);

  ctx.save();
  // Pulsing golden guide beacon on the next node to click
  ctx.beginPath();
  ctx.arc(target.x, target.y, beaconRadius, 0, Math.PI * 2);
  ctx.strokeStyle = `rgba(253, 230, 138, ${pulse})`;
  ctx.lineWidth = 3;
  ctx.stroke();

  // Gentle floating arrow above the target node
  const arrowY = target.y - 46 + Math.sin(time * 0.006) * 4;
  ctx.beginPath();
  ctx.moveTo(target.x, arrowY + 12);
  ctx.lineTo(target.x - 8, arrowY);
  ctx.lineTo(target.x + 8, arrowY);
  ctx.closePath();
  ctx.fillStyle = `rgba(253, 230, 138, ${pulse})`;
  ctx.fill();

  // Concise on-canvas tutorial pill
  ctx.font = '600 13px system-ui, sans-serif';
  const textWidth = ctx.measureText(label).width;
  const pillW = textWidth + 28;
  const pillX = (CANVAS_WIDTH - pillW) / 2;
  const pillY = 42;
  drawRoundedRect(ctx, pillX, pillY, pillW, 30, 15);
  ctx.fillStyle = 'rgba(7, 30, 24, 0.86)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(212, 175, 55, 0.7)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.fillStyle = '#fff3c4';
  ctx.textAlign = 'center';
  ctx.fillText(label, CANVAS_WIDTH / 2, pillY + 20);
  ctx.restore();
}

export function renderGame(ctx, state, time = 0) {
  ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  if (state.theme === 'jade-garden') {
    drawJadeGardenBackground(ctx, time);
  } else if (state.theme === 'shadow-garden') {
    drawShadowGardenBackground(ctx, time);
  } else if (state.theme === 'imperial-sanctuary') {
    drawImperialSanctuaryBackground(ctx, time);
  } else {
    drawGardenBackground(ctx, time);
  }
  drawJadeTables(ctx, state.jadeTables);
  drawCounterweights(ctx, state, time);
  drawConnections(ctx, state, time);
  drawEffects(ctx, state, time);
  drawNodes(ctx, state, time);
  drawShadowHazard(ctx, state, time);
  drawTutorialOverlay(ctx, state, time);
}
