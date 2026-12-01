import { VIEW } from "../config.js";
import { C, rgba } from "../palette.js";
import { drawPlayer, drawWolf } from "./characters.js";

function rr(ctx, x, y, w, h, r) {
  const k = Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2);
  ctx.beginPath();
  ctx.moveTo(x + k, y);
  ctx.arcTo(x + w, y, x + w, y + h, k);
  ctx.arcTo(x + w, y + h, x, y + h, k);
  ctx.arcTo(x, y + h, x, y, k);
  ctx.arcTo(x, y, x + w, y, k);
  ctx.closePath();
}

function groundShadow(ctx, r, a = 0.3, sy = 0.32) {
  ctx.save();
  ctx.scale(1, sy);
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
  g.addColorStop(0, `rgba(16,34,54,${a})`);
  g.addColorStop(1, "rgba(16,34,54,0)");
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// ---------------------------------------------------------------- resources
function drawTree(ctx, n, t) {
  const s = n.scale;
  const hurt = n.hitT > 0 ? n.hitT : 0;
  const sway = Math.sin(t * 0.7 + n.sway) * (1.1 + hurt * 6);
  const dmg = 1 - n.hp / n.maxHp;
  const th = 44 * s;

  ctx.save();
  ctx.translate(n.x, n.y);
  groundShadow(ctx, 42 * s, 0.26);
  ctx.rotate(dmg * 0.035);
  ctx.translate(sway, 0);

  // trunk
  const tg = ctx.createLinearGradient(-6 * s, 0, 6 * s, 0);
  tg.addColorStop(0, "#4a3a30");
  tg.addColorStop(0.5, "#3a2d28");
  tg.addColorStop(1, "#241b18");
  ctx.fillStyle = tg;
  ctx.beginPath();
  ctx.moveTo(-5.5 * s, 2);
  ctx.lineTo(5.5 * s, 2);
  ctx.lineTo(3.4 * s, -th);
  ctx.lineTo(-3.4 * s, -th);
  ctx.closePath();
  ctx.fill();

  // canopy tiers
  for (let i = 0; i < 4; i++) {
    const yb = -th - i * 21 * s;
    const w = (44 - i * 8.6) * s;
    const h = 36 * s;
    const g = ctx.createLinearGradient(-w, yb, w, yb - h);
    g.addColorStop(0, "#26525e");
    g.addColorStop(0.55, "#1b3d47");
    g.addColorStop(1, "#122c35");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(-w, yb);
    ctx.lineTo(0, yb - h);
    ctx.lineTo(w, yb);
    ctx.quadraticCurveTo(0, yb + 7 * s, -w, yb);
    ctx.closePath();
    ctx.fill();

    // snow load on the top of every tier
    ctx.fillStyle = "rgba(228,241,250,0.92)";
    ctx.beginPath();
    ctx.moveTo(-w * 0.62, yb - h * 0.3);
    ctx.lineTo(0, yb - h);
    ctx.lineTo(w * 0.62, yb - h * 0.3);
    ctx.quadraticCurveTo(0, yb - h * 0.44, -w * 0.62, yb - h * 0.3);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.5)";
    ctx.beginPath();
    ctx.moveTo(-w * 0.3, yb - h * 0.55);
    ctx.lineTo(0, yb - h);
    ctx.lineTo(w * 0.12, yb - h * 0.62);
    ctx.closePath();
    ctx.fill();
  }

  // chop marks
  if (dmg > 0.05) {
    ctx.strokeStyle = "rgba(230,220,200,0.55)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-4 * s, -8 * s);
    ctx.lineTo(4 * s, -14 * s);
    ctx.stroke();
  }
  ctx.restore();
}

function drawStump(ctx, n) {
  const s = n.scale;
  ctx.save();
  ctx.translate(n.x, n.y);
  groundShadow(ctx, 20 * s, 0.22);
  ctx.fillStyle = "#4a3a30";
  rr(ctx, -9 * s, -12 * s, 18 * s, 12 * s, 3 * s);
  ctx.fill();
  ctx.fillStyle = "#c9d8e2";
  ctx.beginPath();
  ctx.ellipse(0, -12 * s, 9 * s, 3.4 * s, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#8f6d52";
  ctx.beginPath();
  ctx.ellipse(0, -12 * s, 6.4 * s, 2.2 * s, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawRock(ctx, n, t) {
  const s = n.scale;
  ctx.save();
  ctx.translate(n.x, n.y);
  groundShadow(ctx, 34 * s, 0.26);
  const pts = [];
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 - Math.PI / 2;
    const rad = (25 + Math.sin(i * 2.7 + n.seed) * 6) * s;
    pts.push([Math.cos(a) * rad, Math.sin(a) * rad * 0.62 - 14 * s]);
  }
  const g = ctx.createLinearGradient(-24 * s, -34 * s, 24 * s, 2 * s);
  g.addColorStop(0, "#8b9dad");
  g.addColorStop(0.45, "#67788a");
  g.addColorStop(1, "#41505f");
  ctx.fillStyle = g;
  ctx.beginPath();
  pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath();
  ctx.fill();

  // facets
  ctx.strokeStyle = "rgba(255,255,255,0.16)";
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(-14 * s, -20 * s);
  ctx.lineTo(2 * s, -30 * s);
  ctx.lineTo(14 * s, -18 * s);
  ctx.stroke();

  // snow cap
  ctx.fillStyle = "rgba(238,248,255,0.92)";
  ctx.beginPath();
  ctx.ellipse(-2 * s, -30 * s, 15 * s, 6 * s, -0.12, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "rgba(255,255,255,0.7)";
  ctx.beginPath();
  ctx.ellipse(-6 * s, -32 * s, 6 * s, 2.4 * s, -0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawBerry(ctx, n, t, dim = 0) {
  const s = n.scale;
  ctx.save();
  ctx.translate(n.x, n.y);
  groundShadow(ctx, 22 * s, 0.2);
  const sway = Math.sin(t * 1.1 + n.sway) * 1.4;
  ctx.translate(sway, 0);
  ctx.globalAlpha = 1 - dim;

  ctx.strokeStyle = "#3f4a3c";
  ctx.lineWidth = 2.2;
  ctx.lineCap = "round";
  for (let i = 0; i < 5; i++) {
    const a = -Math.PI / 2 + (i - 2) * 0.42;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(Math.cos(a) * 10 * s, -12 * s, Math.cos(a) * 16 * s, -22 * s);
    ctx.stroke();
  }
  ctx.fillStyle = "#33513f";
  for (let i = 0; i < 4; i++) {
    const a = -Math.PI / 2 + (i - 1.5) * 0.5;
    ctx.beginPath();
    ctx.ellipse(Math.cos(a) * 13 * s, -19 * s + Math.sin(i) * 2, 6 * s, 3.4 * s, a, 0, Math.PI * 2);
    ctx.fill();
  }
  // berries
  const berries = 6;
  for (let i = 0; i < berries; i++) {
    const a = (i / berries) * Math.PI * 2 + n.seed;
    const bx = Math.cos(a) * 11 * s;
    const by = -14 * s + Math.sin(a) * 6 * s;
    ctx.fillStyle = i % 2 ? C.berry : C.berryLit;
    ctx.beginPath();
    ctx.arc(bx, by, 3.1 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.55)";
    ctx.beginPath();
    ctx.arc(bx - 0.8 * s, by - 0.9 * s, 1 * s, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawBranch(ctx, n) {
  const s = n.scale;
  ctx.save();
  ctx.translate(n.x, n.y);
  groundShadow(ctx, 18 * s, 0.18);
  ctx.strokeStyle = "#5a4638";
  ctx.lineWidth = 2.6;
  ctx.lineCap = "round";
  for (let i = 0; i < 5; i++) {
    const a = -0.9 + i * 0.42;
    const len = (14 + (i % 3) * 6) * s;
    ctx.beginPath();
    ctx.moveTo(-len * 0.5, 0);
    ctx.lineTo(Math.cos(a) * len, Math.sin(a) * len * 0.5 - 4);
    ctx.stroke();
  }
  ctx.fillStyle = "rgba(240,248,255,0.55)";
  ctx.beginPath();
  ctx.ellipse(0, -2, 12 * s, 3 * s, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// ---------------------------------------------------------------- buildings
function drawCampfire(ctx, b, t) {
  ctx.save();
  ctx.translate(b.x, b.y);
  groundShadow(ctx, 40, 0.3);
  // ring of stones
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    const x = Math.cos(a) * 20, y = Math.sin(a) * 10;
    ctx.fillStyle = i % 2 ? "#6d7d8c" : "#8496a6";
    ctx.beginPath();
    ctx.ellipse(x, y, 5.2, 3.6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "rgba(240,248,255,0.5)";
    ctx.beginPath();
    ctx.ellipse(x, y - 1.6, 3.6, 1.6, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // logs
  ctx.save();
  ctx.rotate(0.42);
  ctx.fillStyle = "#4c382a";
  rr(ctx, -15, -5, 30, 7, 3.4);
  ctx.fill();
  ctx.restore();
  ctx.save();
  ctx.rotate(-0.46);
  ctx.fillStyle = "#5c4534";
  rr(ctx, -15, -5, 30, 7, 3.4);
  ctx.fill();
  ctx.restore();

  // flame
  const fl = 1 + Math.sin(t * 9.3 + b.t) * 0.1 + Math.sin(t * 17.1) * 0.05;
  const h = 42 * fl;
  ctx.globalCompositeOperation = "lighter";
  const g = ctx.createRadialGradient(0, -14, 2, 0, -14, h);
  g.addColorStop(0, "rgba(255,224,152,0.9)");
  g.addColorStop(0.3, "rgba(255,150,62,0.85)");
  g.addColorStop(0.65, "rgba(255,96,36,0.35)");
  g.addColorStop(1, "rgba(255,70,18,0)");
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.ellipse(0, -16, h * 0.44, h * 0.8, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "rgba(255,214,140,0.95)";
  ctx.beginPath();
  ctx.moveTo(-7, -8);
  ctx.quadraticCurveTo(-9, -26, 0, -40 * fl);
  ctx.quadraticCurveTo(9, -26, 7, -8);
  ctx.quadraticCurveTo(0, -2, -7, -8);
  ctx.fill();

  ctx.fillStyle = "rgba(255,242,200,0.9)";
  ctx.beginPath();
  ctx.moveTo(-3, -10);
  ctx.quadraticCurveTo(-3.6, -22, 0, -30 * fl);
  ctx.quadraticCurveTo(3.6, -22, 3, -10);
  ctx.quadraticCurveTo(0, -6, -3, -10);
  ctx.fill();
  ctx.globalCompositeOperation = "source-over";
  ctx.restore();
}

function drawWall(ctx, b, t) {
  ctx.save();
  ctx.translate(b.x, b.y);
  groundShadow(ctx, 34, 0.26, 0.3);
  const dmg = b.hp / b.maxHp;
  const n = 5;
  for (let i = 0; i < n; i++) {
    const x = -24 + i * 12;
    const hh = 40 + (i % 2) * 5;
    const g = ctx.createLinearGradient(x, -hh, x + 9, 0);
    g.addColorStop(0, "#6b5138");
    g.addColorStop(0.6, "#553f2c");
    g.addColorStop(1, "#3d2d20");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + 2.4, -hh);
    ctx.lineTo(x + 9.6, -hh + 1.5);
    ctx.lineTo(x + 9, 0);
    ctx.closePath();
    ctx.fill();
    // snow cap
    ctx.fillStyle = "rgba(236,246,255,0.9)";
    ctx.beginPath();
    ctx.ellipse(x + 6, -hh + 1, 5.4, 2.2, 0.06, 0, Math.PI * 2);
    ctx.fill();
  }
  // rail
  ctx.fillStyle = "#4a3626";
  rr(ctx, -27, -30, 54, 6, 3);
  ctx.fill();
  if (dmg < 0.6) {
    ctx.strokeStyle = "rgba(20,10,5,0.6)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-6, -38);
    ctx.lineTo(2, -16);
    ctx.lineTo(-3, -4);
    ctx.stroke();
  }
  ctx.restore();
}

function drawTower(ctx, b, t) {
  ctx.save();
  ctx.translate(b.x, b.y);
  groundShadow(ctx, 26, 0.26);
  ctx.fillStyle = "#4a3626";
  rr(ctx, -4, -96, 8, 96, 3);
  ctx.fill();
  ctx.strokeStyle = "#5b4430";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-16, -2);
  ctx.lineTo(0, -46);
  ctx.lineTo(16, -2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-11, -30);
  ctx.lineTo(11, -30);
  ctx.stroke();

  // lantern
  const fl = 1 + Math.sin(t * 7 + b.t) * 0.08;
  ctx.globalCompositeOperation = "lighter";
  const g = ctx.createRadialGradient(0, -104, 2, 0, -104, 54 * fl);
  g.addColorStop(0, "rgba(210,244,255,0.95)");
  g.addColorStop(0.35, "rgba(150,220,255,0.55)");
  g.addColorStop(1, "rgba(120,200,255,0)");
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, -104, 54 * fl, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalCompositeOperation = "source-over";

  ctx.fillStyle = "#2c3d4c";
  rr(ctx, -9, -112, 18, 18, 4);
  ctx.fill();
  ctx.fillStyle = "rgba(190,240,255,0.95)";
  rr(ctx, -6, -109, 12, 12, 2.5);
  ctx.fill();
  ctx.fillStyle = "#374b5c";
  ctx.beginPath();
  ctx.moveTo(-12, -112);
  ctx.lineTo(0, -122);
  ctx.lineTo(12, -112);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawTrap(ctx, b) {
  ctx.save();
  ctx.translate(b.x, b.y);
  ctx.fillStyle = "rgba(40,52,64,0.35)";
  ctx.beginPath();
  ctx.ellipse(0, 0, 20, 9, 0, 0, Math.PI * 2);
  ctx.fill();
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const x = Math.cos(a) * 12;
    const y = Math.sin(a) * 6;
    ctx.fillStyle = i % 2 ? "#9aa9b8" : "#c2d0dc";
    ctx.beginPath();
    ctx.moveTo(x - 2.4, y);
    ctx.lineTo(x + 2.4, y);
    ctx.lineTo(x, y - 13);
    ctx.closePath();
    ctx.fill();
  }
  ctx.strokeStyle = "rgba(180,200,215,0.6)";
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.ellipse(0, 0, 15, 7.5, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

function drawHut(ctx, b, t) {
  ctx.save();
  ctx.translate(b.x, b.y);
  groundShadow(ctx, 60, 0.3);
  // dome
  const g = ctx.createLinearGradient(0, -76, 0, 0);
  g.addColorStop(0, "#f4fbff");
  g.addColorStop(0.5, "#dfeef8");
  g.addColorStop(1, "#b9d2e3");
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.ellipse(0, 0, 48, 62, 0, Math.PI, 0);
  ctx.lineTo(48, 0);
  ctx.ellipse(0, 0, 48, 12, 0, 0, Math.PI);
  ctx.closePath();
  ctx.fill();

  // block seams
  ctx.strokeStyle = "rgba(150,180,200,0.55)";
  ctx.lineWidth = 1.2;
  for (let i = 1; i < 5; i++) {
    const y = -i * 12;
    const w = Math.sqrt(Math.max(0, 1 - (y * y) / (62 * 62))) * 48;
    ctx.beginPath();
    ctx.moveTo(-w, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }
  for (let i = -3; i <= 3; i++) {
    ctx.beginPath();
    ctx.moveTo(i * 13, 0);
    ctx.lineTo(i * 9, -54);
    ctx.stroke();
  }
  // entrance
  ctx.fillStyle = "#0d1b2a";
  ctx.beginPath();
  ctx.ellipse(0, -4, 15, 18, 0, Math.PI, 0);
  ctx.lineTo(15, 0);
  ctx.lineTo(-15, 0);
  ctx.closePath();
  ctx.fill();
  // warm glow inside
  const fl = 0.8 + Math.sin(t * 5 + b.t) * 0.12;
  ctx.globalCompositeOperation = "lighter";
  const rg = ctx.createRadialGradient(0, -8, 1, 0, -8, 22 * fl);
  rg.addColorStop(0, "rgba(255,190,110,0.55)");
  rg.addColorStop(1, "rgba(255,150,60,0)");
  ctx.fillStyle = rg;
  ctx.beginPath();
  ctx.ellipse(0, -8, 22 * fl, 20 * fl, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalCompositeOperation = "source-over";
  ctx.restore();
}

export function drawBuilding(ctx, b, t) {
  switch (b.def.id) {
    case "campfire": return drawCampfire(ctx, b, t);
    case "wall": return drawWall(ctx, b, t);
    case "tower": return drawTower(ctx, b, t);
    case "trap": return drawTrap(ctx, b, t);
    case "hut": return drawHut(ctx, b, t);
  }
}

export function drawResource(ctx, n, t, dim = 0) {
  if (!n.alive) {
    if (n.type === "tree") drawStump(ctx, n);
    return;
  }
  switch (n.type) {
    case "tree": return drawTree(ctx, n, t);
    case "rock": return drawRock(ctx, n, t);
    case "berry": return drawBerry(ctx, n, t, dim);
    case "branch": return drawBranch(ctx, n, t);
  }
}

// ---------------------------------------------------------------- ground decor
// Snow drifts and footprints staged by shots.js; absent during normal play.
export function drawDecor(ctx, game) {
  const d = game.decor;
  if (!d) return;
  for (const drift of d.drifts || []) {
    ctx.save();
    ctx.translate(drift.x, drift.y);
    ctx.scale(1, 0.42);
    const g = ctx.createRadialGradient(0, 0, 2, 0, 0, drift.r);
    g.addColorStop(0, "rgba(255,255,255,0.9)");
    g.addColorStop(0.55, "rgba(238,248,255,0.55)");
    g.addColorStop(1, "rgba(214,232,245,0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, drift.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  for (const p of d.prints || []) {
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.a || 0);
    ctx.fillStyle = "rgba(118,145,170,0.28)";
    ctx.beginPath();
    ctx.ellipse(0, 0, 5, 8.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.38)";
    ctx.beginPath();
    ctx.ellipse(0, -3.2, 4, 3.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

// ---------------------------------------------------------------- scene sort
export function drawScene(ctx, game, camX, camY, t) {
  drawDecor(ctx, game);
  // berries are the only saturated warm colour out here; at night they would read
  // as a field of red specks and pull the eye off the fire, so they sink into the dark
  const dim = game.light ? Math.min(0.62, game.light.darkness * 0.85) : 0;
  const items = [];
  for (const n of game.world.resources) {
    if (n.alive || n.type === "tree") items.push({ y: n.y, k: 0, o: n });
  }
  for (const b of game.world.buildings) items.push({ y: b.y, k: 1, o: b });
  if (game.player.alive) items.push({ y: game.player.y, k: 2, o: game.player });
  for (const w of game.wolves) if (w.alive) items.push({ y: w.y, k: 3, o: w });
  items.sort((a, b) => a.y - b.y);

  for (const it of items) {
    if (it.k === 0) drawResource(ctx, it.o, t, dim);
    else if (it.k === 1) drawBuilding(ctx, it.o, t);
    else if (it.k === 2) {
      drawPlayer(ctx, it.o, t, { tool: game.playerTool() });
    } else drawWolf(ctx, it.o, t);
  }
}

// ---------------------------------------------------------------- night light
export function drawNight(ctx, game) {
  const { darkness, lights } = game.light;
  if (darkness <= 0.01) return;
  const d = game.darkCtx;
  d.setTransform(1, 0, 0, 1, 0, 0);
  d.clearRect(0, 0, VIEW.w, VIEW.h);
  d.fillStyle = `rgba(4,10,22,${darkness.toFixed(3)})`;
  d.fillRect(0, 0, VIEW.w, VIEW.h);

  d.globalCompositeOperation = "destination-out";
  for (const L of lights) {
    const sx = L.x - game.camX;
    const sy = L.y - game.camY;
    if (sx < -L.r || sy < -L.r || sx > VIEW.w + L.r || sy > VIEW.h + L.r) continue;
    const strong = L.kind === "campfire" || L.kind === "hut" || L.kind === "torch";
    // the light hole stops short of fully clearing the core: the warm additive glow on top
    // then has headroom to tint it amber instead of clipping back to white snow
    const g = d.createRadialGradient(sx, sy, 0, sx, sy, L.r);
    g.addColorStop(0, `rgba(0,0,0,${strong ? 0.6 : 0.44})`);
    g.addColorStop(0.28, `rgba(0,0,0,${strong ? 0.58 : 0.28})`);
    g.addColorStop(0.52, `rgba(0,0,0,${strong ? 0.42 : 0.15})`);
    g.addColorStop(0.76, `rgba(0,0,0,${strong ? 0.18 : 0.06})`);
    g.addColorStop(1, "rgba(0,0,0,0)");
    d.fillStyle = g;
    d.beginPath();
    d.arc(sx, sy, L.r, 0, Math.PI * 2);
    d.fill();
  }
  const pat = d.createPattern(game.noiseCanvas, "repeat");
  if (pat) {
    d.globalAlpha = 0.055;
    d.fillStyle = pat;
    d.fillRect(0, 0, VIEW.w, VIEW.h);
    d.globalAlpha = 1;
  }
  d.globalCompositeOperation = "source-over";
  ctx.drawImage(game.darkCanvas, 0, 0);

  // golden hour: the last of the sun lies warm across the snow before the dark takes it
  if (game.light.dusk > 0.01) {
    const dg = ctx.createLinearGradient(0, 0, 0, VIEW.h);
    dg.addColorStop(0, `rgba(255,166,86,${(game.light.dusk * 0.5).toFixed(3)})`);
    dg.addColorStop(0.55, `rgba(255,128,58,${(game.light.dusk * 0.34).toFixed(3)})`);
    dg.addColorStop(1, "rgba(255,96,40,0)");
    ctx.fillStyle = dg;
    ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  }

  // warm additive glow around fire
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  for (const L of lights) {
    if (L.kind !== "campfire" && L.kind !== "torch" && L.kind !== "hut") continue;
    const sx = L.x - game.camX;
    const sy = L.y - game.camY;
    const flick = 1 + Math.sin(t2(L) * 6) * 0.05;
    const g = ctx.createRadialGradient(sx, sy, 0, sx, sy, L.r * 0.95 * flick);
    g.addColorStop(0, "rgba(255,146,42,0.62)");
    g.addColorStop(0.26, "rgba(255,120,38,0.36)");
    g.addColorStop(0.55, "rgba(255,102,32,0.15)");
    g.addColorStop(1, "rgba(255,94,28,0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(sx, sy, L.r * 0.95 * flick, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // keep the frame edges in the dark: the light pool should be the only bright place
  const vg = ctx.createRadialGradient(VIEW.w / 2, VIEW.h / 2, VIEW.h * 0.3, VIEW.w / 2, VIEW.h / 2, VIEW.w * 0.74);
  vg.addColorStop(0, "rgba(2,6,12,0)");
  vg.addColorStop(0.72, "rgba(2,6,12,0.22)");
  vg.addColorStop(1, "rgba(2,6,12,0.46)");
  ctx.fillStyle = vg;
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
}

function t2(L) {
  return (L.t || 0) + (L.x % 7) * 0.13;
}