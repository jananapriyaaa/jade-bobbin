export const CANVAS_WIDTH = 800;
export const CANVAS_HEIGHT = 500;

export function createInitialGameState(level) {
  return {
    player: {
      x: CANVAS_WIDTH / 2,
      y: CANVAS_HEIGHT - 60,
      radius: 16,
      speed: level.playerSpeed,
    },
    orbs: level.orbs.map((orb) => ({ ...orb, collected: false })),
    obstacles: level.obstacles.map((obs) => ({ ...obs })),
    score: 0,
    completed: false,
  };
}
