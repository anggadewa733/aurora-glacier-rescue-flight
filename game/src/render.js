// AURORA RESCUE renderer: a chase view over a glacier fjord, drawn with
// plain canvas shapes. Big readable aircraft, huge gold rings, lit pads
// and runway approach lights — every mechanic legible at thumbnail size.
// The 5 aurora skies re-colour the ribbons; the cabin windows fill gold
// soul by soul and the airframe rides lower as the +70 kg souls pile up.

function lerp(a, b, t) { return a + (b - a) * t; }
function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }

// Deterministic starfield / sparkle positions from an index, no assets.
function hash(i) { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }

export function project(state, W, H, obj) {
  const dz = obj.z - state.z;
  const k = 640 / Math.max(dz, 24);
  const horizon = H * 0.415 - state.pitch * H * 0.05;
  return {
    dz, k,
    x: W / 2 + (obj.x - state.x) * W * 0.30 * k - state.roll * W * 0.02,
    y: horizon + (state.alt - obj.alt) * 0.52 * k,
    horizon,
  };
}

function drawSky(ctx, W, H, state) {
  const m = state.course.mission;
  const horizon = H * 0.415 - state.pitch * H * 0.05;
  const grad = ctx.createLinearGradient(0, 0, 0, horizon * 1.25);
  grad.addColorStop(0, m.sky[0]); grad.addColorStop(0.62, m.sky[1]); grad.addColorStop(1, m.sky[2]);
  ctx.fillStyle = grad; ctx.fillRect(0, 0, W, horizon + 2);
  // Stars (brighter at night, faint at dawn).
  const starAlpha = (state.mission === 3 ? 0.95 : state.mission === 2 ? 0.25 : 0.55)
    * (state.course.sky ? state.course.sky.stars : 1);
  ctx.fillStyle = `rgba(255,255,255,${starAlpha})`;
  for (let i = 0; i < 150; i++) {
    const sx = hash(i) * W, sy = hash(i + 500) * horizon * 0.92;
    const r = hash(i + 900) * 1.7 + 0.4;
    ctx.globalAlpha = starAlpha * (0.35 + hash(i + 40) * 0.65);
    ctx.fillRect(sx, sy, r, r);
  }
  ctx.globalAlpha = 1;
  // Moon with a soft halo.
  const mx = W * 0.82, my = H * 0.13;
  const halo = ctx.createRadialGradient(mx, my, 4, mx, my, 90);
  halo.addColorStop(0, "rgba(240,248,255,0.55)"); halo.addColorStop(1, "rgba(240,248,255,0)");
  ctx.fillStyle = halo; ctx.beginPath(); ctx.arc(mx, my, 90, 0, 7); ctx.fill();
  ctx.fillStyle = "#f2f7fc"; ctx.beginPath(); ctx.arc(mx, my, 26, 0, 7); ctx.fill();
  ctx.fillStyle = "rgba(180,200,220,0.5)";
  ctx.beginPath(); ctx.arc(mx - 8, my - 5, 6, 0, 7); ctx.arc(mx + 9, my + 8, 4, 0, 7); ctx.fill();
  drawAurora(ctx, W, H, state);
  if (state.mission === 2) drawStormClouds(ctx, W, H, state);
  return horizon;
}

// Three translucent aurora ribbons waving over the fjord.
function drawAurora(ctx, W, H, state) {
  const t = state.t * 0.35;
  const cols = state.course.sky ? state.course.sky.aurora
    : ["rgba(64,255,170,0.30)", "rgba(64,220,255,0.20)", "rgba(190,110,255,0.16)"];
  const bands = [
    { y: 0.10, amp: 34, col: cols[0], w: 74 },
    { y: 0.17, amp: 46, col: cols[1], w: 96 },
    { y: 0.06, amp: 26, col: cols[2], w: 54 },
  ];
  for (const b of bands) {
    ctx.beginPath();
    for (let x = 0; x <= W; x += 24) {
      const y = H * b.y + Math.sin(x * 0.004 + t + b.y * 20) * b.amp
        + Math.sin(x * 0.011 - t * 1.6) * b.amp * 0.35;
      if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    for (let x = W; x >= 0; x -= 24) {
      const y = H * b.y + b.w + Math.sin(x * 0.004 + t + b.y * 20) * b.amp;
      ctx.lineTo(x, y);
    }
    ctx.closePath(); ctx.fillStyle = b.col; ctx.fill();
  }
  // Vertical aurora rays.
  ctx.strokeStyle = "rgba(120,255,200,0.10)"; ctx.lineWidth = 7;
  for (let i = 0; i < 26; i++) {
    const x = (i / 26) * W + Math.sin(t + i) * 14;
    ctx.beginPath(); ctx.moveTo(x, H * 0.05 + hash(i) * 40);
    ctx.lineTo(x + 18, H * 0.30); ctx.stroke();
  }
}

function drawStormClouds(ctx, W, H, state) {
  ctx.fillStyle = "rgba(28,36,52,0.75)";
  for (let i = 0; i < 9; i++) {
    const cx = ((hash(i + 77) * 1.3 + state.t * 0.008) % 1.3) * W - W * 0.15;
    const cy = H * (0.04 + hash(i + 78) * 0.13);
    const r = 70 + hash(i + 79) * 110;
    ctx.beginPath();
    ctx.ellipse(cx, cy, r * 1.7, r * 0.42, 0, 0, 7);
    ctx.ellipse(cx + r * 0.6, cy + 12, r * 1.2, r * 0.36, 0, 0, 7);
    ctx.fill();
  }
}

// Layered mountain silhouettes either side of the fjord, snow-capped.
function drawMountains(ctx, W, H, horizon, state) {
  const m = state.course.mission;
  const shift = -state.x * W * 0.03 - (state.heading - 90) * 1.2;
  for (let layer = 0; layer < 3; layer++) {
    const base = horizon + layer * H * 0.018;
    const peakH = H * (0.30 - layer * 0.07);
    ctx.fillStyle = layer === 2 ? m.rock : layer === 1 ? shade(m.rock, 18) : shade(m.rock, 38);
    ctx.beginPath(); ctx.moveTo(-40, base + 4);
    const n = 11;
    for (let i = 0; i <= n; i++) {
      const x = (i / n) * (W + 80) - 40 + shift * (0.4 + layer * 0.35);
      const edge = Math.abs(i / n - 0.5) * 2; // taller at the edges: a fjord V
      const hgt = peakH * (0.25 + edge * edge * 0.95) * (0.65 + hash(i * 3 + layer * 31) * 0.55);
      ctx.lineTo(x, base - hgt);
      ctx.lineTo(x + W / n / 2, base - hgt * 0.42);
    }
    ctx.lineTo(W + 40, base + 4); ctx.closePath(); ctx.fill();
    // Snow caps on the nearest layer.
    if (layer === 2) {
      ctx.fillStyle = m.snow;
      for (let i = 0; i <= n; i++) {
        const x = (i / n) * (W + 80) - 40 + shift * 1.1;
        const edge = Math.abs(i / n - 0.5) * 2;
        const hgt = peakH * (0.25 + edge * edge * 0.95) * (0.65 + hash(i * 3 + 62) * 0.55);
        if (hgt < H * 0.10) continue;
        ctx.beginPath();
        ctx.moveTo(x - 26, base - hgt + 30); ctx.lineTo(x, base - hgt);
        ctx.lineTo(x + 26, base - hgt + 30); ctx.lineTo(x + 8, base - hgt + 20);
        ctx.lineTo(x - 6, base - hgt + 34); ctx.closePath(); ctx.fill();
      }
    }
  }
}

function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  const r = clamp((n >> 16) + amt, 0, 255), g = clamp(((n >> 8) & 255) + amt, 0, 255), b = clamp((n & 255) + amt, 0, 255);
  return `rgb(${r},${g},${b})`;
}

// The ground: fjord water down the middle, glacier ice either side,
// scrolling transverse bands + crevasse cracks so speed reads clearly.
function drawGround(ctx, W, H, horizon, state) {
  const m = state.course.mission;
  ctx.fillStyle = m.ice; ctx.fillRect(0, horizon, W, H - horizon);
  const cx = W / 2 - state.x * W * 0.10;
  // Fjord water trapezoid.
  const water = ctx.createLinearGradient(0, horizon, 0, H);
  water.addColorStop(0, shade(m.water, 26)); water.addColorStop(1, m.water);
  ctx.fillStyle = water;
  ctx.beginPath();
  ctx.moveTo(cx - W * 0.055, horizon); ctx.lineTo(cx + W * 0.055, horizon);
  ctx.lineTo(cx + W * 0.36, H); ctx.lineTo(cx - W * 0.36, H);
  ctx.closePath(); ctx.fill();
  // Aurora reflection shimmering on the water.
  ctx.strokeStyle = "rgba(90,255,190,0.28)"; ctx.lineWidth = 3;
  for (let i = 0; i < 14; i++) {
    const p = (hash(i + 300) + state.t * 0.03) % 1;
    const y = horizon + (H - horizon) * p * p;
    const wdt = W * (0.02 + p * 0.20) * (0.4 + hash(i + 301));
    const x = cx + (hash(i + 302) - 0.5) * W * 0.3 * p;
    ctx.beginPath(); ctx.moveTo(x - wdt / 2, y); ctx.lineTo(x + wdt / 2, y); ctx.stroke();
  }
  // Scrolling ground bands (the speed cue).
  const spacing = 220;
  const offset = state.z % spacing;
  for (let i = 0; i < 16; i++) {
    const dz = i * spacing - offset + 60;
    if (dz < 40) continue;
    const k = 640 / dz;
    const y = horizon + state.alt * 0.52 * k * 0.62 + H * 0.02 * k;
    if (y > H + 30) continue;
    ctx.strokeStyle = i % 2 ? "rgba(70,130,170,0.20)" : "rgba(255,255,255,0.28)";
    ctx.lineWidth = clamp(2.4 * k, 1, 7);
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
  }
  // Crevasse cracks in the ice, mission 2 especially.
  ctx.strokeStyle = state.mission === 1 ? "rgba(20,90,150,0.65)" : "rgba(90,150,190,0.4)";
  for (let i = 0; i < 22; i++) {
    const p = ((hash(i + 700) + state.z * 0.00006) % 1);
    const y = horizon + (H - horizon) * p * p * 1.05;
    const side = i % 2 ? 1 : -1;
    const x = cx + side * W * (0.16 + hash(i + 701) * 0.34) * (0.3 + p);
    ctx.lineWidth = 1 + p * 4;
    ctx.beginPath(); ctx.moveTo(x, y);
    ctx.lineTo(x + side * 60 * p, y + 16 * p);
    ctx.lineTo(x + side * 30 * p, y + 34 * p); ctx.stroke();
  }
  // Ice floes on the water.
  ctx.fillStyle = "rgba(240,250,255,0.85)";
  for (let i = 0; i < 16; i++) {
    const p = (hash(i + 800) + state.z * 0.00005) % 1;
    const y = horizon + (H - horizon) * p * p;
    const x = cx + (hash(i + 801) - 0.5) * W * 0.55 * p;
    const s = 4 + p * 46;
    ctx.beginPath(); ctx.ellipse(x, y, s, s * 0.28, 0, 0, 7); ctx.fill();
  }
  // Storm-seed fog: WHITEOUT sorties bury the horizon, CALM DAWN clears it.
  ctx.globalAlpha = clamp(state.course.fogMul || 1, 0.4, 1.9);
  ctx.fillStyle = m.fog; ctx.fillRect(0, horizon - 6, W, H * 0.10);
  ctx.globalAlpha = 1;
}

// --- course objects -------------------------------------------------------

function drawRing(ctx, p, state, obj) {
  const r = clamp(165 * p.k, 6, 430);
  const pulse = 1 + Math.sin(state.t * 5) * 0.03;
  ctx.save(); ctx.translate(p.x, p.y);
  ctx.strokeStyle = "rgba(255,190,40,0.35)"; ctx.lineWidth = r * 0.22;
  ctx.beginPath(); ctx.arc(0, 0, r * pulse, 0, 7); ctx.stroke();
  ctx.strokeStyle = obj.done ? "#57e389" : "#ffc21f"; ctx.lineWidth = Math.max(3, r * 0.10);
  ctx.beginPath(); ctx.arc(0, 0, r * pulse, 0, 7); ctx.stroke();
  ctx.strokeStyle = "#fff3c4"; ctx.lineWidth = Math.max(1.5, r * 0.035);
  ctx.beginPath(); ctx.arc(0, 0, r * pulse, 0, 7); ctx.stroke();
  // Chevrons pointing through the ring.
  ctx.fillStyle = "#ffc21f";
  const s = r * 0.16;
  for (const a of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
    ctx.save(); ctx.rotate(a); ctx.translate(0, -r * pulse);
    ctx.beginPath(); ctx.moveTo(-s, -s * 0.4); ctx.lineTo(0, s * 0.7); ctx.lineTo(s, -s * 0.4);
    ctx.closePath(); ctx.fill(); ctx.restore();
  }
  ctx.restore();
}

function drawGate(ctx, p, state, obj) {
  const wHalf = clamp(150 * p.k, 8, 380);
  const top = p.y - clamp(190 * p.k, 10, 470);
  const bot = p.y + clamp(120 * p.k, 6, 300);
  ctx.strokeStyle = obj.done ? "#57e389" : "#22d3ee";
  ctx.lineWidth = clamp(14 * p.k, 3, 34);
  ctx.beginPath();
  ctx.moveTo(p.x - wHalf, bot); ctx.lineTo(p.x - wHalf, top);
  ctx.lineTo(p.x + wHalf, top); ctx.lineTo(p.x + wHalf, bot);
  ctx.stroke();
  ctx.fillStyle = "#e0fbff";
  for (const gx of [p.x - wHalf, p.x + wHalf]) {
    ctx.beginPath(); ctx.arc(gx, top, clamp(16 * p.k, 3, 36), 0, 7); ctx.fill();
  }
  if (p.k > 0.35) {
    ctx.fillStyle = "#062a3a"; ctx.font = `900 ${clamp(44 * p.k, 12, 64)}px system-ui, sans-serif`;
    ctx.textAlign = "center";
    ctx.fillText("GATE", p.x, top - clamp(26 * p.k, 8, 40));
  }
}

function drawTower(ctx, p, state) {
  const h = clamp(560 * p.k, 14, 900);
  const wHalf = clamp(74 * p.k, 4, 190);
  const base = p.y + clamp(60 * p.k, 4, 160);
  const grad = ctx.createLinearGradient(p.x - wHalf, 0, p.x + wHalf, 0);
  grad.addColorStop(0, "#7fb8d8"); grad.addColorStop(0.5, "#e8f7ff"); grad.addColorStop(1, "#5d97bd");
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(p.x - wHalf, base); ctx.lineTo(p.x - wHalf * 0.35, base - h * 0.72);
  ctx.lineTo(p.x, base - h); ctx.lineTo(p.x + wHalf * 0.45, base - h * 0.6);
  ctx.lineTo(p.x + wHalf, base); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = "rgba(40,100,150,0.5)"; ctx.lineWidth = Math.max(1, 3 * p.k);
  ctx.beginPath(); ctx.moveTo(p.x, base - h); ctx.lineTo(p.x - wHalf * 0.2, base); ctx.stroke();
  // Red warning beacon on top.
  if (Math.sin(state.t * 4 + p.x) > 0) {
    ctx.fillStyle = "#ff3b30";
    ctx.beginPath(); ctx.arc(p.x, base - h, clamp(11 * p.k, 2.5, 22), 0, 7); ctx.fill();
  }
}

function drawPad(ctx, p, state, obj) {
  const rx = clamp(190 * p.k, 8, 460), ry = rx * 0.34;
  const blink = 0.65 + Math.sin(state.t * 6) * 0.35;
  ctx.save(); ctx.translate(p.x, p.y);
  ctx.fillStyle = obj.done ? "rgba(60,220,130,0.5)" : `rgba(255,140,30,${0.45 * blink + 0.2})`;
  ctx.beginPath(); ctx.ellipse(0, 0, rx, ry, 0, 0, 7); ctx.fill();
  ctx.strokeStyle = obj.done ? "#57e389" : "#ffb020"; ctx.lineWidth = clamp(10 * p.k, 2, 22);
  ctx.beginPath(); ctx.ellipse(0, 0, rx, ry, 0, 0, 7); ctx.stroke();
  // White medkit cross in the middle of the pad.
  ctx.fillStyle = "#ffffff";
  const cw = rx * 0.16, ch = ry * 0.62;
  ctx.fillRect(-cw / 2, -ch, cw, ch * 2);
  ctx.fillRect(-rx * 0.34, -ch * 0.34, rx * 0.68, ch * 0.68);
  // Corner strobes.
  ctx.fillStyle = "#fff7d6";
  for (const a of [0.4, 2.2, 3.6, 5.4]) {
    ctx.beginPath();
    ctx.arc(Math.cos(a) * rx, Math.sin(a) * ry, clamp(12 * p.k, 2, 24), 0, 7); ctx.fill();
  }
  if (p.k > 0.3) {
    ctx.font = `900 ${clamp(52 * p.k, 13, 72)}px system-ui, sans-serif`;
    ctx.textAlign = "center"; ctx.fillStyle = "#fff";
    ctx.strokeStyle = "rgba(0,0,0,0.55)"; ctx.lineWidth = 5;
    const label = obj.done ? "DELIVERED ✓" : obj.label + " · DROP [SPACE]";
    ctx.strokeText(label, 0, -ry - clamp(30 * p.k, 10, 46));
    ctx.fillText(label, 0, -ry - clamp(30 * p.k, 10, 46));
  }
  ctx.restore();
}

function drawSurvivor(ctx, p, state, obj) {
  const s = clamp(p.k, 0.08, 2.6);
  ctx.save(); ctx.translate(p.x, p.y);
  // Orange flare smoke column — visible from far away.
  for (let i = 0; i < 6; i++) {
    const yy = -i * 34 * s - (state.t * 40 + i * 23) % 30 * s;
    ctx.fillStyle = `rgba(255,120,40,${0.5 - i * 0.07})`;
    ctx.beginPath(); ctx.arc(Math.sin(state.t * 2 + i) * 8 * s, yy, (13 + i * 5) * s, 0, 7); ctx.fill();
  }
  ctx.fillStyle = "#ff5722";
  ctx.beginPath(); ctx.ellipse(0, 0, 52 * s, 15 * s, 0, 0, 7); ctx.fill();
  // Little waving figure in a red parka.
  ctx.strokeStyle = "#c62828"; ctx.lineWidth = 7 * s; ctx.lineCap = "round";
  const wave = Math.sin(state.t * 7) * 0.7;
  ctx.beginPath();
  ctx.moveTo(0, -6 * s); ctx.lineTo(0, -38 * s);
  ctx.moveTo(0, -32 * s); ctx.lineTo(-20 * s, -44 * s + wave * 8 * s);
  ctx.moveTo(0, -32 * s); ctx.lineTo(20 * s, -48 * s - wave * 8 * s);
  ctx.moveTo(0, -6 * s); ctx.lineTo(-13 * s, 8 * s);
  ctx.moveTo(0, -6 * s); ctx.lineTo(13 * s, 8 * s);
  ctx.stroke();
  ctx.fillStyle = "#ffcc99"; ctx.beginPath(); ctx.arc(0, -46 * s, 9 * s, 0, 7); ctx.fill();
  if (p.k > 0.3) {
    ctx.font = `900 ${clamp(46 * p.k, 12, 62)}px system-ui, sans-serif`;
    ctx.textAlign = "center"; ctx.fillStyle = "#ffe0b2";
    ctx.strokeStyle = "rgba(0,0,0,0.6)"; ctx.lineWidth = 5;
    const label = obj.done ? "WINCHED ✓ +70 KG" : "SURVIVOR +70 KG";
    ctx.strokeText(label, 0, -150 * s); ctx.fillText(label, 0, -150 * s);
  }
  ctx.restore();
}

function drawBirds(ctx, p, state) {
  const s = clamp(p.k, 0.1, 2.2);
  ctx.strokeStyle = "#10222e"; ctx.lineWidth = Math.max(2, 4.5 * s); ctx.lineCap = "round";
  for (let i = 0; i < 7; i++) {
    const bx = p.x + (i - 3) * 44 * s + Math.sin(state.t * 3 + i) * 6 * s;
    const by = p.y + Math.abs(i - 3) * 17 * s + Math.cos(state.t * 4 + i * 1.7) * 7 * s;
    const flap = Math.sin(state.t * 11 + i * 1.3) * 13 * s;
    ctx.beginPath();
    ctx.moveTo(bx - 19 * s, by - flap); ctx.quadraticCurveTo(bx, by + 5 * s, bx + 19 * s, by - flap);
    ctx.stroke();
  }
}

function drawFuel(ctx, p, state) {
  const s = clamp(p.k, 0.1, 2.4);
  const bob = Math.sin(state.t * 3.2 + p.x * 0.01) * 10 * s;
  ctx.save(); ctx.translate(p.x, p.y + bob);
  ctx.fillStyle = "rgba(255,210,60,0.30)";
  ctx.beginPath(); ctx.arc(0, 0, 58 * s, 0, 7); ctx.fill();
  ctx.fillStyle = "#e53935";
  ctx.beginPath(); ctx.roundRect(-26 * s, -34 * s, 52 * s, 68 * s, 8 * s); ctx.fill();
  ctx.fillStyle = "#b71c1c"; ctx.fillRect(-26 * s, -34 * s, 52 * s, 12 * s);
  ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 5 * s;
  ctx.beginPath();
  ctx.moveTo(-15 * s, -14 * s); ctx.lineTo(15 * s, 20 * s);
  ctx.moveTo(15 * s, -14 * s); ctx.lineTo(-15 * s, 20 * s); ctx.stroke();
  ctx.font = `900 ${30 * s}px system-ui, sans-serif`; ctx.textAlign = "center";
  ctx.fillStyle = "#fff"; ctx.strokeStyle = "rgba(0,0,0,0.6)"; ctx.lineWidth = 4;
  ctx.strokeText("FUEL", 0, -52 * s); ctx.fillText("FUEL", 0, -52 * s);
  ctx.restore();
}

// The ice runway: threshold, centreline, edge lights, approach light
// sequencer and the big 09 numerals — the landing reads at a glance.
function drawRunway(ctx, W, H, state, obj) {
  const near = project(state, W, H, { ...obj, z: obj.z + 420 });
  const far = project(state, W, H, { ...obj, z: obj.z + 1500 });
  const halfNear = clamp(240 * near.k, 20, 560);
  const halfFar = clamp(240 * far.k, 8, 220);
  ctx.fillStyle = "#16283a";
  ctx.beginPath();
  ctx.moveTo(near.x - halfNear, near.y); ctx.lineTo(near.x + halfNear, near.y);
  ctx.lineTo(far.x + halfFar, far.y); ctx.lineTo(far.x - halfFar, far.y);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,0.85)"; ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(near.x - halfNear, near.y); ctx.lineTo(far.x - halfFar, far.y);
  ctx.moveTo(near.x + halfNear, near.y); ctx.lineTo(far.x + halfFar, far.y);
  ctx.stroke();
  // Centreline dashes.
  ctx.fillStyle = "#ffffff";
  for (let i = 0; i < 9; i++) {
    const t0 = i / 9, t1 = t0 + 0.045;
    const x0 = lerp(near.x, far.x, t0), y0 = lerp(near.y, far.y, t0);
    const x1 = lerp(near.x, far.x, t1), y1 = lerp(near.y, far.y, t1);
    const w0 = lerp(halfNear, halfFar, t0) * 0.045;
    ctx.beginPath();
    ctx.moveTo(x0 - w0, y0); ctx.lineTo(x0 + w0, y0);
    ctx.lineTo(x1 + w0 * 0.6, y1); ctx.lineTo(x1 - w0 * 0.6, y1);
    ctx.closePath(); ctx.fill();
  }
  // Threshold piano keys + 09 numerals.
  ctx.fillStyle = "#ffffff";
  for (let i = -3; i <= 3; i++) {
    if (i === 0) continue;
    const x = near.x + i * halfNear * 0.24;
    ctx.fillRect(x - halfNear * 0.055, near.y - clamp(46 * near.k, 6, 90), halfNear * 0.11, clamp(46 * near.k, 6, 90));
  }
  ctx.font = `900 ${clamp(150 * near.k, 22, 190)}px system-ui, sans-serif`;
  ctx.textAlign = "center"; ctx.fillStyle = "#ffffff";
  ctx.fillText("09", near.x, near.y - clamp(120 * near.k, 18, 160));
  // Edge lights + green threshold bar.
  for (let i = 0; i <= 10; i++) {
    const t = i / 10;
    const x = lerp(near.x, far.x, t), y = lerp(near.y, far.y, t);
    const half = lerp(halfNear, halfFar, t);
    ctx.fillStyle = "#ffd54f";
    for (const side of [-1, 1]) {
      ctx.beginPath(); ctx.arc(x + side * half, y, clamp(7 * near.k * (1 - t * 0.6), 2, 11), 0, 7); ctx.fill();
    }
  }
  ctx.fillStyle = "#69f0ae";
  for (let i = -4; i <= 4; i++) {
    ctx.beginPath();
    ctx.arc(near.x + i * halfNear * 0.22, near.y + 4, clamp(8 * near.k, 2.5, 13), 0, 7); ctx.fill();
  }
  // Approach light sequencer leading into the threshold.
  for (let i = 1; i <= 7; i++) {
    const ap = project(state, W, H, { ...obj, z: obj.z + 420 - i * 150 });
    if (ap.dz < 30) continue;
    const flash = ((state.t * 2.2 - i * 0.35) % 1 + 1) % 1 < 0.45;
    ctx.fillStyle = flash ? "#ffffff" : "#90caf9";
    ctx.beginPath(); ctx.arc(ap.x, ap.y, clamp(10 * ap.k, 2.5, 17), 0, 7); ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.7)"; ctx.lineWidth = 2;
    const bar = clamp(64 * ap.k, 8, 110);
    ctx.beginPath(); ctx.moveTo(ap.x - bar, ap.y); ctx.lineTo(ap.x + bar, ap.y); ctx.stroke();
  }
  // PAPI lights beside the threshold: two white, two red = on glidepath.
  for (let i = 0; i < 4; i++) {
    ctx.fillStyle = i < 2 ? "#ffffff" : "#ff1744";
    ctx.beginPath();
    ctx.arc(near.x - halfNear * 1.18, near.y - i * clamp(17 * near.k, 4, 26),
      clamp(8 * near.k, 2.5, 13), 0, 7);
    ctx.fill();
  }
}

function drawObject(ctx, W, H, state, obj) {
  const p = project(state, W, H, obj);
  if (p.dz < 18 || p.dz > 3000) return;
  if (obj.kind === "ring") drawRing(ctx, p, state, obj);
  else if (obj.kind === "gate") drawGate(ctx, p, state, obj);
  else if (obj.kind === "tower") drawTower(ctx, p, state);
  else if (obj.kind === "pad") drawPad(ctx, p, state, obj);
  else if (obj.kind === "survivor") drawSurvivor(ctx, p, state, obj);
  else if (obj.kind === "birds") drawBirds(ctx, p, state);
  else if (obj.kind === "fuel") drawFuel(ctx, p, state);
  else if (obj.kind === "runway") drawRunway(ctx, W, H, state, obj);
}

// Snow / rain streaks rushing past the camera in the storm mission.
function drawWeather(ctx, W, H, state) {
  if (state.mission !== 2) {
    // Gentle drifting snow sparkle everywhere else.
    ctx.fillStyle = "rgba(255,255,255,0.55)";
    for (let i = 0; i < 46; i++) {
      const x = (hash(i + 1200) * W + state.t * 22 * (0.4 + hash(i))) % W;
      const y = (hash(i + 1300) * H + state.t * 46) % H;
      ctx.fillRect(x, y, 2.4, 2.4);
    }
    return;
  }
  ctx.strokeStyle = "rgba(220,235,250,0.5)"; ctx.lineWidth = 2;
  ctx.beginPath();
  for (let i = 0; i < 130; i++) {
    const x = (hash(i + 1400) * (W + 200) + state.t * 520) % (W + 200) - 100;
    const y = (hash(i + 1500) * H + state.t * 760) % H;
    ctx.moveTo(x, y); ctx.lineTo(x - 15 - state.windNow * 22, y + 30);
  }
  ctx.stroke();
}

// --- the aircraft ----------------------------------------------------------
// A big twin-prop medevac plane seen from behind-above: white fuselage,
// red cheatline + cross, lit cabin windows, spinning prop discs, skis.
export function drawPlane(ctx, W, H, state) {
  const s = Math.min(W, H * 1.35) / 1150;
  const cx = W / 2 + state.roll * W * 0.035;
  // She rides visibly lower as souls (+70 kg each) fill the cabin.
  const cy = H * 0.70 - state.pitch * H * 0.045 + Math.sin(state.t * 2.1) * 3
    + (state.souls || 0) * 5;
  ctx.save(); ctx.translate(cx, cy); ctx.rotate(state.roll * 0.42); ctx.scale(s, s);
  // Shadow of the airframe glow / landing light cone at night.
  if (state.mission === 3 || state.mission === 2) {
    const cone = ctx.createRadialGradient(0, -40, 10, 0, -330, 380);
    cone.addColorStop(0, "rgba(255,244,190,0.30)"); cone.addColorStop(1, "rgba(255,244,190,0)");
    ctx.fillStyle = cone;
    ctx.beginPath(); ctx.moveTo(-38, -30); ctx.lineTo(38, -30);
    ctx.lineTo(210, -430); ctx.lineTo(-210, -430); ctx.closePath(); ctx.fill();
  }
  // Main wing.
  const wingGrad = ctx.createLinearGradient(-330, 0, 330, 0);
  wingGrad.addColorStop(0, "#cfdde8"); wingGrad.addColorStop(0.5, "#ffffff"); wingGrad.addColorStop(1, "#cfdde8");
  ctx.fillStyle = wingGrad;
  ctx.beginPath();
  ctx.moveTo(-340, 78); ctx.quadraticCurveTo(-210, 6, -52, -34);
  ctx.lineTo(52, -34); ctx.quadraticCurveTo(210, 6, 340, 78);
  ctx.quadraticCurveTo(210, 66, 52, 34); ctx.lineTo(-52, 34);
  ctx.quadraticCurveTo(-210, 66, -340, 78); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = "rgba(90,120,145,0.55)"; ctx.lineWidth = 2.5; ctx.stroke();
  // Red wingtips.
  ctx.fillStyle = "#d32f2f";
  ctx.beginPath(); ctx.moveTo(-340, 78); ctx.quadraticCurveTo(-308, 42, -268, 24);
  ctx.lineTo(-268, 58); ctx.quadraticCurveTo(-306, 72, -340, 78); ctx.fill();
  ctx.beginPath(); ctx.moveTo(340, 78); ctx.quadraticCurveTo(308, 42, 268, 24);
  ctx.lineTo(268, 58); ctx.quadraticCurveTo(306, 72, 340, 78); ctx.fill();
  // Nav lights: red left, green right, white tail strobe.
  const strobe = (state.t * 1.4) % 1 < 0.08;
  ctx.fillStyle = "#ff1744"; ctx.beginPath(); ctx.arc(-337, 74, 8, 0, 7); ctx.fill();
  ctx.fillStyle = "#00e676"; ctx.beginPath(); ctx.arc(337, 74, 8, 0, 7); ctx.fill();
  if (strobe) { ctx.fillStyle = "#ffffff"; ctx.beginPath(); ctx.arc(0, 128, 9, 0, 7); ctx.fill(); }
  // Engine nacelles + prop discs.
  for (const side of [-1, 1]) {
    const ex = side * 152;
    ctx.fillStyle = "#e8f1f7";
    ctx.beginPath(); ctx.ellipse(ex, 16, 23, 52, side * 0.10, 0, 7); ctx.fill();
    ctx.strokeStyle = "rgba(90,120,145,0.5)"; ctx.stroke();
    ctx.fillStyle = "#d32f2f";
    ctx.beginPath(); ctx.ellipse(ex, 52, 20, 13, side * 0.10, 0, 7); ctx.fill();
    ctx.fillStyle = "rgba(30,45,60,0.30)";
    ctx.beginPath(); ctx.ellipse(ex, -34, 56, 14, 0, 0, 7); ctx.fill();
    ctx.strokeStyle = "rgba(240,248,255,0.55)"; ctx.lineWidth = 3;
    const a = state.t * 34 * (0.4 + state.throttle);
    ctx.beginPath();
    ctx.moveTo(ex + Math.cos(a) * 54, -34 + Math.sin(a) * 12);
    ctx.lineTo(ex - Math.cos(a) * 54, -34 - Math.sin(a) * 12);
    ctx.stroke();
    ctx.fillStyle = "#263238"; ctx.beginPath(); ctx.arc(ex, -34, 9, 0, 7); ctx.fill();
  }
  // Fuselage.
  const fus = ctx.createLinearGradient(-58, 0, 58, 0);
  fus.addColorStop(0, "#b9cdd9"); fus.addColorStop(0.5, "#ffffff"); fus.addColorStop(1, "#b9cdd9");
  ctx.fillStyle = fus;
  ctx.beginPath();
  ctx.moveTo(0, -132);
  ctx.quadraticCurveTo(40, -112, 45, -34);
  ctx.quadraticCurveTo(47, 52, 25, 106);
  ctx.quadraticCurveTo(10, 128, 0, 130);
  ctx.quadraticCurveTo(-10, 128, -25, 106);
  ctx.quadraticCurveTo(-47, 52, -45, -34);
  ctx.quadraticCurveTo(-40, -112, 0, -132);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = "rgba(90,120,145,0.6)"; ctx.lineWidth = 2.5; ctx.stroke();
  // Cockpit glass.
  ctx.fillStyle = "#0d2f45";
  ctx.beginPath(); ctx.ellipse(0, -88, 34, 24, 0, 0, 7); ctx.fill();
  ctx.fillStyle = "rgba(140,220,255,0.75)";
  ctx.beginPath(); ctx.ellipse(-11, -96, 15, 8, -0.5, 0, 7); ctx.fill();
  // Cabin windows down both sides: one pair lights gold per soul aboard,
  // so a full cabin (6 souls, +420 kg) glows nose to tail.
  for (let i = 0; i < 6; i++) {
    const y = -48 + i * 24;
    ctx.fillStyle = i < (state.souls || 0) ? "#ffd54f" : "rgba(120,150,170,0.55)";
    ctx.beginPath(); ctx.ellipse(-31, y, 6.5, 9, 0, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.ellipse(31, y, 6.5, 9, 0, 0, 7); ctx.fill();
  }
  // Red cheatline + big medevac cross on the spine.
  ctx.fillStyle = "#d32f2f";
  ctx.fillRect(-46, 18, 92, 13);
  ctx.beginPath(); ctx.arc(0, 66, 27, 0, 7); ctx.fillStyle = "#ffffff"; ctx.fill();
  ctx.strokeStyle = "#d32f2f"; ctx.lineWidth = 3; ctx.stroke();
  ctx.fillStyle = "#d32f2f";
  ctx.fillRect(-6, 47, 12, 38); ctx.fillRect(-19, 60, 38, 12);
  // Tailplane + fin with cross.
  ctx.fillStyle = "#e8f1f7";
  ctx.beginPath();
  ctx.moveTo(-128, 112); ctx.quadraticCurveTo(0, 88, 128, 112);
  ctx.quadraticCurveTo(0, 126, -128, 112); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = "rgba(90,120,145,0.5)"; ctx.stroke();
  ctx.fillStyle = "#d32f2f";
  ctx.beginPath();
  ctx.moveTo(-7, 118); ctx.lineTo(-7, 52); ctx.quadraticCurveTo(0, 40, 9, 52);
  ctx.lineTo(9, 118); ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(-2.5, 66, 6, 24); ctx.fillRect(-9, 74, 19, 7);
  // Skis under the fuselage.
  ctx.strokeStyle = "#37474f"; ctx.lineWidth = 6; ctx.lineCap = "round";
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(side * 34, 66); ctx.lineTo(side * 44, 118);
    ctx.moveTo(side * 20, 126); ctx.lineTo(side * 72, 126);
    ctx.quadraticCurveTo(side * 86, 126, side * 84, 112);
    ctx.stroke();
  }
  // Winch cable with the next +70 kg soul hanging on it while rescuing.
  if (state.winching) {
    ctx.strokeStyle = "rgba(255,255,255,0.85)"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(46, 30); ctx.lineTo(118, 86); ctx.stroke();
    ctx.strokeStyle = "#c62828"; ctx.lineWidth = 8; ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(118, 96); ctx.lineTo(118, 124);
    ctx.moveTo(118, 104); ctx.lineTo(102, 88);
    ctx.moveTo(118, 104); ctx.lineTo(134, 88);
    ctx.moveTo(118, 124); ctx.lineTo(106, 148);
    ctx.moveTo(118, 124); ctx.lineTo(130, 148);
    ctx.stroke();
    ctx.fillStyle = "#ffcc99"; ctx.beginPath(); ctx.arc(118, 86, 10, 0, 7); ctx.fill();
    ctx.font = "900 25px system-ui, sans-serif"; ctx.textAlign = "left";
    ctx.fillStyle = "#ffd54f"; ctx.strokeStyle = "rgba(0,0,0,0.6)"; ctx.lineWidth = 4;
    ctx.strokeText("+70 KG", 142, 122); ctx.fillText("+70 KG", 142, 122);
  }
  // Dropped medkit falling away.
  if (state.dropping > 0) {
    const dy = (1 - state.dropping) * 240;
    ctx.save(); ctx.translate(0, 60 + dy); ctx.rotate((1 - state.dropping) * 1.2);
    ctx.fillStyle = "#ffffff"; ctx.fillRect(-24, -17, 48, 34);
    ctx.strokeStyle = "#90a4ae"; ctx.strokeRect(-24, -17, 48, 34);
    ctx.fillStyle = "#d32f2f"; ctx.fillRect(-5, -13, 10, 26); ctx.fillRect(-14, -5, 28, 10);
    ctx.restore();
  }
  ctx.restore();
}

// Full frame: sky, mountains, ground, course objects far-to-near, weather,
// then the aircraft large in frame. HUD is drawn separately in hud.js.
export function drawScene(ctx, W, H, state) {
  const horizon = drawSky(ctx, W, H, state);
  drawMountains(ctx, W, H, horizon, state);
  drawGround(ctx, W, H, horizon, state);
  const visible = state.course.objects
    .filter((o) => o.z - state.z > 14 && o.z - state.z < 3000)
    .sort((a, b) => b.z - a.z);
  for (const obj of visible) drawObject(ctx, W, H, state, obj);
  drawWeather(ctx, W, H, state);
  drawPlane(ctx, W, H, state);
  // Damage flash + vignette.
  if (state.damageFlash > 0) {
    ctx.fillStyle = `rgba(255,40,30,${state.damageFlash * 0.32})`;
    ctx.fillRect(0, 0, W, H);
  }
  const vig = ctx.createRadialGradient(W / 2, H / 2, H * 0.42, W / 2, H / 2, H * 0.95);
  vig.addColorStop(0, "rgba(0,0,0,0)"); vig.addColorStop(1, "rgba(2,10,20,0.42)");
  ctx.fillStyle = vig; ctx.fillRect(0, 0, W, H);
}
