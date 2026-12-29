export const CANVAS_WIDTH = 800;
export const CANVAS_HEIGHT = 500;

export function makeEdgeKey(a, b) {
  return [a, b].sort().join('--');
}

export function createInitialGameState(level) {
  return {
    jadeTables: level.jadeTables.map((table) => ({ ...table })),
    nodes: level.nodes.map((node) => ({ ...node })),
    guides: level.guides.map(([from, to]) => ({ from, to, key: makeEdgeKey(from, to) })),
    connections: new Set(),
    selectedNodeId: null,
    hoveredNodeId: null,
    score: 0,
    completed: false,
  };
}
