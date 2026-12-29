export const CANVAS_WIDTH = 800;
export const CANVAS_HEIGHT = 500;

export function makeEdgeKey(a, b) {
  return [a, b].sort().join('--');
}

export function getSegmentLength(nodeA, nodeB) {
  if (!nodeA || !nodeB) return 0;
  return Math.round(Math.hypot(nodeB.x - nodeA.x, nodeB.y - nodeA.y));
}

export function calculateLevelThread(level) {
  const nodeMap = new Map(level.nodes.map((node) => [node.id, node]));
  const required = level.guides.reduce((sum, [from, to]) => {
    return sum + getSegmentLength(nodeMap.get(from), nodeMap.get(to));
  }, 0);
  // Guarantee enough thread; allow levels to specify a more generous multiplier
  const multiplier = level.threadMultiplier ?? 1.25;
  return Math.ceil(required * multiplier);
}

export function createInitialGameState(level) {
  const threadMax = calculateLevelThread(level);
  return {
    theme: level.theme || 'default',
    tutorial: Boolean(level.tutorial),
    hazardsEnabled: level.hazardsEnabled ?? true,
    jadeTables: level.jadeTables.map((table) => ({ ...table })),
    counterweights: (level.counterweights || []).map((cw) => ({ ...cw })),
    nodes: level.nodes.map((node) => ({ ...node })),
    guides: level.guides.map(([from, to]) => ({ from, to, key: makeEdgeKey(from, to) })),
    connections: new Set(),
    threads: [],
    invalidLinks: [],
    hint: null,
    playerPath: [],
    shadowDelayMs: 3000,
    threadMax,
    threadRemaining: threadMax,
    selectedNodeId: null,
    hoveredNodeId: null,
    focusedNodeId: level.nodes[0]?.id ?? null,
    pointerPos: null,
    effects: [],
    score: 0,
    completed: false,
  };
}
