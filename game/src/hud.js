// AURORA RESCUE HUD: dense, lit instruments with big numbers —
// altitude, airspeed and heading readable at thumbnail size, plus a
// compass tape, artificial horizon, throttle, fuel, hull and score.
// The hook is always on screen: LOAD n/6 SOULS · +kg · STALL kt, and the
// sortie identity (n/120 · storm seed · aurora sky) under the mission title.

function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
function pad(n, w) { return String(Math.round(n)).padStart(w, "0"); }

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = "rgba(4,22,36,0.72)";
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 14); ctx.fill();
  ctx.strokeStyle = "rgba(110,220,255,0.55)"; ctx.lineWidth = 2; ctx.stroke();
}

function label(ctx, text, x, y, size, color, align = "center") {
  ctx.font = `800 ${size}px system-ui, sans-serif`;
  ctx.textAlign = align; ctx.fillStyle = color;
  ctx.fillText(text, x, y);
}

function bigNumber(ctx, text, x, y, size, color) {
  ctx.font = `900 ${size}px ui-monospace, Menlo, monospace`;
  ctx.textAlign = "center";
  ctx.strokeStyle = "rgba(0,0,0,0.65)"; ctx.lineWidth = size / 9;
  ctx.strokeText(text, x, y);
  ctx.fillStyle = color; ctx.fillText(text, x, y);
}

// Compass tape across the top with the current heading boxed in gold.
function drawCompass(ctx, W, state) {
  const w = Math.min(440, W * 0.38), x = W / 2 - w / 2, y = 14;
  panel(ctx, x, y, w, 58);
  const pxPerDeg = w / 90;
  ctx.save();
  ctx.beginPath(); ctx.roundRect(x + 4, y + 4, w - 8, 50, 10); ctx.clip();
  const firstTick = Math.ceil((state.heading - 48) / 5) * 5;
  for (let tick = firstTick; tick <= state.heading + 48; tick += 5) {
    const heading = ((tick % 360) + 360) % 360;
    const tx = W / 2 + (tick - state.heading) * pxPerDeg;
    ctx.strokeStyle = "rgba(190,235,255,0.8)"; ctx.lineWidth = heading % 30 === 0 ? 3 : 1.5;
    ctx.beginPath(); ctx.moveTo(tx, y + 34); ctx.lineTo(tx, y + (heading % 30 === 0 ? 50 : 43)); ctx.stroke();
    if (heading % 30 === 0) {
      const names = { 0: "N", 30: "03", 60: "06", 90: "E", 120: "12", 150: "15", 180: "S", 210: "21", 240: "24", 270: "W", 300: "30", 330: "33" };
      label(ctx, names[heading], tx, y + 28, 21, heading % 90 === 0 ? "#ffd54f" : "#cfeeff");
    }
  }
  ctx.restore();
  ctx.fillStyle = "#ffc21f";
  ctx.beginPath(); ctx.moveTo(W / 2 - 11, y + 58); ctx.lineTo(W / 2 + 11, y + 58);
  ctx.lineTo(W / 2, y + 72); ctx.closePath(); ctx.fill();
}

// Artificial horizon ball that rolls and pitches with the aircraft.
function drawHorizon(ctx, cx, cy, r, state) {
  ctx.save();
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.clip();
  ctx.translate(cx, cy); ctx.rotate(-state.roll * 0.85);
  const pitchPx = state.pitch * r * 0.8;
  ctx.fillStyle = "#2d7fc4"; ctx.fillRect(-r * 1.6, -r * 1.6 + pitchPx, r * 3.2, r * 1.6);
  ctx.fillStyle = "#8a5a33"; ctx.fillRect(-r * 1.6, pitchPx, r * 3.2, r * 1.6);
  ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(-r * 1.6, pitchPx); ctx.lineTo(r * 1.6, pitchPx); ctx.stroke();
  ctx.lineWidth = 2;
  for (const dy of [-0.45, 0.45]) {
    ctx.beginPath(); ctx.moveTo(-r * 0.4, pitchPx + dy * r);
    ctx.lineTo(r * 0.4, pitchPx + dy * r); ctx.stroke();
  }
  ctx.restore();
  ctx.strokeStyle = "rgba(110,220,255,0.7)"; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.stroke();
  // Fixed aircraft symbol.
  ctx.strokeStyle = "#ffd54f"; ctx.lineWidth = 4; ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(cx - r * 0.62, cy); ctx.lineTo(cx - r * 0.2, cy); ctx.lineTo(cx - r * 0.2, cy + r * 0.14);
  ctx.moveTo(cx + r * 0.62, cy); ctx.lineTo(cx + r * 0.2, cy); ctx.lineTo(cx + r * 0.2, cy + r * 0.14);
  ctx.stroke();
  ctx.fillStyle = "#ffd54f"; ctx.beginPath(); ctx.arc(cx, cy, 3.5, 0, 7); ctx.fill();
}

function drawBar(ctx, x, y, w, h, frac, color, warnColor) {
  ctx.fillStyle = "rgba(255,255,255,0.14)";
  ctx.beginPath(); ctx.roundRect(x, y, w, h, h / 2); ctx.fill();
  ctx.fillStyle = frac < 0.25 ? warnColor : color;
  if (frac > 0.01) {
    ctx.beginPath(); ctx.roundRect(x, y, Math.max(h, w * clamp(frac, 0, 1)), h, h / 2); ctx.fill();
  }
}

// The full instrument cluster. state carries every value shown here.
export function drawHud(ctx, W, H, state) {
  const u = clamp(W / 1280, 0.62, 1.25);
  drawCompass(ctx, W, state);

  // Mission banner, top-left: title, objective, sortie, and the LOAD hook.
  const souls = state.souls || 0;
  const loadKg = souls * 70;
  const stallKt = 64 + souls * 4;
  panel(ctx, 16, 14, 452 * u, 140 * u);
  label(ctx, state.course.mission.title, 16 + 226 * u, 14 + 32 * u, 22.5 * u, "#ffd54f");
  label(ctx, state.course.mission.objective, 16 + 226 * u, 14 + 58 * u, 15.5 * u, "#dff4ff");
  label(ctx, `SORTIE ${state.course.sortie}/120 · STORM ${state.course.stormIndex + 1}/6 ${state.course.storm.name} · SKY ${state.course.skyIndex + 1}/5`,
    16 + 226 * u, 14 + 82 * u, 15 * u, "#8fe3ff");
  // LOAD bar: 6 cabin slots fill gold as souls come aboard (+70 kg each).
  label(ctx, `LOAD ${souls}/6 SOULS · +${loadKg} KG · STALL ${stallKt} KT`,
    16 + 226 * u, 14 + 110 * u, 19 * u, souls >= 5 ? "#ffcc80" : "#a7ffcb");
  for (let i = 0; i < 6; i++) {
    const sx = 16 + 226 * u + (i - 2.5) * 34 * u;
    ctx.fillStyle = i < souls ? "#ffc21f" : "rgba(255,255,255,0.16)";
    ctx.beginPath(); ctx.roundRect(sx - 13 * u, 14 + 118 * u, 26 * u, 13 * u, 4 * u); ctx.fill();
  }
  label(ctx, `OBJECTIVES ${state.objectives}/${state.objectiveTotal} · TIME ${Math.max(0, Math.ceil(state.timeLeft))}s`,
    W / 2, 104 * u, 16 * u, "#8fe3ff");

  // Score / combo, top-right.
  panel(ctx, W - 16 - 300 * u, 14, 300 * u, 92 * u);
  label(ctx, "SCORE", W - 16 - 218 * u, 14 + 30 * u, 17 * u, "#8fe3ff");
  bigNumber(ctx, state.score.toLocaleString("en-US"), W - 16 - 218 * u, 14 + 76 * u, 44 * u, "#ffffff");
  label(ctx, "COMBO", W - 16 - 62 * u, 14 + 30 * u, 17 * u, "#8fe3ff");
  bigNumber(ctx, "×" + state.combo, W - 16 - 62 * u, 14 + 76 * u, 44 * u,
    state.combo >= 4 ? "#ffd54f" : "#ffffff");

  // Left stack: AIRSPEED + throttle.
  const lx = 16, ly = H * 0.30;
  panel(ctx, lx, ly, 232 * u, 218 * u);
  label(ctx, "AIRSPEED", lx + 116 * u, ly + 36 * u, 21 * u, "#8fe3ff");
  bigNumber(ctx, pad(state.speed, 3), lx + 104 * u, ly + 108 * u, 76 * u,
    state.stalling ? "#ff5252" : "#ffffff");
  label(ctx, "kt", lx + 196 * u, ly + 108 * u, 26 * u, "#8fe3ff");
  label(ctx, state.stalling ? "⚠ STALL" : `STALL ${stallKt} KT · +${loadKg} KG`,
    lx + 116 * u, ly + 140 * u, 18 * u,
    state.stalling ? "#ff5252" : souls >= 5 ? "#ffcc80" : "#69f0ae");
  label(ctx, "THROTTLE", lx + 20 * u, ly + 172 * u, 16 * u, "#8fe3ff", "left");
  label(ctx, Math.round(state.throttle * 100) + "%", lx + 212 * u, ly + 172 * u, 17 * u, "#ffffff", "right");
  drawBar(ctx, lx + 20 * u, ly + 182 * u, 192 * u, 17 * u, state.throttle, "#ffb020", "#ffb020");

  // Right stack: ALTITUDE + vertical speed.
  const rx = W - 16 - 248 * u, ry = H * 0.30;
  panel(ctx, rx, ry, 248 * u, 218 * u);
  label(ctx, "ALTITUDE", rx + 124 * u, ry + 36 * u, 21 * u, "#8fe3ff");
  bigNumber(ctx, Math.round(state.alt).toLocaleString("en-US"), rx + 112 * u, ry + 108 * u, 62 * u, "#ffffff");
  label(ctx, "ft", rx + 216 * u, ry + 108 * u, 24 * u, "#8fe3ff");
  const vs = Math.round(state.vspeed / 10) * 10;
  label(ctx, (vs >= 0 ? "▲ +" : "▼ ") + vs + " ft/min", rx + 124 * u, ry + 142 * u, 20 * u,
    vs < -700 ? "#ff5252" : "#69f0ae");
  label(ctx, "HEADING", rx + 124 * u, ry + 176 * u, 16 * u, "#8fe3ff");
  bigNumber(ctx, pad(state.heading, 3) + "°", rx + 124 * u, ry + 210 * u, 34 * u, "#ffd54f");

  // Bottom-left: artificial horizon.
  const hr = 62 * u;
  panel(ctx, 16, H - 16 - (hr * 2 + 44 * u), hr * 2 + 36 * u, hr * 2 + 44 * u);
  drawHorizon(ctx, 16 + hr + 18 * u, H - 16 - hr - 30 * u, hr, state);
  label(ctx, "ATTITUDE", 16 + hr + 18 * u, H - 24 * u, 15 * u, "#8fe3ff");

  // Bottom-right: fuel + hull.
  const bw = 300 * u, bh = 132 * u, bx = W - 16 - bw, by = H - 16 - bh;
  panel(ctx, bx, by, bw, bh);
  label(ctx, "⛽ FUEL", bx + 22 * u, by + 36 * u, 20 * u, "#8fe3ff", "left");
  bigNumber(ctx, Math.round(state.fuel) + "%", bx + bw - 62 * u, by + 40 * u, 36 * u,
    state.fuel < 25 ? "#ff5252" : "#ffffff");
  drawBar(ctx, bx + 22 * u, by + 50 * u, bw - 44 * u, 17 * u, state.fuel / 100, "#69f0ae", "#ff5252");
  label(ctx, "✚ HULL", bx + 22 * u, by + 96 * u, 20 * u, "#8fe3ff", "left");
  bigNumber(ctx, Math.round(state.hull) + "%", bx + bw - 62 * u, by + 100 * u, 36 * u,
    state.hull < 35 ? "#ff5252" : "#ffffff");
  drawBar(ctx, bx + 22 * u, by + 110 * u, bw - 44 * u, 17 * u, state.hull / 100, "#4fc3f7", "#ff5252");

  // Centre-bottom: next-objective guidance + wind.
  if (state.nextLabel) {
    const gw = 430 * u;
    panel(ctx, W / 2 - gw / 2, H - 16 - 74 * u, gw, 74 * u);
    label(ctx, state.nextLabel, W / 2, H - 16 - 42 * u, 23 * u, "#ffd54f");
    label(ctx, state.nextHint, W / 2, H - 16 - 14 * u, 16.5 * u, "#dff4ff");
  }
  if (Math.abs(state.windNow) > 0.25) {
    label(ctx, (state.windNow > 0 ? "WIND →→ " : "←← WIND ") + Math.round(Math.abs(state.windNow) * 34) + " kt",
      W / 2, 134 * u, 22 * u, "#ffcc80");
  }
  // Transient centre message (RING +300, MEDKIT AWAY, ...).
  if (state.message && state.messageT > 0) {
    ctx.globalAlpha = clamp(state.messageT, 0, 1);
    // Shrink long hook messages ("SOUL ABOARD 6/6 · +420 KG · STALL 88 KT")
    // so they always fit between the side instrument stacks.
    const size = Math.min(52, 1180 / Math.max(12, state.message.length)) * u;
    bigNumber(ctx, state.message, W / 2, H * 0.30, size, state.messageColor || "#ffd54f");
    ctx.globalAlpha = 1;
  }
  if (state.stalling && state.phase === "fly") {
    if (Math.sin(state.t * 9) > -0.2) {
      bigNumber(ctx, "⚠ STALL — NOSE DOWN · POWER UP", W / 2, H * 0.205, 34 * u, "#ff5252");
    }
  }
  if (state.paused) {
    ctx.fillStyle = "rgba(2,12,22,0.55)"; ctx.fillRect(0, 0, W, H);
    bigNumber(ctx, "❚❚ PAUSED", W / 2, H * 0.44, 64 * u, "#ffffff");
    label(ctx, "P resume · M mute · R restart mission", W / 2, H * 0.44 + 52 * u, 24 * u, "#dff4ff");
  }
}

// Title / briefing / grade screens share one big readable card.
export function drawCard(ctx, W, H, lines) {
  ctx.fillStyle = "rgba(2,14,26,0.58)"; ctx.fillRect(0, 0, W, H);
  const u = clamp(W / 1280, 0.62, 1.25);
  const w = Math.min(880 * u, W - 40), h = lines.height * u;
  const x = W / 2 - w / 2, y = H / 2 - h / 2;
  ctx.fillStyle = "rgba(5,28,46,0.92)";
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 22); ctx.fill();
  ctx.strokeStyle = "#ffc21f"; ctx.lineWidth = 3.5; ctx.stroke();
  let cy = y + 64 * u;
  for (const line of lines.items) {
    if (line.big) bigNumber(ctx, line.text, W / 2, cy + 16 * u, (line.size || 58) * u, line.color || "#ffffff");
    else label(ctx, line.text, W / 2, cy, (line.size || 24) * u, line.color || "#dff4ff");
    cy += (line.gap || 44) * u;
  }
}
