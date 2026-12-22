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
    name: "Dawn Jade",
    subtitle: "Four-Point Courtyard",
    objective: "Recreate the Courtyard Diamond seam from I to IV.",
    spoolCapacity: 780,
    targetPattern: ["n1", "n2", "n3", "n4"],
    nodes: [
      { id: "n1", x: 0.22, y: 0.5, type: "anchor", label: "I" },
      { id: "n2", x: 0.5, y: 0.24, type: "spool", label: "II" },
      { id: "n3", x: 0.5, y: 0.76, type: "spool", label: "III" },
      { id: "n4", x: 0.78, y: 0.5, type: "seal", label: "IV" },
    ],
    edges: [
      ["n1", "n2"],
      ["n1", "n3"],
      ["n2", "n4"],
      ["n3", "n4"],
      ["n2", "n3"],
    ],
    initialWound: [["n1", "n2"]],
  },
  {
    level: 2,
    name: "Morning Mist",
    subtitle: "Twin Lantern Arch",
    objective: "Weave the Twin Arch seam from I to V through III.",
    spoolCapacity: 860,
    targetPattern: ["n1", "n2", "n3", "n4", "n5"],
    hazards: [{ x: 0.5, y: 0.22, r: 12 }],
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
    name: "Golden Lotus",
    subtitle: "Imperial Bloom",
    objective: "Trace the Imperial Lotus crest from I to V.",
    spoolCapacity: 980,
    targetPattern: ["n2", "n3", "n4", "n5", "n6"],
    hazards: [
      { x: 0.5, y: 0.34, r: 11 },
      { x: 0.5, y: 0.68, r: 11 },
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
    name: "Dusk Lantern",
    subtitle: "Bridge of Six Spools",
    objective: "Bridge the Terrace from I to VI across the Lotus Hub.",
    spoolCapacity: 1080,
    targetPattern: ["n1", "n2", "n6", "n4", "n7"],
    hazards: [
      { x: 0.36, y: 0.5, r: 12 },
      { x: 0.64, y: 0.5, r: 12 },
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
    name: "Moonlit Terrace",
    subtitle: "Grand Jade Lattice",
    objective: "Complete the Grand Lattice seam from I to VII.",
    spoolCapacity: 1220,
    targetPattern: ["n1", "n3", "n5", "n6", "n8"],
    hazards: [
      { x: 0.28, y: 0.5, r: 11 },
      { x: 0.54, y: 0.22, r: 11 },
      { x: 0.54, y: 0.78, r: 11 },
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
