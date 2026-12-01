import { OBJECTIVES, HOTBAR, PACK, ITEMS, VIEW, BUILD } from "./config.js";
import { icon } from "./render/icons.js";

const VITALS = [
  { k: "hp", label: "HEALTH" },
  { k: "hunger", label: "HUNGER" },
  { k: "warmth", label: "WARMTH" },
  { k: "stamina", label: "STAMINA" },
];

const SHORTCOST = { wood: "wood", stone: "stone", kindling: "kind", campfireKit: "kit", hutKit: "kit", towerKit: "kit" };
const costTxt = (c) => Object.entries(c).map(([k, v]) => `${SHORTCOST[k] || k} ${v}`).join(" ");

export class HUD {
  constructor(game) {
    this.game = game;
    this.root = document.getElementById("hud");
    this.radarT = 0;
    this.lastGoal = "";
    this.build();
  }

  build() {
    this.root.innerHTML = `
      <div class="hud-tl">
        <div class="panel vitals">
          <div class="vtitle">VITALS</div>
          ${VITALS.map(
            (v) => `<div class="vital" data-k="${v.k}">
              <span class="vk">${v.label}</span>
              <div class="bar ${v.k}"><i style="width:100%"></i></div>
              <span class="vv">100</span>
            </div>`
          ).join("")}
        </div>
        <div class="panel objectives">
          <div class="obj-head"><span>OBJECTIVES</span><b class="goalcount">0/${OBJECTIVES.length}</b></div>
          ${OBJECTIVES.map(
            (o) => `<div class="obj" data-id="${o.id}"><span class="tick"></span><span class="otxt">${o.text}</span></div>`
          ).join("")}
        </div>
      </div>

      <div class="hud-tr">
        <div class="panel clock">
          <div class="ring" id="ring">
            <div class="ring-inner">
              <span class="rn">DAY</span>
              <span class="rnum">1</span>
              <span class="rsub">/ 5</span>
            </div>
          </div>
          <div class="clock-meta"><span class="phase">NIGHTFALL IN</span><span class="timer">2:30</span></div>
        </div>
      </div>

      <div class="hud-bl">
        <div class="panel inv">
          <div class="inv-head">PACK</div>
          <div class="inv-grid">
            ${PACK.map(
              (id) => `<div class="slot" data-id="${id}">${icon(id)}<span class="n">0</span></div>`
            ).join("")}
          </div>
        </div>
      </div>

      <div class="hud-bc">
        <div class="hotbar">
          ${HOTBAR.map(
            (id, i) => `<div class="hslot" data-i="${i}">
              ${icon(id)}<span class="k">${i + 1}</span><span class="n">0</span>
            </div>`
          ).join("")}
        </div>
      </div>

      <div class="hud-br">
        <div class="panel threat">
          <div class="threat-head">THREAT</div>
          <canvas class="radar" width="140" height="140"></canvas>
          <div class="threat-meta">
            <span class="wl">WOLVES <b>0</b></span>
            <span class="wd">-- m</span>
          </div>
        </div>
      </div>

      <div id="toast"></div>
      <div id="crosshair"></div>
      <div id="buildbar">
        ${BUILD.map(
          (b, i) => `<div class="bb" data-b="${i}">${icon(b.id)}<span class="nm">${b.name.toUpperCase()}</span><span class="cs">${costTxt(b.cost)}</span></div>`
        ).join("")}
      </div>
    `;

    this.ring = this.root.querySelector("#ring");
    this.rn = this.root.querySelector(".rn");
    this.rnum = this.root.querySelector(".rnum");
    this.phaseEl = this.root.querySelector(".phase");
    this.timerEl = this.root.querySelector(".timer");
    this.goalEl = this.root.querySelector(".goalcount");
    this.radar = this.root.querySelector(".radar");
    this.radarCtx = this.radar.getContext("2d");
    this.wolfEl = this.root.querySelector(".wl b");
    this.distEl = this.root.querySelector(".wd");
    this.cross = this.root.querySelector("#crosshair");
    this.toastEl = this.root.querySelector("#toast");
    this.vitalEls = {};
    for (const v of VITALS) {
      const row = this.root.querySelector(`.vital[data-k="${v.k}"]`);
      this.vitalEls[v.k] = { fill: row.querySelector("i"), val: row.querySelector(".vv"), bar: row.querySelector(".bar") };
    }
    this.packEls = {};
    for (const id of PACK) {
      const el = this.root.querySelector(`.slot[data-id="${id}"]`);
      this.packEls[id] = { el, n: el.querySelector(".n") };
    }
    this.hotEls = HOTBAR.map((id, i) => {
      const el = this.root.querySelector(`.hslot[data-i="${i}"]`);
      return { id, el, n: el.querySelector(".n") };
    });
    this.objEls = {};
    for (const o of OBJECTIVES) {
      this.objEls[o.id] = this.root.querySelector(`.obj[data-id="${o.id}"]`);
    }
    this.buildbar = this.root.querySelector("#buildbar");
    this.bbEls = BUILD.map((b, i) => this.buildbar.querySelector(`.bb[data-b="${i}"]`));
  }

  toast(msg, ms = 2200) {
    const d = document.createElement("div");
    d.className = "tst";
    d.textContent = msg;
    this.toastEl.appendChild(d);
    while (this.toastEl.children.length > 3) this.toastEl.removeChild(this.toastEl.firstChild);
    setTimeout(() => {
      d.style.transition = "opacity .4s";
      d.style.opacity = "0";
      setTimeout(() => d.remove(), 420);
    }, ms);
  }

  update(dt) {
    const g = this.game;
    const p = g.player;

    for (const v of VITALS) {
      const raw = p[v.k];
      const e = this.vitalEls[v.k];
      e.fill.style.width = Math.max(0, Math.min(100, raw)).toFixed(1) + "%";
      const rounded = Math.round(raw);
      if (e.val.textContent !== String(rounded)) e.val.textContent = rounded;
      e.bar.classList.toggle("low", raw < 25);
    }

    // clock
    const phaseLen = g.phase === "day" ? g.dayLen : g.nightLen;
    const frac = Math.max(0, Math.min(1, g.phaseT / phaseLen));
    const col = g.phase === "day" ? "#ffb45c" : "#6fa8ff";
    const deg = (frac * 360).toFixed(1);
    this.ring.style.background =
      `conic-gradient(from -90deg, ${col} 0deg ${deg}deg, rgba(255,255,255,0.085) ${deg}deg 360deg)`;
    this.ring.style.boxShadow =
      g.phase === "day"
        ? "0 0 24px rgba(255,154,60,.25), inset 0 0 20px rgba(0,0,0,.6)"
        : "0 0 26px rgba(111,168,255,.28), inset 0 0 20px rgba(0,0,0,.6)";
    if (this.rn.textContent !== (g.phase === "day" ? "DAY" : "NIGHT")) {
      this.rn.textContent = g.phase === "day" ? "DAY" : "NIGHT";
    }
    if (this.rnum.textContent !== String(g.night)) this.rnum.textContent = g.night;
    const label = g.phase === "day" ? "NIGHTFALL IN" : "FIRST LIGHT IN";
    if (this.phaseEl.textContent !== label) this.phaseEl.textContent = label;
    this.phaseEl.classList.toggle("night", g.phase === "night");
    const left = Math.max(0, phaseLen - g.phaseT);
    const mm = Math.floor(left / 60);
    const ss = Math.floor(left % 60);
    const tstr = `${mm}:${String(ss).padStart(2, "0")}`;
    if (this.timerEl.textContent !== tstr) this.timerEl.textContent = tstr;

    // objectives
    const done = g.goalState;
    let count = 0;
    for (let i = 0; i < OBJECTIVES.length; i++) {
      const o = OBJECTIVES[i];
      if (done[i]) count++;
      const el = this.objEls[o.id];
      const has = el.classList.contains("done");
      if (done[i] !== has) el.classList.toggle("done", done[i]);
    }
    const gs = `${count}/${OBJECTIVES.length}`;
    if (this.goalEl.textContent !== gs) this.goalEl.textContent = gs;

    // pack
    for (const id of PACK) {
      const n = g.inv.count(id);
      const e = this.packEls[id];
      if (e.n.textContent !== String(n)) e.n.textContent = n;
      e.el.classList.toggle("has", n > 0);
      e.el.classList.toggle("empty", n <= 0);
    }

    // hotbar
    for (let i = 0; i < this.hotEls.length; i++) {
      const h = this.hotEls[i];
      const n = g.inv.count(h.id);
      if (h.n.textContent !== String(n)) h.n.textContent = n;
      h.el.classList.toggle("sel", g.inv.sel === i);
      h.el.classList.toggle("owned", n > 0);
    }

    // threat
    let alive = 0, nearest = Infinity;
    for (const w of g.wolves) {
      if (!w.alive) continue;
      alive++;
      const d = Math.hypot(w.x - p.x, w.y - p.y);
      if (d < nearest) nearest = d;
    }
    if (this.wolfEl.textContent !== String(alive)) this.wolfEl.textContent = alive;
    const dstr = nearest === Infinity ? "-- m" : `${Math.round(nearest / 10)} m`;
    if (this.distEl.textContent !== dstr) this.distEl.textContent = dstr;
    this.wolfEl.classList.toggle("calm", alive === 0);

    this.radarT += dt;
    if (this.radarT > 0.05) {
      this.radarT = 0;
      this.drawRadar();
    }

    // build bar replaces the hotbar while a blueprint is out
    const placing = g.build.active;
    this.buildbar.classList.toggle("on", placing);
    document.getElementById("stage").classList.toggle("build-mode", placing);
    if (placing) {
      for (let i = 0; i < this.bbEls.length; i++) {
        this.bbEls[i].classList.toggle("sel", g.build.index === i);
        this.bbEls[i].classList.toggle("no", !g.inv.can(BUILD[i].cost));
      }
    }

    // crosshair follows the pointer
    const m = g.input.mouse;
    this.cross.style.left = m.x + "px";
    this.cross.style.top = m.y + "px";
    this.cross.classList.toggle("on", g.state === "playing" && !g.panels.open);
  }

  drawRadar() {
    const g = this.game;
    const c = this.radarCtx;
    const W = this.radar.width, H = this.radar.height;
    const cx = W / 2, cy = H / 2, R = W / 2 - 6;
    c.clearRect(0, 0, W, H);

    c.save();
    c.beginPath();
    c.arc(cx, cy, R, 0, Math.PI * 2);
    c.clip();

    // grid
    c.strokeStyle = "rgba(143,214,255,0.13)";
    c.lineWidth = 1;
    for (let i = 1; i <= 3; i++) {
      c.beginPath();
      c.arc(cx, cy, (R * i) / 3, 0, Math.PI * 2);
      c.stroke();
    }
    c.beginPath();
    c.moveTo(cx - R, cy); c.lineTo(cx + R, cy);
    c.moveTo(cx, cy - R); c.lineTo(cx, cy + R);
    c.stroke();

    // sweep
    const a0 = (performance.now() / 1400) % (Math.PI * 2);
    const sg = c.createConicGradient ? c.createConicGradient(a0, cx, cy) : null;
    c.strokeStyle = "rgba(143,214,255,0.5)";
    c.lineWidth = 1.6;
    c.beginPath();
    c.moveTo(cx, cy);
    c.lineTo(cx + Math.cos(a0) * R, cy + Math.sin(a0) * R);
    c.stroke();

    const p = g.player;
    const range = 900;
    // fires
    for (const b of g.world.buildings) {
      if (!b.alive || !b.def.light) continue;
      const dx = b.x - p.x, dy = b.y - p.y;
      const d = Math.hypot(dx, dy);
      if (d > range) continue;
      const k = d / range;
      c.fillStyle = "rgba(255,154,60,0.85)";
      c.beginPath();
      c.arc(cx + (dx / range) * R, cy + (dy / range) * R, 2.4, 0, Math.PI * 2);
      c.fill();
    }
    // wolves
    for (const w of g.wolves) {
      if (!w.alive) continue;
      const dx = w.x - p.x, dy = w.y - p.y;
      const d = Math.hypot(dx, dy);
      if (d > range) continue;
      c.fillStyle = w.elite ? "#8fe6ff" : "rgba(224,82,82,0.95)";
      c.beginPath();
      c.arc(cx + (dx / range) * R, cy + (dy / range) * R, w.elite ? 3.6 : 2.6, 0, Math.PI * 2);
      c.fill();
    }

    // player
    c.fillStyle = "#eaf6ff";
    c.beginPath();
    c.arc(cx, cy, 2.8, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = "rgba(143,214,255,0.55)";
    c.lineWidth = 1.2;
    c.beginPath();
    c.arc(cx, cy, 7, 0, Math.PI * 2);
    c.stroke();

    c.restore();
  }
}