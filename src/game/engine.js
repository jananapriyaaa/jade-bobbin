import { CANVAS_HEIGHT, CANVAS_WIDTH } from './state.js';

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function circleIntersectsRect(cx, cy, radius, rect) {
  const closestX = clamp(cx, rect.x, rect.x + rect.width);
  const closestY = clamp(cy, rect.y, rect.y + rect.height);
  const dx = cx - closestX;
  const dy = cy - closestY;
  return dx * dx + dy * dy < radius * radius;
}

export function updateGameState(state, dt, direction, callbacks) {
  if (state.completed) return;

  const { player, orbs, obstacles } = state;
  const nextX = clamp(player.x + direction.dx * player.speed * dt, player.radius, CANVAS_WIDTH - player.radius);
  const nextY = clamp(player.y + direction.dy * player.speed * dt, player.radius, CANVAS_HEIGHT - player.radius);

  const hitsX = obstacles.some((obs) => circleIntersectsRect(nextX, player.y, player.radius, obs));
  if (!hitsX) player.x = nextX;

  const hitsY = obstacles.some((obs) => circleIntersectsRect(player.x, nextY, player.radius, obs));
  if (!hitsY) player.y = nextY;

  let remaining = 0;
  for (const orb of orbs) {
    if (orb.collected) continue;
    const dx = player.x - orb.x;
    const dy = player.y - orb.y;
    const hitDist = player.radius + orb.radius;
    if (dx * dx + dy * dy <= hitDist * hitDist) {
      orb.collected = true;
      state.score += 100;
      callbacks.onScoreChange(state.score);
    } else {
      remaining += 1;
    }
  }

  if (remaining === 0) {
    state.completed = true;
    callbacks.onLevelComplete();
  }
}

export function renderGame(ctx, state) {
  ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

  // Background grid
  ctx.fillStyle = '#0c1814';
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  ctx.strokeStyle = 'rgba(52, 211, 153, 0.08)';
  ctx.lineWidth = 1;
  for (let x = 0; x <= CANVAS_WIDTH; x += 40) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, CANVAS_HEIGHT);
    ctx.stroke();
  }
  for (let y = 0; y <= CANVAS_HEIGHT; y += 40) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(CANVAS_WIDTH, y);
    ctx.stroke();
  }

  // Obstacles
  for (const obs of state.obstacles) {
    ctx.fillStyle = '#1f3f35';
    ctx.strokeStyle = '#3b7361';
    ctx.lineWidth = 2;
    ctx.fillRect(obs.x, obs.y, obs.width, obs.height);
    ctx.strokeRect(obs.x, obs.y, obs.width, obs.height);
  }

  // Collectible jade orbs
  for (const orb of state.orbs) {
    if (orb.collected) continue;
    ctx.beginPath();
    ctx.arc(orb.x, orb.y, orb.radius, 0, Math.PI * 2);
    ctx.fillStyle = '#34d399';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#a7f3d0';
    ctx.stroke();
  }

  // Player bobbin
  const { player } = state;
  ctx.beginPath();
  ctx.arc(player.x, player.y, player.radius, 0, Math.PI * 2);
  ctx.fillStyle = '#f59e0b';
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#fef3c7';
  ctx.stroke();
}
