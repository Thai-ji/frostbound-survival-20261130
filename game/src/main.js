import { VIEW, WORLD, PHASE, PLAYER, OBJECTIVES, ITEMS, RES, CAM } from "./config.js";
import { RNG, clamp, lerp } from "./rng.js";
import { World } from "./world.js";
import { Player } from "./player.js";
import { Inventory } from "./inventory.js";
import { BuildSystem } from "./build.js";
import { spawnNightWolves, spawnDayWolves, retreatAll } from "./entities.js";
import { Effects } from "./render/effects.js";
import { drawScene, drawNight, drawBuilding } from "./render/world-render.js";
import { HUD } from "./hud.js";
import { Panels } from "./panels.js";
import { Screens } from "./screens.js";
import { Input } from "./input.js";
import { AudioSys } from "./audio.js";
import { applyShot } from "./shots.js";

class Game {
  constructor() {
    this.canvas = document.getElementById("game");
    this.ctx = this.canvas.getContext("2d");
    this.dpr = Math.min(2, window.devicePixelRatio || 1);
    this.canvas.width = VIEW.w * this.dpr;
    this.canvas.height = VIEW.h * this.dpr;
    this.canvas.style.width = VIEW.w + "px";
    this.canvas.style.height = VIEW.h + "px";

    this.darkCanvas = document.createElement("canvas");
    this.darkCanvas.width = VIEW.w;
    this.darkCanvas.height = VIEW.h;
    this.darkCtx = this.darkCanvas.getContext("2d");

    // fine grain drawn into the night overlay: smooth dark gradients band badly
    this.noiseCanvas = document.createElement("canvas");
    this.noiseCanvas.width = 160;
    this.noiseCanvas.height = 160;
    const nc = this.noiseCanvas.getContext("2d");
    const ni = nc.createImageData(160, 160);
    for (let i = 0; i < ni.data.length; i += 4) {
      ni.data[i] = ni.data[i + 1] = ni.data[i + 2] = 196;
      ni.data[i + 3] = (Math.random() * 255) | 0;
    }
    nc.putImageData(ni, 0, 0);

    const params = new URLSearchParams(location.search);
    this.seed = parseInt(params.get("seed") || "7", 10) || 7;
    this.shot = params.get("shot");
    this.rng = new RNG(this.seed * 7919 + 13);

    this.time = 0;
    this.last = 0;
    this.state = "title";
    this.phase = "day";
    this.night = 1;
    this.phaseT = 138;
    this.dayLen = PHASE.day;
    this.nightLen = PHASE.night;
    this.camX = 0;
    this.camY = 0;
    this.frozen = false;
    this.fireSurvived = false;
    this.light = { darkness: 0, lights: [] };

    this.stats = { gathered: 0, built: 0, kills: 0, nights: 0, crafted: new Set(), score: 0 };
    this.goalState = OBJECTIVES.map(() => false);

    this.audio = new AudioSys();
    this.world = new World(this.seed);
    this.player = new Player(PLAYER.start.x, PLAYER.start.y);
    this.inv = new Inventory();
    this.effects = new Effects(this.seed);
    this.build = new BuildSystem(this);
    this.wolves = [];

    this.input = new Input(this, this.canvas);
    this.hud = new HUD(this);
    this.panels = new Panels(this);
    this.screens = new Screens(this);

    this.snapCameraToPlayer();
    this.resize();
    window.addEventListener("resize", () => this.resize());

    if (this.shot) {
      applyShot(this, this.shot);
    } else {
      this.screens.show("title");
    }

    this.updateLight();
    this._loop = this.loop.bind(this);
    requestAnimationFrame(this._loop);
  }

  // ------------------------------------------------------------- lifecycle
  resize() {
    const stage = document.getElementById("stage");
    const s = Math.min(window.innerWidth / VIEW.w, window.innerHeight / VIEW.h);
    stage.style.transform = `translate(-50%,-50%) scale(${s})`;
  }

  snapCameraToPlayer() {
    this.camX = clamp(this.player.x - VIEW.w / 2, 0, this.world.w - VIEW.w);
    this.camY = clamp(this.player.y - VIEW.h / 2, 0, this.world.h - VIEW.h);
  }

  playerTool() {
    const id = this.inv.selected;
    return ITEMS[id] && ITEMS[id].kind === "tool" ? id : null;
  }

  mouseWorld() {
    return { x: this.input.mouse.x + this.camX, y: this.input.mouse.y + this.camY };
  }

  toast(msg, ms) {
    this.hud.toast(msg, ms);
  }

  startRun() {
    this.audio.resume();
    this.screens.hide();
    this.panels.close();
    this.build.close();
    this.wolves.length = 0;
    this.world = new World(this.seed);
    this.player = new Player(PLAYER.start.x, PLAYER.start.y);
    this.inv = new Inventory();
    this.effects = new Effects(this.seed);
    this.build = new BuildSystem(this);
    this.stats = { gathered: 0, built: 0, kills: 0, nights: 0, crafted: new Set(), score: 0 };
    this.goalState = OBJECTIVES.map(() => false);
    this.fireSurvived = false;
    this.phase = "day";
    this.night = 1;
    this.phaseT = 0;
    this.state = "playing";
    this.snapCameraToPlayer();
    spawnDayWolves(this, 4);
    this.updateLight();
    this.toast("NIGHTFALL IN 2:30", 2600);
  }

  togglePause() {
    if (this.state === "playing") {
      this.state = "paused";
      this.screens.show("pause");
    } else if (this.state === "paused") {
      this.resume();
    }
  }

  resume() {
    this.state = "playing";
    this.screens.hide();
  }

  // ------------------------------------------------------------- phase flow
  beginNight() {
    this.phase = "night";
    this.phaseT = 0;
    spawnNightWolves(this, this.night);
    this.audio.howl();
    this.toast(`NIGHT ${this.night} — THEY ARE COMING`, 3200);
    this.effects.hurtFlash(0.18);
  }

  endNight() {
    this.stats.nights = this.night;
    if (this.world.buildings.some((b) => b.alive && b.def.id === "campfire")) this.fireSurvived = true;
    this.audio.phase();
    retreatAll(this);
    if (this.night >= PHASE.nights) {
      this.win();
      return;
    }
    this.night++;
    this.phase = "day";
    this.phaseT = 0;
    this.wolves.length = 0;
    spawnDayWolves(this, 4);
    this.toast(`DAWN — NIGHT ${this.night - 1} SURVIVED`, 3000);
  }

  win() {
    this.state = "result";
    this.stats.nights = PHASE.nights;
    this.goalState[6] = true;
    this.updateScore();
    this.audio.victory();
    this.screens.show("result", { nights: PHASE.nights });
  }

  onPlayerDeath() {
    if (this.state === "dead" || this.state === "result") return;
    this.state = "dead";
    this.updateScore();
    this.audio.death();
    this.effects.hurtFlash(1);
    this.screens.show("dead", { nights: this.stats.nights });
  }

  // ------------------------------------------------------------- gameplay
  gather(node, player) {
    if (this.frozen) return;
    const def = RES[node.type];
    if (!def) return;
    node.hp -= 1;
    node.hitT = 0.3;

    const tool = ITEMS[this.inv.selected] || {};
    const mult = node.type === "tree" ? tool.wood || 1 : node.type === "rock" ? tool.stone || 1 : 1;
    const gain = 1;
    this.inv.add(def.item, gain);
    this.stats.gathered += gain;
    this.effects.float(node.x + (Math.random() - 0.5) * 14, node.y - node.r - 18,
      `+${gain} ${ITEMS[def.item].name}`, "#dcecff", 11);

    if (node.type === "rock") {
      this.audio.mine();
      this.effects.spark(node.x, node.y - node.r, 6, "#cfe0ee");
    } else if (node.type === "berry") {
      this.audio.pickup();
      this.effects.spark(node.x, node.y - 16, 5, "#e0586a");
    } else {
      this.audio.chop();
      this.effects.spark(node.x, node.y - node.r, 5, "#c8a274");
    }

    if (node.hp <= 0) {
      const bonus = Math.max(1, Math.round(this.rng.f(def.min, def.max) * (mult > 1 ? 1.25 : 1)));
      this.inv.add(def.item, bonus);
      this.stats.gathered += bonus;
      this.effects.float(node.x, node.y - node.r - 36, `+${bonus}`, "#8fd6ff", 13);
      this.effects.burst(node.x, node.y - node.r * 0.6, 12, node.type === "rock" ? "#cfe0ee" : "#c8a274");
      node.alive = false;
      if (def.respawn) node.respawn = def.respawn;
    }
  }

  craft(recipe) {
    if (!this.inv.can(recipe.cost)) return false;
    this.inv.pay(recipe.cost);
    this.inv.add(recipe.out, recipe.n);
    this.stats.crafted.add(recipe.out);
    this.audio.build();
    this.toast(`CRAFTED ${recipe.name.toUpperCase()}`, 1800);
    this.effects.float(this.player.x, this.player.y - 84, recipe.name.toUpperCase(), "#8fd6ff", 12);
    this.effects.ring(this.player.x, this.player.y, 12, 56, 0.45);
    this.updateScore();
    return true;
  }

  onBuilt(b) {
    this.stats.built++;
    this.updateScore();
  }

  onWolfKilled(w) {
    this.stats.kills += w.elite ? 3 : 1;
    this.updateScore();
  }

  computeScore() {
    const s = this.stats;
    return Math.round(s.nights * 500 + s.built * 120 + s.kills * 60 + s.gathered * 2 + s.crafted.size * 80);
  }

  updateScore() {
    this.stats.score = this.computeScore();
  }

  updateGoals() {
    const g = this.goalState;
    g[0] = this.stats.nights >= 1;
    g[1] = this.stats.built >= 3;
    g[2] = this.stats.crafted.size >= 4;
    g[3] = this.stats.kills >= 10;
    g[4] = this.stats.gathered >= 40;
    g[5] = this.fireSurvived;
    g[6] = this.state === "result";
  }

  onPrimaryDown() {
    this.audio.resume();
    if (this.state !== "playing") return;
    if (this.panels.open) return;
    if (this.build.active) {
      this.build.place();
      return;
    }
    this.player.attack(this);
  }

  onSecondaryDown() {
    if (this.state !== "playing" || this.panels.open) return;
    this.player.eat(this);
  }

  // ------------------------------------------------------------- update
  advancePhase(dt) {
    this.phaseT += dt;
    const len = this.phase === "day" ? this.dayLen : this.nightLen;
    if (this.phaseT >= len) {
      this.phaseT = 0;
      if (this.phase === "day") this.beginNight();
      else this.endNight();
    }
  }

  updateCamera(dt) {
    const tx = clamp(this.player.x - VIEW.w / 2, 0, this.world.w - VIEW.w);
    const ty = clamp(this.player.y - VIEW.h / 2, 0, this.world.h - VIEW.h);
    const k = Math.min(1, dt * CAM.lerp);
    this.camX = lerp(this.camX, tx, k);
    this.camY = lerp(this.camY, ty, k);
  }

  updateLight() {
    const t = clamp(this.phaseT / (this.phase === "day" ? this.dayLen : this.nightLen), 0, 1);
    let darkness = 0;
    if (this.phase === "night") darkness = 0.74 + Math.sin(t * Math.PI) * 0.1;
    else darkness = t > 0.78 ? ((t - 0.78) / 0.22) * 0.5 : 0;
    this.light.darkness = darkness;
    this.light.dusk = this.phase === "day" ? Math.max(0, (t - 0.72) / 0.28) * 0.5 : 0;

    const lights = [];
    lights.push({ x: this.player.x, y: this.player.y - 26, r: 128, kind: "player", t: this.time });
    if (this.playerTool() === "torch") {
      lights.push({ x: this.player.x, y: this.player.y - 46, r: 205, kind: "torch", t: this.time });
    }
    for (const L of this.world.lightsAt()) lights.push(L);
    this.light.lights = lights;
  }

  update(dt) {
    this.time += dt;

    if (this.state === "title") {
      this.effects.update(dt);
      this.updateLight();
      return;
    }
    if (this.state !== "playing") {
      this.effects.update(dt);
      return;
    }

    if (!this.frozen) this.advancePhase(dt);

    this.player.update(dt, this, this.frozen);
    this.world.update(dt);
    this.build.update();
    for (const w of this.wolves) w.update(dt, this, this.frozen);
    this.wolves = this.wolves.filter((w) => w.alive);
    this.effects.update(dt);

    if (this.input.mouse.down && !this.panels.open && !this.build.active) {
      this.player.attack(this);
    }

    if (this.shot === "day") {
      const t = this.time;
      this.player.walk += dt * 9;
      this.player.swing = 0.98;
      let near = null;
      let nd = 1e9;
      for (const n of this.world.resources) {
        if (!n.alive || n.type !== "tree") continue;
        const d = Math.abs(n.x - this.player.x) + Math.abs(n.y - this.player.y);
        if (d < nd) {
          nd = d;
          near = n;
        }
      }
      if (near && nd < 220) {
        near.hitT = 0.8;
        this.dayChip = (this.dayChip || 0) + dt;
        if (this.dayChip > 0.5) {
          this.dayChip = 0;
          this.effects.spark(near.x - 8, near.y - 34, 6, "#c8a274");
          this.effects.float(near.x + 38, near.y - 126, "+1 WOOD", "#e8f4ff", 13);
        }
      }
    }

    if (!this.frozen) this.updateCamera(dt);
    this.updateLight();
    if (!this.frozen) this.updateGoals();
  }

  // ------------------------------------------------------------- render
  drawGhost(ctx) {
    const gh = this.build.ghost;
    const def = gh.def;
    if (!def) return;
    ctx.save();
    ctx.globalAlpha = 0.8;
    ctx.fillStyle = gh.valid ? "rgba(95,214,160,0.22)" : "rgba(224,82,82,0.22)";
    ctx.beginPath();
    ctx.ellipse(gh.x, gh.y, def.w / 2 + 10, def.h / 2 + 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = gh.valid ? "#5fd6a0" : "#e05252";
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 5]);
    ctx.beginPath();
    ctx.ellipse(gh.x, gh.y, def.w / 2 + 10, def.h / 2 + 8, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.globalAlpha = 0.5;
    drawBuilding(ctx, { def, x: gh.x, y: gh.y, hp: 1, maxHp: 1, t: this.time, alive: true }, this.time);
    ctx.restore();

    if (def.light) {
      ctx.save();
      ctx.strokeStyle = "rgba(143,214,255,0.35)";
      ctx.setLineDash([4, 8]);
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(gh.x, gh.y, def.light, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  render() {
    const ctx = this.ctx;
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.clearRect(0, 0, VIEW.w, VIEW.h);

    const shake = this.effects.shakeAmt;
    const ox = this.camX + (shake ? (Math.random() - 0.5) * shake : 0);
    const oy = this.camY + (shake ? (Math.random() - 0.5) * shake : 0);

    const sx = clamp(ox, 0, Math.max(0, this.world.w - VIEW.w));
    const sy = clamp(oy, 0, Math.max(0, this.world.h - VIEW.h));
    ctx.drawImage(this.world.terrain, sx, sy, VIEW.w, VIEW.h, 0, 0, VIEW.w, VIEW.h);

    ctx.save();
    ctx.translate(-ox, -oy);
    this.effects.drawGround(ctx);
    drawScene(ctx, this, ox, oy, this.time);
    this.effects.drawParticles(ctx);
    this.effects.drawTexts(ctx);
    if (this.build.active) this.drawGhost(ctx);
    ctx.restore();

    const cx = this.camX, cy = this.camY;
    this.camX = ox;
    this.camY = oy;
    drawNight(ctx, this);
    this.camX = cx;
    this.camY = cy;

    this.effects.drawSnow(ctx, this.phase === "night" ? 1 : 0.72);

    const frost = clamp((42 - this.player.warmth) / 42, 0, 1) * 0.9;
    this.effects.drawScreenFx(ctx, { frost });

    if (this.build.active) this.drawBuildHint();
  }

  drawBuildHint() {
    let el = document.getElementById("buildhint");
    if (!el) {
      el = document.createElement("div");
      el.id = "buildhint";
      el.className = "ghosthint";
      document.getElementById("stage").appendChild(el);
    }
    const def = this.build.def;
    el.textContent = `PLACING ${def.name.toUpperCase()}   ·   LMB CONFIRM   ·   ESC CANCEL   ·   R NEXT`;
  }

  loop(ts) {
    const t = ts / 1000;
    let dt = this.last ? t - this.last : 0.016;
    this.last = t;
    dt = Math.min(dt, 0.05);
    this.update(dt);
    this.render();
    this.hud.update(dt);
    requestAnimationFrame(this._loop);
  }
}

window.__frostbound = new Game();
