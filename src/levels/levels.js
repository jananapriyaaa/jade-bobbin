export const LEVELS = [
  {
    id: 1,
    name: 'Level 1: Jade Garden Introduction',
    description: 'A peaceful imperial terrace — wind golden silk across the jade tables.',
    theme: 'jade-garden',
    // Decorative jade tables (slabs) placed on the 800x500 board
    jadeTables: [
      { id: 't1', x: 110, y: 80, width: 220, height: 150, label: 'East Slab' },
      { id: 't2', x: 470, y: 80, width: 220, height: 150, label: 'West Slab' },
      { id: 't3', x: 250, y: 270, width: 300, height: 160, label: 'Center Table' },
    ],
    // Interactive bobbin nodes and connecting points
    nodes: [
      { id: 'n1', x: 165, y: 155, type: 'bobbin', color: '#f2d16b', label: 'A' },
      { id: 'n2', x: 275, y: 155, type: 'point', color: '#6ee7b7', label: 'B' },
      { id: 'n3', x: 525, y: 155, type: 'point', color: '#6ee7b7', label: 'C' },
      { id: 'n4', x: 635, y: 155, type: 'bobbin', color: '#f2d16b', label: 'D' },
      { id: 'n5', x: 315, y: 350, type: 'point', color: '#6ee7b7', label: 'E' },
      { id: 'n6', x: 400, y: 350, type: 'bobbin', color: '#f59e0b', label: 'F' },
      { id: 'n7', x: 485, y: 350, type: 'point', color: '#6ee7b7', label: 'G' },
    ],
    // Valid guide paths between nodes
    guides: [
      ['n1', 'n2'],
      ['n2', 'n3'],
      ['n3', 'n4'],
      ['n2', 'n5'],
      ['n5', 'n6'],
      ['n6', 'n7'],
      ['n7', 'n3'],
    ],
  },
  {
    id: 2,
    name: 'Level 2: Silk Corridors',
    description: 'Link every jade table across the garden pavilion.',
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
