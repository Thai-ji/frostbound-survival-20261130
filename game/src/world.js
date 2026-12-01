import { WORLD, RES, PLAYER } from "./config.js";
import { RNG, fbm, hash2, clamp } from "./rng.js";
import { C, rgba } from "./palette.js";

// The frozen waste: one pre-painted terrain bitmap plus a sparse set of
// gatherable nodes and player-built structures.

export class World {
  constructor(seed) {
    this.seed = seed >>> 0;
    this.w = WORLD.w;
    this.h = WORLD.h;
    this.rng = new RNG(this.seed);
    this.resources = [];
    this.buildings = [];
    this.nextId = 1;
    this.spawn = { x: PLAYER.start.x, y: PLAYER.start.y };
    this.generate();
    this.paintTerrain();
  }

  // ---------------------------------------------------------------- generation
  generate() {
    const r = this.rng;
    const counts = { tree: 52, rock: 30, berry: 30, branch: 42 };
    const placed = [];

    const tryPlace = (type, count) => {
      let made = 0, guard = 0;
      while (made < count && guard < count * 60) {
        guard++;
        const x = r.f(120, this.w - 120);
        const y = r.f(120, this.h - 120);
        const dx = x - this.spawn.x, dy = y - this.spawn.y;
        if (dx * dx + dy * dy < 175 * 175) continue;

        // forests cluster via low-frequency noise
        const dens = fbm(x / 420, y / 420, this.seed + 7, 3);
        if (type === "tree" && dens < 0.46 && r.chance(0.72)) continue;
        if (type === "rock" && dens > 0.62 && r.chance(0.6)) continue;

        const minGap = type === "branch" ? 42 : type === "tree" ? 74 : 58;
        let ok = true;
        for (const p of placed) {
          const ddx = p.x - x, ddy = p.y - y;
          if (ddx * ddx + ddy * ddy < minGap * minGap) { ok = false; break; }
        }
        if (!ok) continue;

        const def = RES[type];
        const node = {
          id: this.nextId++,
          type,
          x, y,
          r: def.r,
          hp: def.hp,
          maxHp: def.hp,
          alive: true,
          hitT: 0,
          sway: r.f(0, Math.PI * 2),
          scale: r.f(0.86, 1.18),
          seed: r.f(0, 1000),
          respawn: 0,
        };
        this.resources.push(node);
        placed.push(node);
        made++;
      }
    };

    tryPlace("tree", counts.tree);
    tryPlace("rock", counts.rock);
    tryPlace("berry", counts.berry);
    tryPlace("branch", counts.branch);
  }

  // ---------------------------------------------------------------- terrain art
  paintTerrain() {
    const cv = document.createElement("canvas");
    cv.width = this.w;
    cv.height = this.h;
    const g = cv.getContext("2d");

    // base snow gradient
    const grad = g.createLinearGradient(0, 0, this.w * 0.2, this.h);
    grad.addColorStop(0, "#dfeaf5");
    grad.addColorStop(0.45, "#e9f2fa");
    grad.addColorStop(0.75, "#dbe8f3");
    grad.addColorStop(1, "#cfdfec");
    g.fillStyle = grad;
    g.fillRect(0, 0, this.w, this.h);

    // soft low-frequency mottling, upscaled from a tiny noise bitmap
    const nw = 200, nh = 141;
    const nc = document.createElement("canvas");
    nc.width = nw; nc.height = nh;
    const nctx = nc.getContext("2d");
    const img = nctx.createImageData(nw, nh);
    for (let y = 0; y < nh; y++) {
      for (let x = 0; x < nw; x++) {
        const n = fbm(x / 22, y / 22, this.seed + 31, 4);
        const v = 200 + Math.floor(n * 55);
        const i = (y * nw + x) * 4;
        img.data[i] = v - 8;
        img.data[i + 1] = v;
        img.data[i + 2] = Math.min(255, v + 10);
        img.data[i + 3] = 255;
      }
    }
    nctx.putImageData(img, 0, 0);
    g.save();
    g.globalAlpha = 0.42;
    g.globalCompositeOperation = "overlay";
    g.imageSmoothingEnabled = true;
    g.drawImage(nc, 0, 0, this.w, this.h);
    g.restore();

    // wind-sculpted drifts
    const r = new RNG(this.seed ^ 0x9e3779b9);
    for (let i = 0; i < 240; i++) {
      const x = r.f(0, this.w), y = r.f(0, this.h);
      const rx = r.f(90, 320), ry = r.f(16, 54);
      const a = r.f(-0.35, 0.35);
      g.save();
      g.translate(x, y);
      g.rotate(a);
      const rg = g.createRadialGradient(0, 0, 0, 0, 0, rx);
      const bright = r.chance(0.55);
      rg.addColorStop(0, bright ? "rgba(255,255,255,0.55)" : "rgba(176,199,219,0.30)");
      rg.addColorStop(0.65, bright ? "rgba(255,255,255,0.16)" : "rgba(176,199,219,0.10)");
      rg.addColorStop(1, "rgba(255,255,255,0)");
      g.fillStyle = rg;
      g.beginPath();
      g.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
      g.fill();
      g.restore();
    }

    // frozen meltwater patches
    for (let i = 0; i < 15; i++) {
      const cx = r.f(180, this.w - 180);
      const cy = r.f(180, this.h - 180);
      const rad = r.f(46, 132);
      g.save();
      g.globalAlpha = 0.55;
      const rg = g.createRadialGradient(cx, cy, rad * 0.15, cx, cy, rad);
      rg.addColorStop(0, "rgba(168,214,235,0.85)");
      rg.addColorStop(0.7, "rgba(183,220,239,0.55)");
      rg.addColorStop(1, "rgba(210,234,246,0)");
      g.fillStyle = rg;
      g.beginPath();
      const pts = 14;
      for (let k = 0; k <= pts; k++) {
        const ang = (k / pts) * Math.PI * 2;
        const wob = 0.72 + hash2(i, k, this.seed) * 0.5;
        const px = cx + Math.cos(ang) * rad * wob;
        const py = cy + Math.sin(ang) * rad * wob * 0.66;
        k === 0 ? g.moveTo(px, py) : g.lineTo(px, py);
      }
      g.closePath();
      g.fill();
      g.restore();
      // cracks
      g.save();
      g.strokeStyle = "rgba(255,255,255,0.5)";
      g.lineWidth = 1.2;
      for (let k = 0; k < 4; k++) {
        const a0 = hash2(i, k + 40, this.seed) * Math.PI * 2;
        let px = cx, py = cy;
        g.beginPath();
        g.moveTo(px, py);
        for (let s = 0; s < 4; s++) {
          px += Math.cos(a0 + hash2(i, k + s, this.seed) * 1.4 - 0.7) * rad * 0.22;
          py += Math.sin(a0 + hash2(i, k + s, this.seed) * 1.4 - 0.7) * rad * 0.15;
          g.lineTo(px, py);
        }
        g.stroke();
      }
      g.restore();
    }

    // wind streaks
    g.save();
    g.lineCap = "round";
    for (let i = 0; i < 520; i++) {
      const x = r.f(0, this.w), y = r.f(0, this.h);
      const len = r.f(24, 130);
      const a = r.f(-0.16, 0.16);
      g.strokeStyle = r.chance(0.5) ? "rgba(255,255,255,0.30)" : "rgba(160,188,212,0.20)";
      g.lineWidth = r.f(0.7, 2.1);
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len);
      g.stroke();
    }
    g.restore();

    // dark grit under the snow
    for (let i = 0; i < 420; i++) {
      const x = r.f(0, this.w), y = r.f(0, this.h);
      g.fillStyle = `rgba(96,118,140,${r.f(0.05, 0.14).toFixed(3)})`;
      g.beginPath();
      g.arc(x, y, r.f(0.8, 2.6), 0, Math.PI * 2);
      g.fill();
    }

    // boot tracks radiating from the spawn
    g.save();
    g.strokeStyle = "rgba(150,177,201,0.28)";
    g.lineWidth = 2;
    for (let k = 0; k < 5; k++) {
      const ang = (k / 5) * Math.PI * 2 + 0.4;
      let px = this.spawn.x, py = this.spawn.y;
      g.beginPath();
      g.moveTo(px, py);
      for (let s = 0; s < 12; s++) {
        px += Math.cos(ang + Math.sin(s) * 0.18) * 26;
        py += Math.sin(ang + Math.sin(s) * 0.18) * 26;
        g.lineTo(px, py);
      }
      g.stroke();
    }
    g.restore();

    // edge vignette
    const vg = g.createRadialGradient(this.w / 2, this.h / 2, Math.min(this.w, this.h) * 0.32,
      this.w / 2, this.h / 2, Math.max(this.w, this.h) * 0.62);
    vg.addColorStop(0, "rgba(0,0,0,0)");
    vg.addColorStop(1, "rgba(18,38,60,0.30)");
    g.fillStyle = vg;
    g.fillRect(0, 0, this.w, this.h);

    this.terrain = cv;
  }

  // ---------------------------------------------------------------- queries
  update(dt) {
    for (const n of this.resources) {
      if (n.hitT > 0) n.hitT = Math.max(0, n.hitT - dt);
      if (!n.alive && n.respawn > 0) {
        n.respawn -= dt;
        if (n.respawn <= 0) {
          n.alive = true;
          n.hp = n.maxHp;
        }
      }
    }
    for (const b of this.buildings) {
      if (!b.alive) continue;
      b.t = (b.t || 0) + dt;
      if (b.hp < b.maxHp && b.def.id !== "wall") b.hp = Math.min(b.maxHp, b.hp + dt * 1.5);
    }
    this.buildings = this.buildings.filter((b) => b.alive);
  }

  nearestResource(x, y, radius, filter) {
    let best = null, bestD = radius * radius;
    for (const n of this.resources) {
      if (!n.alive) continue;
      if (filter && !filter(n)) continue;
      const dx = n.x - x, dy = (n.y - y) * 0.85;
      const d = dx * dx + dy * dy;
      if (d < bestD) { bestD = d; best = n; }
    }
    return best;
  }

  addBuilding(def, x, y) {
    const maxHp = { campfire: 120, wall: 220, tower: 140, trap: 70, hut: 240 }[def.id] || 100;
    const b = { id: this.nextId++, def, x, y, hp: maxHp, maxHp, t: 0, alive: true, cool: 0 };
    this.buildings.push(b);
    return b;
  }

  solidRects() {
    const out = [];
    for (const b of this.buildings) {
      if (!b.alive || !b.def.solid) continue;
      out.push({
        x: b.x - b.def.w / 2,
        y: b.y - b.def.h / 2,
        w: b.def.w,
        h: b.def.h,
      });
    }
    return out;
  }

  blocked(x, y, r = 12) {
    for (const b of this.buildings) {
      if (!b.alive || !b.def.solid) continue;
      const hw = b.def.w / 2 + r, hh = b.def.h / 2 + r;
      if (Math.abs(x - b.x) < hw && Math.abs(y - b.y) < hh) return b;
    }
    return null;
  }

  // Resolve a moving circle against solid structures. Mutates pos.
  collideCircle(pos, r) {
    for (const b of this.buildings) {
      if (!b.alive || !b.def.solid) continue;
      const cx = clamp(pos.x, b.x - b.def.w / 2, b.x + b.def.w / 2);
      const cy = clamp(pos.y, b.y - b.def.h / 2, b.y + b.def.h / 2);
      let dx = pos.x - cx, dy = pos.y - cy;
      let d = Math.hypot(dx, dy);
      if (d < r) {
        if (d < 0.0001) { dx = 0; dy = -1; d = 1; }
        const push = (r - d) / d;
        pos.x += dx * push;
        pos.y += dy * push;
        return b;
      }
    }
    return null;
  }

  warmthAt(x, y) {
    let best = 0;
    for (const b of this.buildings) {
      if (!b.alive || !b.def.warmth) continue;
      const range = b.def.shelter ? 132 : 168;
      const d = Math.hypot(b.x - x, b.y - y);
      if (d < range) {
        const k = 1 - d / range;
        best = Math.max(best, b.def.warmth * (0.55 + k * 0.9));
      }
    }
    return best;
  }

  lightsAt() {
    const out = [];
    for (const b of this.buildings) {
      if (!b.alive || !b.def.light) continue;
      out.push({ x: b.x, y: b.y - (b.def.id === "campfire" ? 10 : 34), r: b.def.light, kind: b.def.id, t: b.t });
    }
    return out;
  }

  edgeSpawn(rng, minDist) {
    for (let i = 0; i < 40; i++) {
      const side = Math.floor(rng.f(0, 4));
      const m = 60;
      let x, y;
      if (side === 0) { x = rng.f(m, this.w - m); y = m; }
      else if (side === 1) { x = this.w - m; y = rng.f(m, this.h - m); }
      else if (side === 2) { x = rng.f(m, this.w - m); y = this.h - m; }
      else { x = m; y = rng.f(m, this.h - m); }
      const d = Math.hypot(x - this.spawn.x, y - this.spawn.y);
      if (d > minDist) return { x, y };
    }
    return { x: 80, y: 80 };
  }
}

export function drawTerrainSlice(ctx, world, camX, camY, vw, vh) {
  const sx = clamp(camX, 0, Math.max(0, world.w - vw));
  const sy = clamp(camY, 0, Math.max(0, world.h - vh));
  ctx.drawImage(world.terrain, sx, sy, Math.min(vw, world.w), Math.min(vh, world.h), 0, 0, Math.min(vw, world.w), Math.min(vh, world.h));
  return { sx, sy };
}