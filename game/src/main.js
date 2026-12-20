// AURORA RESCUE — Glacier Medevac Flight.
// Chase-view flight game: aurora fjord rings, crevasse slalom, storm
// medkit rescue and a night ice-runway landing, with lit instruments
// (altitude / airspeed / heading) on a dense HUD the whole way.
// Keyboard + mouse, WebAudio sound, no assets and no network.

import { MISSIONS, buildCourse, objectiveTotal } from "./world.js";
import { drawScene } from "./render.js";
import { drawHud, drawCard } from "./hud.js";
import { ensureAudio, engineSound, toggleMute, audioMuted, sfx } from "./audio.js";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const statusEl = document.getElementById("status");
const params = new URLSearchParams(location.search);
const seed = Number(params.get("seed") || 7);
const shot = params.get("shot");

let W = 1280, H = 1024;
function resize() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  W = window.innerWidth; H = window.innerHeight;
  canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
window.addEventListener("resize", resize);
resize();

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const lerp = (a, b, t) => a + (b - a) * t;

const state = {
  phase: "title", // title | brief | fly | grade | over
  mission: 0, course: buildCourse(0, seed), objectiveTotal: objectiveTotal(0),
  t: 0, z: 0, x: 0, alt: 900, speed: 128, heading: 90,
  pitch: 0, roll: 0, vspeed: 0, throttle: 0.68,
  fuel: 100, hull: 100, score: 0, combo: 1, objectives: 0,
  timeLeft: 95, windNow: 0, stalling: false, paused: false,
  message: "", messageT: 0, messageColor: "#ffd54f",
  damageFlash: 0, dropping: 0, winching: false, winchT: 0,
  nextLabel: "", nextHint: "", landed: false, grade: "", totalScore: 0,
  stallBeepT: 0, shake: 0,
};
const keys = new Set();
const mouse = { x: 0.5, y: 0.5, active: false };

function say(text, color = "#ffd54f") {
  state.message = text; state.messageT = 2.2; state.messageColor = color;
  statusEl.textContent = text;
}

function startMission(index, keepScore) {
  state.mission = index;
  state.course = buildCourse(index, seed);
  state.objectiveTotal = objectiveTotal(index);
  state.z = 0; state.x = 0; state.pitch = 0; state.roll = 0;
  state.alt = index === 3 ? 850 : 900;
  state.speed = index === 3 ? 122 : 132;
  state.heading = 90; state.throttle = 0.68; state.vspeed = 0;
  state.fuel = index === 3 ? 46 : 100;
  state.hull = 100; state.combo = 1; state.objectives = 0;
  if (!keepScore) { state.score = 0; state.totalScore = 0; }
  state.timeLeft = MISSIONS[index].timeLimit;
  state.stalling = false; state.paused = false; state.landed = false;
  state.dropping = 0; state.winching = false; state.damageFlash = 0;
  state.phase = "brief";
  updateGuidance();
}

function missionGrade() {
  const frac = state.objectives / state.objectiveTotal;
  const health = (state.hull + state.fuel) / 200;
  const v = frac * 0.72 + health * 0.28;
  return v >= 0.88 ? "S" : v >= 0.72 ? "A" : v >= 0.52 ? "B" : "C";
}

function finishMission(reason) {
  state.grade = missionGrade();
  state.totalScore += state.score;
  state.phase = state.mission >= 3 ? "over" : "grade";
  state.finishReason = reason;
  sfx.grade();
  statusEl.textContent = `Mission complete, grade ${state.grade}`;
}

function damage(amount, why) {
  if (state.phase !== "fly") return;
  state.hull = clamp(state.hull - amount, 0, 100);
  state.combo = 1; state.damageFlash = 1; state.shake = 1;
  say(why + "  HULL " + Math.round(state.hull) + "%", "#ff8a80");
  sfx.damage();
  if (state.hull <= 0) finishMission("Hull gone — the glacier wins this one.");
}

function award(points, text) {
  const gained = points * state.combo;
  state.score += gained;
  state.combo = Math.min(8, state.combo + 1);
  state.objectives += 1;
  say(`${text}  +${gained}`, "#a7ffcb");
  return gained;
}

// Nearest unfinished objective drives the guidance panel + arrow hint.
function nextObjective() {
  return state.course.objects.find(
    (o) => !o.done && !o.hit && o.z > state.z + 10 &&
      ["ring", "gate", "pad", "survivor", "runway"].includes(o.kind));
}
function updateGuidance() {
  const o = nextObjective();
  if (!o) { state.nextLabel = "COURSE CLEAR"; state.nextHint = "Hold her steady…"; return; }
  const dist = Math.max(0, Math.round(o.z - state.z));
  const names = { ring: "◯ GOLD RING", gate: "▭ SLALOM GATE", pad: "✚ " + (o.label || "PAD"),
    survivor: "🧍 SURVIVOR", runway: "🛬 RWY 09" };
  const dx = o.x - state.x;
  const arrow = dx < -0.18 ? "←←" : dx > 0.18 ? "→→" : "▲ STRAIGHT";
  const altHint = o.kind === "ring" || o.kind === "gate"
    ? (o.alt > state.alt + 120 ? " · CLIMB" : o.alt < state.alt - 120 ? " · DESCEND" : " · LEVEL")
    : o.kind === "pad" ? " · SPACE TO DROP" : o.kind === "survivor" ? " · LOW + SLOW" : " · LINE UP";
  state.nextLabel = `${names[o.kind]}  ${dist} m  ${arrow}`;
  state.nextHint = `ALT ${Math.round(state.alt)} ft · ${Math.round(state.speed)} kt · HDG ${String(Math.round(state.heading)).padStart(3, "0")}°${altHint}`;
}

// Drop a medkit: scores when a lit pad is just ahead-below.
function dropMedkit() {
  if (state.phase !== "fly" || state.dropping > 0) return;
  state.dropping = 1;
  sfx.drop();
  const pad = state.course.objects.find(
    (o) => o.kind === "pad" && !o.done && o.z - state.z > -140 && o.z - state.z < 520);
  if (pad && Math.abs(pad.x - state.x) < 0.85) {
    pad.done = true;
    award(400, "✚ MEDKIT ON " + pad.label);
    sfx.padHit();
  } else if (state.mission === 2) {
    say("MEDKIT AWAY — NO PAD BELOW", "#ffcc80");
    state.combo = 1;
  }
}

// One physics step: throttle, pitch, roll, stall, wind, fuel, course.
function step(dt) {
  state.t += dt;
  // Screenshot staging holds the aircraft in the composed moment while
  // aurora, beacons and props keep animating around it.
  if (state.frozen) return;
  if (state.messageT > 0) state.messageT -= dt;
  if (state.damageFlash > 0) state.damageFlash = Math.max(0, state.damageFlash - dt * 2.4);
  if (state.dropping > 0) state.dropping = Math.max(0, state.dropping - dt * 1.5);
  if (state.phase !== "fly" || state.paused) { engineSound(state.throttle, state.speed, false); return; }

  const m = MISSIONS[state.mission];
  // Controls: arrows pitch/roll, W/S throttle, A/D bank, mouse steers.
  let pitchIn = 0, rollIn = 0;
  if (keys.has("arrowup")) pitchIn += 1;
  if (keys.has("arrowdown")) pitchIn -= 1;
  if (keys.has("arrowleft") || keys.has("a")) rollIn -= 1;
  if (keys.has("arrowright") || keys.has("d")) rollIn += 1;
  if (keys.has("w")) state.throttle = clamp(state.throttle + dt * 0.55, 0, 1);
  if (keys.has("s")) state.throttle = clamp(state.throttle - dt * 0.55, 0, 1);
  if (mouse.active && !keys.size) {
    rollIn = clamp((mouse.x - 0.5) * 3.2, -1, 1);
    pitchIn = clamp((0.5 - mouse.y) * 2.6, -1, 1);
  }
  state.roll = lerp(state.roll, rollIn, dt * 5);
  // Pitch holds most of its trim when the stick is released, so a descent
  // continues until the pilot flares — essential for the RWY 09 landing.
  state.pitch = lerp(state.pitch, pitchIn * 0.58, dt * (pitchIn !== 0 ? 4 : 0.55));

  // Airspeed chases throttle; climbing bleeds it, diving gains it.
  const targetSpeed = 46 + state.throttle * 128 - state.pitch * 34;
  state.speed = lerp(state.speed, targetSpeed, dt * 0.55);
  state.stalling = state.speed < 64;
  if (state.stalling) {
    state.pitch = lerp(state.pitch, -0.75, dt * 2.2);
    state.shake = Math.max(state.shake, 0.55);
    state.stallBeepT -= dt;
    if (state.stallBeepT <= 0) { sfx.stall(); state.stallBeepT = 0.55; }
  }
  state.shake = Math.max(0, state.shake - dt * 2);

  // Wind gusts shove the aircraft sideways, worst in the storm.
  state.windNow = (Math.sin(state.t * 0.7) + Math.sin(state.t * 1.9 + 2)) * 0.5 * m.wind;
  state.x += (state.roll * 1.55 + state.windNow * 0.55) * dt;
  state.x = clamp(state.x, -2.5, 2.5);
  state.heading = 90 + state.roll * 26 + state.windNow * 7;

  // Altitude from pitch and speed; ground is unforgiving.
  const climb = state.pitch * (state.speed - 52) * 55 - (state.stalling ? 2600 : 0);
  state.vspeed = lerp(state.vspeed, climb, dt * 3);
  state.alt += (state.vspeed / 60) * dt;
  state.alt = clamp(state.alt, 0, 3200);
  state.z += state.speed * 2.55 * dt;
  state.fuel = clamp(state.fuel - dt * (0.55 + state.throttle * 0.85), 0, 100);
  if (state.fuel <= 0) { state.throttle = 0; say("⛽ TANKS DRY — GLIDE!", "#ff8a80"); }
  state.timeLeft -= dt;
  engineSound(state.throttle, state.speed, true);

  checkCourseObjects(dt);
  updateGuidance();

  if (state.alt <= 26 && state.mission < 3) {
    state.alt = 240; state.pitch = 0.4;
    damage(16, "💥 BELLY-SCRAPED THE ICE");
  }
  if (state.timeLeft <= 0) finishMission("Out of time — base recalls you.");
  if (state.z >= state.course.length && state.phase === "fly") {
    finishMission(state.mission === 3 && !state.landed
      ? "You overflew the strip — go around next time." : "Course complete.");
  }
}

// Rings, gates, towers, birds, pads, survivors, fuel and the runway.
function checkCourseObjects(dt) {
  state.winching = false;
  for (const o of state.course.objects) {
    const dz = o.z - state.z;
    if (o.done || o.hit) continue;
    if ((o.kind === "ring" || o.kind === "gate") && dz < 0 && dz > -160) {
      const dxOk = Math.abs(o.x - state.x) < 0.62;
      const altOk = Math.abs(o.alt - state.alt) < 300;
      o.done = true;
      if (dxOk && altOk) { award(300, o.kind === "ring" ? "◯ RING THREADED" : "▭ GATE CLEAN"); sfx.ring(state.combo); }
      else { o.hit = true; state.combo = 1; say(o.kind === "ring" ? "◯ RING MISSED" : "▭ GATE MISSED", "#ffcc80"); sfx.miss(); }
    }
    if (o.kind === "tower" && Math.abs(dz) < 55 && Math.abs(o.x - state.x) < 0.34 && state.alt < 980) {
      o.hit = true; damage(18, "🧊 ICE TOWER STRIKE");
    }
    if (o.kind === "birds" && Math.abs(dz) < 60 && Math.abs(o.x - state.x) < 0.5 &&
        Math.abs(o.alt - state.alt) < 240) {
      o.hit = true; damage(9, "🪶 BIRD STRIKE");
    }
    if (o.kind === "fuel" && Math.abs(dz) < 90 && Math.abs(o.x - state.x) < 0.62 &&
        Math.abs(o.alt - state.alt) < 330) {
      o.done = true; state.fuel = clamp(state.fuel + 42, 0, 100);
      state.score += 120; say("⛽ FUEL +42%", "#a7ffcb"); sfx.fuel();
    }
    if (o.kind === "survivor" && Math.abs(dz) < 260 && Math.abs(o.x - state.x) < 0.6 &&
        state.alt < 430 && state.speed < 112) {
      state.winching = true;
      state.winchT += dt;
      if (state.winchT > 0.85) {
        o.done = true; state.winchT = 0;
        award(500, "🧍 SURVIVOR WINCHED ABOARD"); sfx.winch();
      }
    }
    if (o.kind === "pad" && dz < -260) { o.hit = true; state.combo = 1; say("✚ PAD FLOWN PAST", "#ffcc80"); }
    if (o.kind === "runway" && dz < 750 && !state.landed) {
      const aligned = Math.abs(state.x) < 0.42;
      if (state.alt <= 78) {
        if (aligned && state.speed <= 122 && state.vspeed > -1450) {
          state.landed = true; o.done = true;
          const butter = state.vspeed > -520 && state.speed < 104;
          award(butter ? 900 : 600, butter ? "🛬 BUTTER LANDING RWY 09" : "🛬 LANDED RWY 09");
          sfx.touchdown();
          finishMission(butter ? "A greaser on the ice. The team is home."
            : "Down safe on RWY 09. The team is home.");
        } else {
          state.alt = 330; state.pitch = 0.5; o.hit = false;
          damage(14, aligned ? "🛬 TOO FAST / TOO HARD — GO AROUND" : "🛬 OFF THE STRIP — GO AROUND");
          state.z = Math.max(0, o.z - 2400);
          say("GO AROUND — LINE UP ON THE LIGHTS", "#ffcc80");
        }
      }
    }
  }
}

// --- screens ----------------------------------------------------------------

function drawTitle() {
  drawCard(ctx, W, H, { height: 640, items: [
    { text: "✚ AURORA RESCUE ✚", big: true, size: 74, color: "#ffd54f", gap: 66 },
    { text: "GLACIER MEDEVAC FLIGHT", big: true, size: 40, color: "#8fe3ff", gap: 62 },
    { text: "Four missions over one aurora fjord: gold rings,", size: 25, gap: 36 },
    { text: "a crevasse slalom, a storm medkit rescue,", size: 25, gap: 36 },
    { text: "and a night landing on the ice runway RWY 09.", size: 25, gap: 54 },
    { text: "↑↓ pitch · ←→ / A D bank · W S throttle · mouse steers", size: 24, color: "#a7ffcb", gap: 38 },
    { text: "SPACE drop medkit · P pause · M mute · R restart", size: 24, color: "#a7ffcb", gap: 58 },
    { text: "Watch ALTITUDE · AIRSPEED · HEADING — don't stall her.", size: 24, color: "#ffcc80", gap: 62 },
    { text: "▶  PRESS ENTER OR CLICK TO FLY", big: true, size: 38, color: "#ffffff", gap: 40 },
  ]});
}

function drawBrief() {
  const m = MISSIONS[state.mission];
  drawCard(ctx, W, H, { height: 470, items: [
    { text: m.title, big: true, size: 52, color: "#ffd54f", gap: 70 },
    { text: m.brief, size: 27, gap: 52 },
    { text: "OBJECTIVE: " + m.objective, size: 26, color: "#a7ffcb", gap: 46 },
    { text: `ALT ${Math.round(state.alt)} ft · ${Math.round(state.speed)} kt · HDG 090° · FUEL ${Math.round(state.fuel)}%`,
      size: 25, color: "#8fe3ff", gap: 66 },
    { text: "▶  ENTER / CLICK — THROTTLES UP", big: true, size: 36, gap: 40 },
  ]});
}

function drawGrade() {
  const last = state.phase === "over";
  drawCard(ctx, W, H, { height: 560, items: [
    { text: last ? "✚ ALL SOULS HOME ✚" : "MISSION COMPLETE", big: true, size: 54, color: "#ffd54f", gap: 64 },
    { text: state.finishReason || "", size: 26, gap: 52 },
    { text: "GRADE  " + state.grade, big: true, size: 92,
      color: state.grade === "S" ? "#ffd54f" : "#a7ffcb", gap: 96 },
    { text: `Objectives ${state.objectives}/${state.objectiveTotal} · Hull ${Math.round(state.hull)}% · Fuel ${Math.round(state.fuel)}%`,
      size: 26, color: "#8fe3ff", gap: 46 },
    { text: `Mission score ${state.score.toLocaleString("en-US")} · Total ${state.totalScore.toLocaleString("en-US")}`,
      size: 28, gap: 62 },
    { text: last ? "▶  ENTER — FLY THE WHOLE RESCUE AGAIN" : "▶  ENTER — NEXT MISSION",
      big: true, size: 34, gap: 40 },
  ]});
}

function frame(now) {
  requestAnimationFrame(frame);
  const dt = clamp((now - (frame.last || now)) / 1000, 0, 0.05);
  frame.last = now;
  step(dt);
  ctx.save();
  if (state.shake > 0) {
    ctx.translate((Math.random() - 0.5) * 14 * state.shake, (Math.random() - 0.5) * 10 * state.shake);
  }
  drawScene(ctx, W, H, state);
  ctx.restore();
  if (state.phase === "fly" || state.phase === "brief") drawHud(ctx, W, H, state);
  if (state.phase === "title") { drawHud(ctx, W, H, state); drawTitle(); }
  if (state.phase === "brief") drawBrief();
  if (state.phase === "grade" || state.phase === "over") { drawHud(ctx, W, H, state); drawGrade(); }
  // Machine-readable state for play-testing (also handy for screen readers).
  window.__auroraState = state;
  window.__aurora = {
    phase: state.phase, mission: state.mission, z: Math.round(state.z),
    x: Math.round(state.x * 100) / 100, roll: Math.round(state.roll * 100) / 100,
    pitch: Math.round(state.pitch * 100) / 100, vspeed: Math.round(state.vspeed),
    alt: Math.round(state.alt), speed: Math.round(state.speed),
    heading: Math.round(state.heading), score: state.score,
    objectives: state.objectives, fuel: Math.round(state.fuel),
    hull: Math.round(state.hull), landed: state.landed, grade: state.grade,
  };
}

// --- input ------------------------------------------------------------------

function advance() {
  ensureAudio();
  if (state.phase === "title") startMission(0, false);
  else if (state.phase === "brief") { state.phase = "fly"; say(MISSIONS[state.mission].objective, "#a7ffcb"); }
  else if (state.phase === "grade") startMission(state.mission + 1, true);
  else if (state.phase === "over") startMission(0, false);
}

window.addEventListener("keydown", (e) => {
  const key = e.key.toLowerCase();
  if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(key)) e.preventDefault();
  ensureAudio();
  if (key === "enter") { advance(); return; }
  if (key === " ") { if (state.phase === "fly") dropMedkit(); else advance(); return; }
  if (key === "p" && state.phase === "fly") { state.paused = !state.paused; return; }
  if (key === "m") { say(audioMuted() || toggleMute() ? "🔇 MUTED" : "🔊 SOUND ON"); return; }
  if (key === "r" && state.phase !== "title") { startMission(state.mission, state.mission > 0); return; }
  keys.add(key);
});
window.addEventListener("keyup", (e) => keys.delete(e.key.toLowerCase()));
canvas.addEventListener("pointermove", (e) => {
  mouse.x = e.clientX / W; mouse.y = e.clientY / H; mouse.active = true;
});
canvas.addEventListener("pointerdown", () => {
  ensureAudio();
  if (state.phase === "fly") dropMedkit(); else advance();
});

// Screenshot staging: ?shot=cover|crevasse|storm|landing drops the plane
// into a representative moment of each mission, HUD lit, target ahead.
function stageShot(name) {
  const setups = {
    cover:    { mission: 0, z: 1330, x: 0.08, alt: 985, speed: 138, score: 1250, combo: 3, objectives: 2 },
    crevasse: { mission: 1, z: 1290, x: 0.30, alt: 650, speed: 126, score: 2100, combo: 4, objectives: 3 },
    storm:    { mission: 2, z: 990, x: 0.55, alt: 540, speed: 108, score: 3400, combo: 3, objectives: 4 },
    landing:  { mission: 3, z: 3120, x: 0.05, alt: 300, speed: 104, score: 5200, combo: 5, objectives: 4 },
  };
  const s = setups[name];
  if (!s) return;
  startMission(s.mission, false);
  Object.assign(state, s, { phase: "fly", frozen: true, throttle: 0.72, fuel: s.mission === 3 ? 38 : 82,
    hull: 92, pitch: s.mission === 3 ? -0.22 : 0.08, roll: s.mission === 1 ? 0.38 : 0.12,
    timeLeft: 64, t: 12.5 });
  state.heading = 90 + state.roll * 26;
  state.vspeed = s.mission === 3 ? -420 : 180;
  if (s.mission === 2) state.dropping = 0.72;
  updateGuidance();
  say(s.mission === 0 ? "◯ RING THREADED  +900" : s.mission === 1 ? "▭ GATE CLEAN  +1200"
    : s.mission === 2 ? "✚ MEDKIT AWAY" : "RWY 09 · ON GLIDEPATH", "#a7ffcb");
}
if (shot) stageShot(shot);
else updateGuidance();

requestAnimationFrame(frame);
