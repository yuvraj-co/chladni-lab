/**
 * Curated harmonic presets for square and circular Chladni plates.
 */

export const SQUARE_PRESETS = [
  { id: "cross", name: "Maltese Cross", m: 1, n: 3, mix: 0.5, shape: "square" },
  { id: "butterfly", name: "Butterfly", m: 2, n: 5, mix: 0.5, shape: "square" },
  { id: "cathedral", name: "Cathedral", m: 3, n: 5, mix: 0.5, shape: "square" },
  { id: "lattice", name: "Diamond Lattice", m: 4, n: 6, mix: 0.5, shape: "square" },
  { id: "labyrinth", name: "Labyrinth", m: 3, n: 8, mix: 0.5, shape: "square" },
  { id: "lotus", name: "Lotus", m: 5, n: 7, mix: 0.42, shape: "square" },
  { id: "woven", name: "Woven Silk", m: 6, n: 9, mix: 0.5, shape: "square" },
  { id: "star", name: "Resonance Star", m: 2, n: 7, mix: 0.65, shape: "square" },
];

export const CIRCULAR_PRESETS = [
  { id: "ring", name: "Solstice Ring", m: 0, n: 2, mix: 0.5, shape: "circular" },
  { id: "bullseye", name: "Concentric", m: 0, n: 4, mix: 0.5, shape: "circular" },
  { id: "quatrefoil", name: "Quatrefoil", m: 2, n: 2, mix: 0.5, shape: "circular" },
  { id: "rosette", name: "Rosette", m: 4, n: 2, mix: 0.5, shape: "circular" },
  { id: "starfish", name: "Starfish", m: 5, n: 3, mix: 0.5, shape: "circular" },
  { id: "mandala", name: "Mandala", m: 6, n: 4, mix: 0.5, shape: "circular" },
  { id: "turbine", name: "Turbine", m: 3, n: 5, mix: 0.3, shape: "circular" },
  { id: "bloom", name: "Radial Bloom", m: 8, n: 3, mix: 0.5, shape: "circular" },
];

export const SAND_PALETTES = [
  {
    id: "quartz",
    label: "Quartz",
    bg: "#e8dec8",
    rgb: [232, 222, 200],
    glow: "rgba(232, 222, 200, 0.25)",
  },
  {
    id: "brass",
    label: "Brass",
    bg: "#d9a95e",
    rgb: [217, 169, 94],
    glow: "rgba(217, 169, 94, 0.25)",
  },
  {
    id: "copper",
    label: "Copper",
    bg: "#cf8161",
    rgb: [207, 129, 97],
    glow: "rgba(207, 129, 97, 0.25)",
  },
  {
    id: "mica",
    label: "Mica",
    bg: "#cfd8dc",
    rgb: [207, 216, 220],
    glow: "rgba(207, 216, 220, 0.25)",
  },
];
