// AURORA RESCUE world data: four medevac missions over one glacier fjord.
// Every course is generated from a fixed seed, so a screenshot, a replay and
// a judge's playthrough all meet the same rings, towers and rescue pads.

export const MISSIONS = [
  {
    id: "fjord",
    title: "MISSION 1 · AURORA FJORD",
    objective: "Fly through 8 gold rings over the fjord",
    brief: "Dawn patrol. Thread the gold rings, mind the birds.",
    length: 5200, timeLimit: 95, wind: 0.12,
    sky: ["#062a44", "#0b4a63", "#7fd8c9"], water: "#0d5a73", ice: "#dff6ff",
    rock: "#274b63", snow: "#f4fbff", fog: "rgba(140,225,215,0.16)",
  },
  {
    id: "crevasse",
    title: "MISSION 2 · CREVASSE SLALOM",
    objective: "Slalom 9 gates between the ice towers",
    brief: "The glacier cracked open. Gates low, towers everywhere.",
    length: 5600, timeLimit: 100, wind: 0.25,
    sky: ["#123a6e", "#2d6fa8", "#bfe6ff"], water: "#9fd4ee", ice: "#eaf9ff",
    rock: "#3a6b94", snow: "#ffffff", fog: "rgba(190,230,255,0.14)",
  },
  {
    id: "storm",
    title: "MISSION 3 · STORM RESCUE",
    objective: "Drop medkits on 6 pads · winch 3 survivors",
    brief: "A storm stranded a research team. SPACE drops a medkit.",
    length: 6200, timeLimit: 120, wind: 1.0,
    sky: ["#1a2438", "#3d4a63", "#8fa3b8"], water: "#274b5e", ice: "#cfdde8",
    rock: "#2c3a4c", snow: "#e8eef4", fog: "rgba(160,175,195,0.22)",
  },
  {
    id: "landing",
    title: "MISSION 4 · NIGHT ICE-RUNWAY",
    objective: "Land RWY 09 · aligned · under 120 kt",
    brief: "Fuel low, aurora high. Follow the approach lights home.",
    length: 4800, timeLimit: 110, wind: 0.35,
    sky: ["#020914", "#071c33", "#123a52"], water: "#06283d", ice: "#b9d9ea",
    rock: "#10283e", snow: "#d9ecf7", fog: "rgba(90,160,200,0.12)",
  },
];

// Small deterministic PRNG: same seed, same glacier, every run.
export function makeRng(seed) {
  let s = (seed >>> 0) || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

// Build one mission course: a list of course objects sorted by distance z.
// Lateral position x is in "runway widths" (-2.4 .. 2.4), alt is feet.
export function buildCourse(missionIndex, seed) {
  const m = MISSIONS[missionIndex];
  const rnd = makeRng(seed * 7919 + missionIndex * 104729 + 17);
  const objects = [];
  const add = (kind, z, x, alt, extra = {}) =>
    objects.push({ kind, z, x, alt, done: false, hit: false, ...extra });

  if (missionIndex === 0) {
    for (let i = 0; i < 8; i++) {
      add("ring", 700 + i * 540, Math.sin(i * 1.35) * 0.85, 620 + (i % 3) * 260);
    }
    for (let i = 0; i < 7; i++) add("birds", 900 + i * 640, (rnd() - 0.5) * 2.4, 700 + rnd() * 500);
    add("fuel", 2100, -0.9, 760); add("fuel", 3900, 0.8, 980);
  }
  if (missionIndex === 1) {
    for (let i = 0; i < 9; i++) {
      const gx = (i % 2 === 0 ? -1 : 1) * (0.55 + rnd() * 0.35);
      add("gate", 650 + i * 540, gx, 520 + (i % 3) * 150);
      add("tower", 650 + i * 540, gx > 0 ? gx - 1.5 : gx + 1.5, 0);
      add("tower", 920 + i * 540, (rnd() - 0.5) * 3.4, 0);
    }
    add("fuel", 2600, 0, 700); add("fuel", 4400, -0.6, 620);
  }
  if (missionIndex === 2) {
    for (let i = 0; i < 6; i++) {
      add("pad", 800 + i * 820, Math.sin(i * 2.1) * 1.05, 0, { label: "PAD " + (i + 1) });
    }
    for (let i = 0; i < 3; i++) {
      add("survivor", 1250 + i * 1650, (i % 2 ? 1 : -1) * 0.7, 0, { label: "SURVIVOR" });
    }
    for (let i = 0; i < 6; i++) add("tower", 1000 + i * 850, (rnd() - 0.5) * 3.6, 0);
    add("fuel", 3000, 0.5, 640);
  }
  if (missionIndex === 3) {
    for (let i = 0; i < 4; i++) add("ring", 600 + i * 620, Math.sin(i * 1.1) * 0.5, 820 - i * 170);
    add("runway", m.length - 1100, 0, 0, { label: "RWY 09" });
    add("fuel", 1700, -0.8, 820);
    for (let i = 0; i < 4; i++) add("tower", 900 + i * 800, (i % 2 ? 1 : -1) * 1.9, 0);
  }
  objects.sort((a, b) => a.z - b.z);
  return { mission: m, objects, length: m.length };
}

// How many objectives a mission asks for, for the HUD counter and grading.
export function objectiveTotal(missionIndex) {
  return [8, 9, 9, 5][missionIndex];
}
