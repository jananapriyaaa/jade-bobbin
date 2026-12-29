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
    description: 'Link the moonlit jade tablets beneath the glowing lanterns.',
    theme: 'shadow-garden',
    jadeTables: [
      { id: 't1', x: 90, y: 95, width: 170, height: 310, label: 'North Gallery' },
      { id: 't2', x: 315, y: 145, width: 170, height: 210, label: 'Jade Heart' },
      { id: 't3', x: 540, y: 95, width: 170, height: 310, label: 'South Gallery' },
    ],
    nodes: [
      { id: 'n1', x: 175, y: 155, type: 'bobbin', color: '#f2d16b', label: 'A' },
      { id: 'n2', x: 175, y: 345, type: 'point', color: '#6ee7b7', label: 'B' },
      { id: 'n3', x: 400, y: 195, type: 'point', color: '#6ee7b7', label: 'C' },
      { id: 'n4', x: 400, y: 305, type: 'bobbin', color: '#f59e0b', label: 'D' },
      { id: 'n5', x: 625, y: 155, type: 'point', color: '#6ee7b7', label: 'E' },
      { id: 'n6', x: 625, y: 345, type: 'bobbin', color: '#f2d16b', label: 'F' },
    ],
    guides: [
      ['n1', 'n2'],
      ['n1', 'n3'],
      ['n2', 'n4'],
      ['n3', 'n4'],
      ['n3', 'n5'],
      ['n4', 'n6'],
      ['n5', 'n6'],
    ],
  },
];
