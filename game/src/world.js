// AURORA RESCUE world data: four medevac missions over one glacier fjord,
// flown as 120 procedural sorties — 4 missions x 6 storm seeds x 5 aurora
// skies. The storm seed re-lays the course (rings, gates, pads, survivors,
// towers, birds all move) and scales the wind; the aurora sky re-lights it.
// Every sortie is deterministic: same seed, same glacier, every run.

export const MISSIONS = [
  {
    id: "fjord",
    title: "MISSION 1 · AURORA FJORD",
    objective: "Thread 8 gold rings · winch 2 souls (+70 kg each)",
    brief: "Dawn patrol. Rings over the water, souls on the ice.",
    length: 5200, timeLimit: 95, wind: 0.12,
    sky: ["#062a44", "#0b4a63", "#7fd8c9"], water: "#0d5a73", ice: "#dff6ff",
    rock: "#274b63", snow: "#f4fbff", fog: "rgba(140,225,215,0.16)",
  },
  {
    id: "crevasse",
    title: "MISSION 2 · CREVASSE SLALOM",
    objective: "Slalom 9 gates · winch 2 souls (+70 kg each)",
    brief: "The glacier cracked open. Gates low, towers everywhere.",
    length: 5600, timeLimit: 100, wind: 0.25,
    sky: ["#123a6e", "#2d6fa8", "#bfe6ff"], water: "#9fd4ee", ice: "#eaf9ff",
    rock: "#3a6b94", snow: "#ffffff", fog: "rgba(190,230,255,0.14)",
  },
  {
    id: "storm",
    title: "MISSION 3 · STORM RESCUE",
    objective: "Drop medkits on 6 pads · winch 3 souls (+70 kg each)",
    brief: "A storm stranded a research team. SPACE drops a medkit.",
    length: 6200, timeLimit: 120, wind: 1.0,
    sky: ["#1a2438", "#3d4a63", "#8fa3b8"], water: "#274b5e", ice: "#cfdde8",
    rock: "#2c3a4c", snow: "#e8eef4", fog: "rgba(160,175,195,0.22)",
  },
  {
    id: "landing",
    title: "MISSION 4 · NIGHT ICE-RUNWAY",
    objective: "Winch 1 last soul · land RWY 09 heavy, under 120 kt",
    brief: "Fuel low, cabin full, aurora high. Bring them all home.",
    length: 4800, timeLimit: 110, wind: 0.35,
    sky: ["#020914", "#071c33", "#123a52"], water: "#06283d", ice: "#b9d9ea",
    rock: "#10283e", snow: "#d9ecf7", fog: "rgba(90,160,200,0.12)",
  },
];

// 6 storm seeds: each one re-lays every course and scales wind + fog.
export const STORMS = [
  { name: "CALM DAWN", windMul: 0.55, fogMul: 0.6 },
  { name: "CROSSWIND", windMul: 0.85, fogMul: 0.85 },
  { name: "GUST FRONT", windMul: 1.1, fogMul: 1.0 },
  { name: "SNOW SQUALL", windMul: 1.3, fogMul: 1.35 },
  { name: "WHITEOUT", windMul: 1.45, fogMul: 1.8 },
  { name: "POLAR VORTEX", windMul: 1.6, fogMul: 1.2 },
];

// 5 aurora skies: palette, fog tint, aurora ribbon colours, star strength.
export const SKIES = [
  { name: "AURORA GREEN", sky: null, fog: null, stars: 1.0,
    aurora: ["rgba(64,255,170,0.30)", "rgba(64,220,255,0.20)", "rgba(190,110,255,0.16)"] },
  { name: "VIOLET VEIL", sky: ["#160a33", "#33205e", "#8f7fd8"], fog: "rgba(170,140,255,0.16)", stars: 1.15,
    aurora: ["rgba(190,110,255,0.34)", "rgba(255,110,220,0.20)", "rgba(90,160,255,0.18)"] },
  { name: "POLAR DAWN", sky: ["#2a4a6e", "#7fa8c8", "#ffd9a8"], fog: "rgba(255,215,170,0.15)", stars: 0.35,
    aurora: ["rgba(120,255,200,0.18)", "rgba(255,190,120,0.16)", "rgba(160,200,255,0.14)"] },
  { name: "MIDNIGHT BLUE", sky: ["#010614", "#041a33", "#0d3a5c"], fog: "rgba(70,140,200,0.13)", stars: 1.4,
    aurora: ["rgba(60,200,255,0.32)", "rgba(64,255,170,0.22)", "rgba(80,120,255,0.20)"] },
  { name: "EMBER DUSK", sky: ["#2a1030", "#6e2a3a", "#ff9a5c"], fog: "rgba(255,160,110,0.15)", stars: 0.6,
    aurora: ["rgba(255,170,80,0.26)", "rgba(255,110,140,0.20)", "rgba(120,255,190,0.16)"] },
];

// 4 missions x 6 storm seeds x 5 aurora skies = 120 sorties.
export const SORTIE_TOTAL = MISSIONS.length * STORMS.length * SKIES.length;
export function sortieNumber(missionIndex, stormIndex, skyIndex) {
  return (missionIndex * STORMS.length + stormIndex) * SKIES.length + skyIndex + 1;
}

// The hook, in numbers: every soul winched aboard is +70 kg that stays
// aboard for the rest of the campaign. Cabin holds 6 souls = +420 kg.
export const SOUL_KG = 70;
export const CABIN_SOULS = 6;
export function stallSpeedKt(souls) { return 64 + souls * 4; } // 64 -> 88 kt full

// Small deterministic PRNG: same seed, same glacier, every run.
export function makeRng(seed) {
  let s = (seed >>> 0) || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

// Build one sortie course: a list of course objects sorted by distance z.
// Lateral position x is in "runway widths" (-2.4 .. 2.4), alt is feet.
// The storm seed jitters every object's z/x/alt, so no two of the 6 seeds
// lay the same course; the sky variant re-lights it and thickens the fog.
export function buildCourse(missionIndex, seed, stormIndex = 2, skyIndex = 0) {
  const base = MISSIONS[missionIndex];
  const storm = STORMS[stormIndex];
  const sky = SKIES[skyIndex];
  const mission = {
    ...base,
    wind: base.wind * storm.windMul,
    sky: sky.sky || base.sky,
    fog: sky.fog || base.fog,
  };
  const rnd = makeRng(seed * 7919 + missionIndex * 104729 + stormIndex * 1299709 + 17);
  const jit = (amt) => (rnd() - 0.5) * 2 * amt;
  const objects = [];
  const add = (kind, z, x, alt, extra = {}) =>
    objects.push({ kind, z, x, alt, done: false, hit: false, ...extra });

  if (missionIndex === 0) {
    for (let i = 0; i < 8; i++) {
      add("ring", 700 + i * 540 + jit(90), Math.sin(i * 1.35) * 0.85 + jit(0.38),
        620 + (i % 3) * 260 + jit(110));
    }
    for (let i = 0; i < 7; i++) add("birds", 900 + i * 640 + jit(140), (rnd() - 0.5) * 2.4, 700 + rnd() * 500);
    for (let i = 0; i < 2; i++) {
      add("survivor", 2550 + i * 1750 + jit(160), (i % 2 ? 1 : -1) * (0.75 + rnd() * 0.4), 0,
        { label: "SURVIVOR" });
    }
    add("fuel", 2100 + jit(150), -0.9 + jit(0.4), 760); add("fuel", 3900 + jit(150), 0.8 + jit(0.4), 980);
  }
  if (missionIndex === 1) {
    for (let i = 0; i < 9; i++) {
      const gx = (i % 2 === 0 ? -1 : 1) * (0.55 + rnd() * 0.35);
      add("gate", 650 + i * 540 + jit(80), gx, 520 + (i % 3) * 150 + jit(80));
      add("tower", 650 + i * 540 + jit(80), gx > 0 ? gx - 1.5 : gx + 1.5, 0);
      add("tower", 920 + i * 540 + jit(120), (rnd() - 0.5) * 3.4, 0);
    }
    for (let i = 0; i < 2; i++) {
      add("survivor", 2200 + i * 2100 + jit(170), (i % 2 ? -1 : 1) * (0.7 + rnd() * 0.45), 0,
        { label: "SURVIVOR" });
    }
    add("fuel", 2600 + jit(150), jit(0.5), 700); add("fuel", 4400 + jit(150), -0.6 + jit(0.4), 620);
  }
  if (missionIndex === 2) {
    for (let i = 0; i < 6; i++) {
      add("pad", 800 + i * 820 + jit(110), Math.sin(i * 2.1) * 1.05 + jit(0.4), 0,
        { label: "PAD " + (i + 1) });
    }
    for (let i = 0; i < 3; i++) {
      add("survivor", 1250 + i * 1650 + jit(150), (i % 2 ? 1 : -1) * (0.55 + rnd() * 0.45), 0,
        { label: "SURVIVOR" });
    }
    for (let i = 0; i < 6; i++) add("tower", 1000 + i * 850 + jit(140), (rnd() - 0.5) * 3.6, 0);
    add("fuel", 3000 + jit(150), 0.5 + jit(0.4), 640);
  }
  if (missionIndex === 3) {
    for (let i = 0; i < 4; i++) {
      add("ring", 600 + i * 620 + jit(80), Math.sin(i * 1.1) * 0.5 + jit(0.3), 820 - i * 170 + jit(70));
    }
    add("survivor", 1650 + jit(130), (rnd() > 0.5 ? 1 : -1) * (0.65 + rnd() * 0.4), 0,
      { label: "SURVIVOR" });
    add("runway", mission.length - 1100, 0, 0, { label: "RWY 09" });
    add("fuel", 1700 + jit(140), -0.8 + jit(0.4), 820);
    for (let i = 0; i < 4; i++) add("tower", 900 + i * 800 + jit(120), (i % 2 ? 1 : -1) * 1.9, 0);
  }
  objects.sort((a, b) => a.z - b.z);
  return {
    mission, objects, length: mission.length,
    stormIndex, skyIndex, storm, sky,
    sortie: sortieNumber(missionIndex, stormIndex, skyIndex),
    fogMul: storm.fogMul,
  };
}

// How many objectives a mission asks for, for the HUD counter and grading.
// Rings/gates/pads + every survivor (+70 kg) + the RWY 09 landing.
export function objectiveTotal(missionIndex) {
  return [10, 11, 9, 6][missionIndex];
}
