import { C, rgba } from "../palette.js";

// Hand-drawn (well, hand-coded) 2.5D characters. Everything is paths — no
// spritesheets, no external assets.

function rr(ctx, x, y, w, h, r) {
  const k = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + k, y);
  ctx.arcTo(x + w, y, x + w, y + h, k);
  ctx.arcTo(x + w, y + h, x, y + h, k);
  ctx.arcTo(x, y + h, x, y, k);
  ctx.arcTo(x, y, x + w, y, k);
  ctx.closePath();
}

function shadow(ctx, r, a = 0.4) {
  ctx.save();
  ctx.scale(1, 0.32);
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
  g.addColorStop(0, `rgba(18,36,56,${a})`);
  g.addColorStop(1, "rgba(18,36,56,0)");
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// ---------------------------------------------------------------------------
// Player
// ---------------------------------------------------------------------------
export function drawPlayer(ctx, p, time, opts = {}) {
  const f = p.facing || 1;
  const moving = p.speedNow > 8;
  const walk = p.walk;
  const bob = moving ? -Math.abs(Math.sin(walk)) * 2.2 : Math.sin(time * 1.7) * 0.8;
  const stride = moving ? Math.sin(walk) * 6.5 : Math.sin(time * 1.7) * 0.8;

  ctx.save();
  ctx.translate(p.x, p.y);
  shadow(ctx, 27, 0.42);
  ctx.translate(0, bob);

  // --- legs -------------------------------------------------------------
  const legY = -20;
  for (const s of [-1, 1]) {
    const off = s === -1 ? stride : -stride;
    ctx.save();
    ctx.translate(s * 6.5 + off * 0.55, 0);
    ctx.fillStyle = "#173648";
    rr(ctx, -5.2, legY, 10.4, 22, 5);
    ctx.fill();
    ctx.fillStyle = "#232733";
    rr(ctx, -6.4, -4.5, 13.4, 6, 3);
    ctx.fill();
    ctx.restore();
  }

  // --- back arm ---------------------------------------------------------
  ctx.save();
  ctx.translate(-f * 9, -47);
  ctx.fillStyle = "#245f7c";
  rr(ctx, -4.5, -3, 9, 20, 4.5);
  ctx.fill();
  ctx.restore();

  // --- torso / parka ----------------------------------------------------
  const bodyGrad = ctx.createLinearGradient(-18, -60, 18, -16);
  bodyGrad.addColorStop(0, "#3f8fae");
  bodyGrad.addColorStop(0.55, "#2f6f8f");
  bodyGrad.addColorStop(1, "#1d4a63");
  ctx.fillStyle = bodyGrad;
  rr(ctx, -17, -58, 34, 40, 13);
  ctx.fill();

  // belt
  ctx.fillStyle = "#173f56";
  rr(ctx, -17, -32, 34, 6, 3);
  ctx.fill();
  ctx.fillStyle = "#c9a15a";
  rr(ctx, -4, -33, 8, 8, 2);
  ctx.fill();

  // --- scarf ------------------------------------------------------------
  ctx.fillStyle = C.scarf;
  rr(ctx, -13, -62, 26, 9, 4.5);
  ctx.fill();
  ctx.save();
  ctx.translate(-f * 4, -56);
  ctx.rotate(0.18 * f + Math.sin(time * 3 + 1) * 0.06);
  ctx.fillStyle = "#a8442f";
  rr(ctx, -4, 0, 8, 17, 3.5);
  ctx.fill();
  ctx.restore();

  // --- head + hood ------------------------------------------------------
  ctx.save();
  ctx.translate(f * 1.5, -70);
  // hood shell
  const hoodGrad = ctx.createLinearGradient(-14, -14, 12, 14);
  hoodGrad.addColorStop(0, "#2f7c9b");
  hoodGrad.addColorStop(1, "#17445c");
  ctx.fillStyle = hoodGrad;
  ctx.beginPath();
  ctx.ellipse(0, 0, 15.5, 15, 0, 0, Math.PI * 2);
  ctx.fill();
  // fur ruff
  ctx.strokeStyle = C.fur;
  ctx.lineWidth = 4.2;
  ctx.beginPath();
  ctx.ellipse(0, 1, 13.6, 13.2, 0, 0.15, Math.PI - 0.15);
  ctx.stroke();
  ctx.strokeStyle = "rgba(255,255,255,0.55)";
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.ellipse(0, 1, 13.6, 13.2, 0, 0.3, Math.PI - 0.3);
  ctx.stroke();
  // face
  ctx.fillStyle = "#e8c3a3";
  ctx.beginPath();
  ctx.ellipse(f * 2.2, 1.5, 8.6, 8.2, 0, 0, Math.PI * 2);
  ctx.fill();
  // shadow under hood
  ctx.fillStyle = "rgba(20,50,70,0.28)";
  ctx.beginPath();
  ctx.ellipse(f * 2.2, -2.4, 8.6, 4.2, 0, 0, Math.PI * 2);
  ctx.fill();
  // eyes
  ctx.fillStyle = "#20313f";
  ctx.beginPath();
  ctx.arc(f * 4.6, 0.6, 1.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(f * 0.2, 0.8, 1.4, 0, Math.PI * 2);
  ctx.fill();
  // breath puff
  if (opts.breath !== false) {
    const bt = (time * 0.7) % 1;
    ctx.globalAlpha = (1 - bt) * 0.28;
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(f * (10 + bt * 8), 2 - bt * 5, 2 + bt * 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }
  ctx.restore();

  // --- front arm + tool -------------------------------------------------
  const swing = p.swing;
  const armA = (-0.75 + (1 - swing) * 1.95) * f;
  ctx.save();
  ctx.translate(f * 8, -49);
  ctx.rotate(armA);
  ctx.fillStyle = "#357f9e";
  rr(ctx, -4.5, -2, 9, 19, 4.5);
  ctx.fill();
  ctx.fillStyle = "#2a6a88";
  ctx.beginPath();
  ctx.arc(0, 17, 4.6, 0, Math.PI * 2);
  ctx.fill();

  if (opts.tool) {
    ctx.save();
    ctx.translate(0, 17);
    ctx.rotate(-0.35 * f);
    drawTool(ctx, opts.tool, f, time);
    ctx.restore();
  }
  ctx.restore();

  ctx.restore();
}

function drawTool(ctx, id, f, time) {
  ctx.save();
  ctx.scale(f, 1);
  if (id === "axe") {
    ctx.strokeStyle = "#6b4f3a";
    ctx.lineWidth = 3.4;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -22);
    ctx.stroke();
    ctx.fillStyle = "#9aa9b8";
    ctx.beginPath();
    ctx.moveTo(-1, -22);
    ctx.lineTo(10, -27);
    ctx.lineTo(12, -18);
    ctx.lineTo(-1, -15);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.5)";
    ctx.beginPath();
    ctx.moveTo(8, -26);
    ctx.lineTo(12, -18);
    ctx.lineTo(9, -18);
    ctx.closePath();
    ctx.fill();
  } else if (id === "pick") {
    ctx.strokeStyle = "#6b4f3a";
    ctx.lineWidth = 3.4;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -24);
    ctx.stroke();
    ctx.strokeStyle = "#9aa9b8";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-10, -26);
    ctx.quadraticCurveTo(0, -31, 10, -26);
    ctx.stroke();
  } else if (id === "spear") {
    ctx.strokeStyle = "#7a5a41";
    ctx.lineWidth = 3;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(0, 6);
    ctx.lineTo(0, -38);
    ctx.stroke();
    ctx.fillStyle = "#c9d8e2";
    ctx.beginPath();
    ctx.moveTo(0, -50);
    ctx.lineTo(4, -36);
    ctx.lineTo(-4, -36);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "#8c6b4d";
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-3, -33);
    ctx.lineTo(3, -33);
    ctx.stroke();
  } else if (id === "torch") {
    ctx.strokeStyle = "#6b4f3a";
    ctx.lineWidth = 3.4;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(0, 2);
    ctx.lineTo(0, -16);
    ctx.stroke();
    const fl = 1 + Math.sin(time * 18) * 0.13;
    const g = ctx.createRadialGradient(0, -24, 0, 0, -24, 15 * fl);
    g.addColorStop(0, "rgba(255,246,208,0.95)");
    g.addColorStop(0.4, "rgba(255,170,70,0.85)");
    g.addColorStop(1, "rgba(255,90,30,0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(0, -24, 9 * fl, 13 * fl, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#fff3c8";
    ctx.beginPath();
    ctx.ellipse(0, -22, 3.2, 6 * fl, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

// ---------------------------------------------------------------------------
// Wolf
// ---------------------------------------------------------------------------
export function drawWolf(ctx, w, time) {
  const f = w.face || 1;
  const s = (w.elite ? 1.55 : 1) * (w.scale || 1);
  const phase = w.leg;
  const moving = w.speedNow > 12;
  const bob = moving ? Math.abs(Math.sin(phase)) * 2.2 : Math.sin(time * 2 + w.id) * 0.7;

  ctx.save();
  ctx.translate(w.x, w.y);
  shadow(ctx, 26 * s, 0.34);

  if (w.spawnT > 0) ctx.globalAlpha = 1 - w.spawnT / 1.4;
  if (w.hurtT > 0.6) {
    // hit flash
    ctx.globalAlpha *= 1;
  }

  ctx.translate(0, -bob);
  ctx.scale(f * s, s);

  const body = w.elite ? "#5b6f86" : C.wolf;
  const dark = w.elite ? "#33445a" : C.wolfDark;
  const lit = w.elite ? "#8fa6bd" : C.wolfLit;

  // tail
  ctx.save();
  ctx.translate(-20, -22);
  ctx.rotate(Math.sin(phase * 0.6 + 1) * 0.22 - 0.5);
  ctx.strokeStyle = body;
  ctx.lineWidth = 6;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(-10, 2, -16, -6);
  ctx.stroke();
  ctx.restore();

  // hind legs
  const l1 = Math.sin(phase) * 6;
  const l2 = Math.sin(phase + Math.PI) * 6;
  ctx.strokeStyle = dark;
  ctx.lineWidth = 5.5;
  ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(-13, -16); ctx.lineTo(-13 + l1 * 0.6, -1); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-6, -16); ctx.lineTo(-6 + l2 * 0.6, -1); ctx.stroke();

  // body
  const bg = ctx.createLinearGradient(0, -34, 0, -6);
  bg.addColorStop(0, lit);
  bg.addColorStop(0.45, body);
  bg.addColorStop(1, dark);
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.ellipse(-2, -20, 22, 12.5, 0, 0, Math.PI * 2);
  ctx.fill();
  // moonlit rim along the spine, so the animal reads against dark snow
  ctx.strokeStyle = "rgba(196,224,246,0.34)";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.ellipse(-2, -20, 22, 12.5, 0, Math.PI * 1.06, Math.PI * 1.94);
  ctx.stroke();

  // back fur spikes
  ctx.fillStyle = dark;
  ctx.beginPath();
  ctx.moveTo(-16, -29);
  ctx.lineTo(-12, -35);
  ctx.lineTo(-9, -28);
  ctx.lineTo(-4, -34);
  ctx.lineTo(-1, -28);
  ctx.lineTo(4, -32);
  ctx.lineTo(6, -27);
  ctx.closePath();
  ctx.fill();

  // snow on the back
  ctx.fillStyle = "rgba(232,244,255,0.55)";
  ctx.beginPath();
  ctx.ellipse(-4, -30, 13, 3.2, -0.05, 0, Math.PI * 2);
  ctx.fill();

  // front legs
  ctx.strokeStyle = body;
  ctx.beginPath(); ctx.moveTo(10, -16); ctx.lineTo(10 + l2 * 0.6, -1); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(16, -16); ctx.lineTo(16 + l1 * 0.6, -1); ctx.stroke();

  // neck + head
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(14, -30);
  ctx.quadraticCurveTo(24, -34, 28, -28);
  ctx.lineTo(28, -20);
  ctx.quadraticCurveTo(22, -18, 16, -20);
  ctx.closePath();
  ctx.fill();

  ctx.save();
  ctx.translate(27, -28);
  ctx.rotate(-0.12);
  // skull
  ctx.fillStyle = lit;
  ctx.beginPath();
  ctx.ellipse(0, 0, 9.5, 7.4, 0, 0, Math.PI * 2);
  ctx.fill();
  // snout
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(5, -3.5);
  ctx.lineTo(15, -1.5);
  ctx.lineTo(15, 2.5);
  ctx.lineTo(5, 4.5);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#1b2430";
  ctx.beginPath();
  ctx.arc(14.4, -1.6, 1.6, 0, Math.PI * 2);
  ctx.fill();
  // ears
  ctx.fillStyle = dark;
  ctx.beginPath();
  ctx.moveTo(-6, -6);
  ctx.lineTo(-8, -16);
  ctx.lineTo(-1, -8);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(1, -7);
  ctx.lineTo(3, -16);
  ctx.lineTo(7, -6);
  ctx.closePath();
  ctx.fill();
  // eye
  const eyeCol = w.elite ? C.eyeElite : C.eye;
  ctx.shadowColor = eyeCol;
  ctx.shadowBlur = w.elite ? 16 : 9;
  ctx.fillStyle = eyeCol;
  ctx.beginPath();
  ctx.ellipse(2.5, -1.2, 2.5, 1.7, -0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.restore();

  // elite frost aura
  if (w.elite) {
    ctx.globalCompositeOperation = "lighter";
    const g = ctx.createRadialGradient(0, -20, 4, 0, -20, 52);
    g.addColorStop(0, "rgba(143,230,255,0.20)");
    g.addColorStop(1, "rgba(143,230,255,0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, -20, 52, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalCompositeOperation = "source-over";
  }

  ctx.restore();

  // hurt flash overlay
  if (w.hurtT > 0.35) {
    ctx.save();
    ctx.translate(w.x, w.y);
    ctx.scale(f * s, s);
    ctx.globalCompositeOperation = "lighter";
    ctx.globalAlpha = (w.hurtT - 0.35) * 0.9;
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.ellipse(0, -22, 24, 14, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // floating health bar when recently struck
  if (w.barT > 0 && w.alive) {
    const bw = w.elite ? 76 : 46;
    const bh = 5;
    const bx = w.x - bw / 2;
    const by = w.y - (w.elite ? 82 : 56);
    ctx.save();
    ctx.globalAlpha = Math.min(1, w.barT * 1.6);
    ctx.fillStyle = "rgba(4,10,20,0.78)";
    rr(ctx, bx - 1, by - 1, bw + 2, bh + 2, 3);
    ctx.fill();
    const k = Math.max(0, w.hp / w.maxHp);
    ctx.fillStyle = w.elite ? "#8fe6ff" : "#e05252";
    rr(ctx, bx, by, bw * k, bh, 2.5);
    ctx.fill();
    if (w.elite) {
      ctx.fillStyle = "#d9f6ff";
      ctx.font = "700 9px Segoe UI, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("FROSTFANG", w.x, by - 7);
    }
    ctx.restore();
  }
}