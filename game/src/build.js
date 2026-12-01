import { BUILD, WORLD } from "./config.js";

// Ghost-preview placement. The player picks a blueprint, a snapped ghost
// follows the cursor, and a click commits it if the ground is clear.

export class BuildSystem {
  constructor(game) {
    this.game = game;
    this.active = false;
    this.index = 0;
    this.ghost = { x: 0, y: 0, valid: false, def: BUILD[0] };
    this.snap = 20;
    this.flash = 0;
  }

  get def() {
    return BUILD[this.index] || BUILD[0];
  }

  open(index = this.index) {
    this.index = Math.max(0, Math.min(BUILD.length - 1, index));
    this.active = true;
    this.update();
  }

  close() {
    this.active = false;
  }

  toggle(index) {
    if (this.active && (index === undefined || index === this.index)) this.close();
    else this.open(index);
  }

  update() {
    if (!this.active) return;
    const m = this.game.mouseWorld();
    const def = this.def;
    this.ghost.def = def;
    this.ghost.x = Math.round(m.x / this.snap) * this.snap;
    this.ghost.y = Math.round(m.y / this.snap) * this.snap;
    this.ghost.valid = this.canPlace(def, this.ghost.x, this.ghost.y);
    if (this.flash > 0) this.flash -= 0.05;
  }

  canPlace(def, x, y) {
    if (!def) return false;
    if (!this.game.inv.can(def.cost)) return false;
    if (x < 70 || y < 110 || x > WORLD.w - 70 || y > WORLD.h - 50) return false;

    const p = this.game.player;
    const d = Math.hypot(x - p.x, y - p.y);
    if (d > 240) return false;
    if (d < 26) return false;

    for (const b of this.game.world.buildings) {
      if (!b.alive) continue;
      if (Math.abs(b.x - x) < (b.def.w + def.w) / 2 - 8 &&
          Math.abs(b.y - y) < (b.def.h + def.h) / 2 - 6) return false;
    }

    for (const n of this.game.world.resources) {
      if (!n.alive) continue;
      if (Math.hypot(n.x - x, n.y - y) < n.r + Math.max(def.w, def.h) / 2) return false;
    }
    return true;
  }

  place() {
    if (!this.active) return false;
    // Re-read the cursor: the click that lands here arrives before the next frame's
    // update(), so the ghost from last frame can be a frame behind the actual click.
    this.update();
    const def = this.def;
    const { x, y } = this.ghost;
    if (!this.canPlace(def, x, y)) {
      this.flash = 1;
      this.game.audio.deny();
      this.game.toast("Can't build there");
      return false;
    }
    this.game.inv.pay(def.cost);
    const b = this.game.world.addBuilding(def, x, y);
    this.game.onBuilt(b);
    this.game.audio.build();
    this.game.effects.ring(x, y, 26, 90, 0.55);
    this.game.effects.float(x, y - 40, def.name.toUpperCase(), "#8fd6ff");
    if (!this.game.inv.can(def.cost)) this.close();
    return true;
  }
}