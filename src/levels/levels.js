export const LEVELS = [
  {
    id: 1,
    name: 'Level 1: Loom Courtyard',
    description: 'Collect all jade orbs to advance.',
    playerSpeed: 260,
    orbs: [
      { x: 180, y: 150, radius: 12 },
      { x: 620, y: 150, radius: 12 },
      { x: 620, y: 360, radius: 12 },
      { x: 180, y: 360, radius: 12 },
    ],
    obstacles: [
      { x: 350, y: 190, width: 100, height: 120 },
    ],
  },
  {
    id: 2,
    name: 'Level 2: Silk Corridors',
    description: 'Navigate around the beams and gather every orb.',
    playerSpeed: 290,
    orbs: [
      { x: 110, y: 100, radius: 12 },
      { x: 400, y: 90, radius: 12 },
      { x: 690, y: 100, radius: 12 },
      { x: 110, y: 400, radius: 12 },
      { x: 690, y: 400, radius: 12 },
    ],
    obstacles: [
      { x: 220, y: 120, width: 40, height: 260 },
      { x: 540, y: 120, width: 40, height: 260 },
    ],
  },
];
