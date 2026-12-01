import { VIEW } from "../config.js";
import { rgba } from "../palette.js";

// Particles, floating numbers, screen shake and the weather. Snow is drawn in
// screen space so it always reads as "in front of the camera".

export class Effects {
  constructor(seed = 1) {
    this.parts = [];
    this.texts = [];
    this.rings = [];
    this.snow = [];
    this.shakeAmt = 0;
    this.shakeT = 0;
    this.flash = 0;
    this.frost = 0;
    this.seed = seed;
    this.initSnow();
  }

  initSnow() {
    this.snow.length = 0;
    for (let i = 0; i < 240; i++) {
      this.snow.push({
        x: Math.random() * VIEW.w,
        y: Math.random() * VIEW.h,
        z: Math.random() * 0.85 + 0.15,
        vx: -22 - Math.random() * 34,
        vy: 26 + Math.random() * 58,
        r: 0.7 + Math.random() * 2.2,
        a: 0.25 + Math.random() * 0.55,
        ph: Math.random() * 6.28,
      });
    }
  }

  shake(amount, time = 0.2) {
    this.shakeAmt = Math.max(this.shakeAmt, amount);
    this.shakeT = Math.max(this.shakeT, time);
  }

  hurtFlash(a) {
    this.flash = Math.max(this.flash, a);
  }

  float(x, y, text, color = "#ffffff", size = 12) {
    this.texts.push({ x, y, text, color, size, life: 1.05, max: 1.05, vy: -34, vx: (Math.random() - 0.5) * 12 });
  }

  spark(x, y, n = 6, color = "#ffe6b0") {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 40 + Math.random() * 150;
      this.parts.push({
        x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 30,
        life: 0.35 + Math.random() * 0.4, max: 0.75,
        r: 1 + Math.random() * 2.2, color, g: 420,
      });
    }
  }

  burst(x, y, n = 14, color = "#cfe0ee") {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 30 + Math.random() * 190;
      this.parts.push({
        x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 40,
        life: 0.5 + Math.random() * 0.7, max: 1.2,
        r: 1.4 + Math.random() * 3, color, g: 260,
      });
    }
  }

  ring(x, y, r0, r1, dur, color = "rgba(143,214,255,0.8)") {
    this.rings.push({ x, y, r0, r1, t: 0, dur, color });
  }

  update(dt) {
    for (let i = this.parts.length - 1; i >= 0; i--) {
      const p = this.parts[i];
      p.life -= dt;
      if (p.life <= 0) { this.parts.splice(i, 1); continue; }
      p.vy += p.g * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.985;
    }
    for (let i = this.texts.length - 1; i >= 0; i--) {
      const t = this.texts[i];
      t.life -= dt;
      if (t.life <= 0) { this.texts.splice(i, 1); continue; }
      t.y += t.vy * dt;
      t.x += t.vx * dt;
      t.vy *= 0.94;
    }
    for (let i = this.rings.length - 1; i >= 0; i--) {
      const r = this.rings[i];
      r.t += dt;
      if (r.t >= r.dur) this.rings.splice(i, 1);
    }

    if (this.shakeT > 0) {
      this.shakeT -= dt;
      if (this.shakeT <= 0) this.shakeAmt = 0;
    }
    this.flash = Math.max(0, this.flash - dt * 1.6);

    // weather
    for (const s of this.snow) {
      s.ph += dt * 2;
      s.x += (s.vx + Math.sin(s.ph) * 16) * dt;
      s.y += s.vy * dt;
      if (s.y > VIEW.h + 8) { s.y = -8; s.x = Math.random() * VIEW.w; }
      if (s.x < -8) { s.x = VIEW.w + 8; s.y = Math.random() * VIEW.h; }
    }
  }

  drawGround(ctx) {
    for (const r of this.rings) {
      const k = r.t / r.dur;
      const rad = r.r0 + (r.r1 - r.r0) * k;
      ctx.save();
      ctx.globalAlpha = (1 - k) * 0.85;
      ctx.strokeStyle = r.color;
      ctx.lineWidth = 2.4 * (1 - k) + 0.6;
      ctx.beginPath();
      ctx.ellipse(r.x, r.y, rad, rad * 0.5, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  drawParticles(ctx) {
    for (const p of this.parts) {
      const k = Math.max(0, p.life / p.max);
      ctx.globalAlpha = k;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r * (0.4 + k * 0.8), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  drawTexts(ctx) {
    ctx.save();
    ctx.textAlign = "center";
    for (const t of this.texts) {
      const k = Math.max(0, t.life / t.max);
      const pop = 1 + (1 - k) * 0.25;
      ctx.globalAlpha = Math.min(1, k * 1.6);
      ctx.font = `800 ${Math.round(t.size * pop)}px "Segoe UI", Inter, sans-serif`;
      ctx.lineWidth = 3;
      ctx.strokeStyle = "rgba(3,10,20,0.85)";
      ctx.strokeText(t.text, t.x, t.y);
      ctx.fillStyle = t.color;
      ctx.fillText(t.text, t.x, t.y);
    }
    ctx.restore();
    ctx.globalAlpha = 1;
  }

  drawSnow(ctx, density = 1) {
    ctx.save();
    ctx.globalCompositeOperation = "source-over";
    for (const s of this.snow) {
      ctx.globalAlpha = s.a * density;
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    ctx.globalAlpha = 1;
  }

  drawScreenFx(ctx, opts = {}) {
    // red hurt vignette
    if (this.flash > 0.01) {
      const g = ctx.createRadialGradient(VIEW.w / 2, VIEW.h / 2, VIEW.h * 0.28,
        VIEW.w / 2, VIEW.h / 2, VIEW.h * 0.78);
      g.addColorStop(0, "rgba(180,20,30,0)");
      g.addColorStop(0.65, `rgba(180,20,30,${this.flash * 0.28})`);
      g.addColorStop(1, `rgba(150,10,20,${this.flash * 0.62})`);
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, VIEW.w, VIEW.h);
    }
    // frost creeping in when the player is freezing
    if (opts.frost > 0.02) {
      const g = ctx.createRadialGradient(VIEW.w / 2, VIEW.h / 2, VIEW.h * 0.2,
        VIEW.w / 2, VIEW.h / 2, VIEW.h * 0.72);
      g.addColorStop(0, "rgba(200,235,255,0)");
      g.addColorStop(1, `rgba(205,238,255,${opts.frost * 0.5})`);
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, VIEW.w, VIEW.h);
    }
    // permanent corner vignette
    const vg = ctx.createRadialGradient(VIEW.w / 2, VIEW.h / 2, VIEW.h * 0.34,
      VIEW.w / 2, VIEW.h / 2, VIEW.h * 0.86);
    vg.addColorStop(0, "rgba(0,0,0,0)");
    vg.addColorStop(1, "rgba(2,8,16,0.55)");
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  }
}