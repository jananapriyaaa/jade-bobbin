export const LEVELS = [
  {
    id: 1,
    name: 'Level 1: Jade Garden Introduction',
    description: 'Connect Bobbin A to Bobbin B with a single golden silk thread.',
    theme: 'jade-garden',
    tutorial: true,
    hazardsEnabled: false,
    threadMultiplier: 2.2,
    // Two clean jade tables framing the single beginner connection
    jadeTables: [
      { id: 't1', x: 160, y: 175, width: 170, height: 150, label: 'East Slab' },
      { id: 't2', x: 470, y: 175, width: 170, height: 150, label: 'West Slab' },
    ],
    // Exactly 2 bobbin nodes
    nodes: [
      { id: 'n1', x: 245, y: 250, type: 'bobbin', color: '#f2d16b', label: 'A' },
      { id: 'n2', x: 555, y: 250, type: 'bobbin', color: '#f2d16b', label: 'B' },
    ],
    // One basic thread connection
    guides: [
      ['n1', 'n2'],
    ],
  },
  {
    id: 2,
    name: 'Level 2: Shadow Thread Garden',
    description: 'Wind 5 silk seams across the 4 moonlit bobbin nodes.',
    theme: 'shadow-garden',
    threadMultiplier: 1.6,
    jadeTables: [
      { id: 't1', x: 185, y: 105, width: 430, height: 290, label: 'Moonlit Pavilion' },
    ],
    // 4 bobbin nodes arranged in a clean diamond pattern
    nodes: [
      { id: 'n1', x: 400, y: 150, type: 'bobbin', color: '#f2d16b', label: 'A' },
      { id: 'n2', x: 545, y: 250, type: 'bobbin', color: '#f59e0b', label: 'B' },
      { id: 'n3', x: 400, y: 350, type: 'bobbin', color: '#f2d16b', label: 'C' },
      { id: 'n4', x: 255, y: 250, type: 'bobbin', color: '#f59e0b', label: 'D' },
    ],
    // 5 required seam connections (diamond perimeter + center bridge)
    guides: [
      ['n1', 'n2'],
      ['n2', 'n3'],
      ['n3', 'n4'],
      ['n4', 'n1'],
      ['n1', 'n3'],
    ],
    // Simple cracking stone counterweights affecting only limited zones
    counterweights: [
      { id: 'cw1', x: 205, y: 125, width: 76, height: 64, phaseOffset: 0 },
      { id: 'cw2', x: 519, y: 311, width: 76, height: 64, phaseOffset: 4000 },
    ],
  },
  {
    id: 3,
    name: 'Level 3: Imperial Jade Sanctuary',
    description: 'Complete the grand sanctuary seal across the gilded jade terrace.',
    theme: 'imperial-sanctuary',
    hazardsEnabled: true,
    threadMultiplier: 1.45,
    jadeTables: [
      { id: 't1', x: 150, y: 95, width: 500, height: 310, label: 'Sanctuary Dais' },
    ],
    nodes: [
      { id: 'n1', x: 400, y: 135, type: 'bobbin', color: '#f2d16b', label: 'A' },
      { id: 'n2', x: 565, y: 215, type: 'bobbin', color: '#f59e0b', label: 'B' },
      { id: 'n3', x: 510, y: 350, type: 'bobbin', color: '#f2d16b', label: 'C' },
      { id: 'n4', x: 290, y: 350, type: 'bobbin', color: '#f2d16b', label: 'D' },
      { id: 'n5', x: 235, y: 215, type: 'bobbin', color: '#f59e0b', label: 'E' },
    ],
    guides: [
      ['n1', 'n2'],
      ['n2', 'n3'],
      ['n3', 'n4'],
      ['n4', 'n5'],
      ['n5', 'n1'],
      ['n1', 'n3'],
      ['n1', 'n4'],
    ],
    counterweights: [
      { id: 'cw1', x: 168, y: 318, width: 70, height: 58, phaseOffset: 0 },
      { id: 'cw2', x: 562, y: 318, width: 70, height: 58, phaseOffset: 2600 },
      { id: 'cw3', x: 365, y: 242, width: 70, height: 54, phaseOffset: 5200 },
    ],
  },
];
