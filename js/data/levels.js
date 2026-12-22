/**
 * Five distinct jade-tablet bobbin configurations corresponding to
 * the five Imperial Terrace Garden levels.
 *
 * Node coordinates are normalized (0..1) inside the tablet play area
 * so every layout stays balanced and clearly readable.
 *
 * Node types:
 *  - "anchor": starting jade-gold seal node
 *  - "spool":  standard thread winding node
 *  - "lotus":  central/decorative hub node
 *  - "seal":   destination completion node
 */
export const LEVEL_CONFIGS = [
  {
    level: 1,
    name: "The First Winding",
    subtitle: "Tutorial Courtyard",
    objective: "Click node II (or press → then Space) to wind your first seam.",
    tutorial: true,
    spoolCapacity: 600,
    targetPattern: ["n1", "n2"],
    hazards: [],
    nodes: [
      { id: "n1", x: 0.28, y: 0.5, type: "anchor", label: "I" },
      { id: "n2", x: 0.72, y: 0.5, type: "seal", label: "II" },
    ],
    edges: [["n1", "n2"]],
    initialWound: [],
  },
  {
    level: 2,
    name: "The Shadow's Return",
    subtitle: "Twin Lantern Arch",
    objective: "Complete the Twin Arch before the trailing shadow catches up.",
    spoolCapacity: 760,
    shadowHazard: { delay: 3.0, speed: 0.65 },
    targetPattern: ["n1", "n2", "n3", "n4", "n5"],
    hazards: [{ x: 0.5, y: 0.22, r: 13, kind: "stone" }],
    nodes: [
      { id: "n1", x: 0.18, y: 0.68, type: "anchor", label: "I" },
      { id: "n2", x: 0.34, y: 0.28, type: "spool", label: "II" },
      { id: "n3", x: 0.5, y: 0.52, type: "lotus", label: "III" },
      { id: "n4", x: 0.66, y: 0.28, type: "spool", label: "IV" },
      { id: "n5", x: 0.82, y: 0.68, type: "seal", label: "V" },
    ],
    edges: [
      ["n1", "n2"],
      ["n1", "n3"],
      ["n2", "n3"],
      ["n2", "n4"],
      ["n3", "n4"],
      ["n3", "n5"],
      ["n4", "n5"],
    ],
    initialWound: [
      ["n1", "n2"],
      ["n2", "n3"],
    ],
  },
  {
    level: 3,
    name: "The Tangled Garden",
    subtitle: "Imperial Bloom",
    objective: "Plan around moving vines & trace the Lotus crest from I to V.",
    spoolCapacity: 840,
    shadowHazard: { delay: 2.8, speed: 0.72 },
    targetPattern: ["n2", "n3", "n4", "n5", "n6"],
    hazards: [
      { x: 0.5, y: 0.34, r: 11, kind: "stone" },
      { x: 0.5, y: 0.68, r: 11, kind: "stone" },
    ],
    movingHazards: [
      { x1: 0.34, y1: 0.52, x2: 0.66, y2: 0.52, r: 13, speed: 0.65 },
    ],
    nodes: [
      { id: "n1", x: 0.5, y: 0.5, type: "lotus", label: "C" },
      { id: "n2", x: 0.5, y: 0.18, type: "anchor", label: "I" },
      { id: "n3", x: 0.78, y: 0.38, type: "spool", label: "II" },
      { id: "n4", x: 0.68, y: 0.8, type: "spool", label: "III" },
      { id: "n5", x: 0.32, y: 0.8, type: "spool", label: "IV" },
      { id: "n6", x: 0.22, y: 0.38, type: "seal", label: "V" },
    ],
    edges: [
      ["n1", "n2"],
      ["n1", "n3"],
      ["n1", "n4"],
      ["n1", "n5"],
      ["n1", "n6"],
      ["n2", "n3"],
      ["n3", "n4"],
      ["n4", "n5"],
      ["n5", "n6"],
      ["n6", "n2"],
    ],
    initialWound: [["n2", "n1"]],
  },
  {
    level: 4,
    name: "The Cracking Pavilion",
    subtitle: "Bridge of Six Spools",
    objective: "[ADVANCED] Beat the cracking stones & fast shadow across the bridge.",
    spoolCapacity: 780,
    shadowHazard: { delay: 2.2, speed: 0.85 },
    targetPattern: ["n1", "n2", "n6", "n4", "n7"],
    hazards: [
      { x: 0.36, y: 0.5, r: 13, kind: "stone" },
      { x: 0.64, y: 0.5, r: 13, kind: "stone" },
      { x: 0.5, y: 0.16, r: 11, kind: "stone" },
    ],
    movingHazards: [
      { x1: 0.24, y1: 0.36, x2: 0.44, y2: 0.64, r: 12, speed: 0.9 },
      { x1: 0.56, y1: 0.64, x2: 0.76, y2: 0.36, r: 12, speed: 0.95 },
    ],
    nodes: [
      { id: "n1", x: 0.16, y: 0.5, type: "anchor", label: "I" },
      { id: "n2", x: 0.36, y: 0.22, type: "spool", label: "II" },
      { id: "n3", x: 0.36, y: 0.78, type: "spool", label: "III" },
      { id: "n4", x: 0.64, y: 0.22, type: "spool", label: "IV" },
      { id: "n5", x: 0.64, y: 0.78, type: "spool", label: "V" },
      { id: "n6", x: 0.5, y: 0.5, type: "lotus", label: "C" },
      { id: "n7", x: 0.84, y: 0.5, type: "seal", label: "VI" },
    ],
    edges: [
      ["n1", "n2"],
      ["n1", "n3"],
      ["n2", "n4"],
      ["n3", "n5"],
      ["n2", "n6"],
      ["n3", "n6"],
      ["n4", "n6"],
      ["n5", "n6"],
      ["n4", "n7"],
      ["n5", "n7"],
    ],
    initialWound: [
      ["n1", "n2"],
      ["n2", "n6"],
    ],
  },
  {
    level: 5,
    name: "The Jade Masterpiece",
    subtitle: "Grand Jade Lattice",
    objective: "[FINAL] Weave the Grand Lattice to earn Master of the Jade Bobbin.",
    isFinal: true,
    spoolCapacity: 940,
    shadowHazard: { delay: 1.8, speed: 0.95 },
    targetPattern: ["n1", "n3", "n5", "n6", "n8"],
    hazards: [
      { x: 0.28, y: 0.5, r: 12, kind: "stone" },
      { x: 0.54, y: 0.22, r: 12, kind: "stone" },
      { x: 0.54, y: 0.78, r: 12, kind: "stone" },
    ],
    movingHazards: [
      { x1: 0.26, y1: 0.24, x2: 0.42, y2: 0.76, r: 12, speed: 1.0 },
      { x1: 0.62, y1: 0.76, x2: 0.76, y2: 0.28, r: 12, speed: 1.05 },
    ],
    nodes: [
      { id: "n1", x: 0.16, y: 0.3, type: "anchor", label: "I" },
      { id: "n2", x: 0.16, y: 0.7, type: "spool", label: "II" },
      { id: "n3", x: 0.4, y: 0.2, type: "spool", label: "III" },
      { id: "n4", x: 0.4, y: 0.8, type: "spool", label: "IV" },
      { id: "n5", x: 0.5, y: 0.5, type: "lotus", label: "C" },
      { id: "n6", x: 0.68, y: 0.22, type: "spool", label: "V" },
      { id: "n7", x: 0.68, y: 0.78, type: "spool", label: "VI" },
      { id: "n8", x: 0.84, y: 0.5, type: "seal", label: "VII" },
    ],
    edges: [
      ["n1", "n2"],
      ["n1", "n3"],
      ["n1", "n5"],
      ["n2", "n4"],
      ["n2", "n5"],
      ["n3", "n5"],
      ["n3", "n6"],
      ["n4", "n5"],
      ["n4", "n7"],
      ["n5", "n6"],
      ["n5", "n7"],
      ["n6", "n8"],
      ["n7", "n8"],
    ],
    initialWound: [["n1", "n3"]],
  },
];
