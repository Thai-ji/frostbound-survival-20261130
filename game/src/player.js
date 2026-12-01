import { PLAYER, STAT, ITEMS, WORLD } from "./config.js";
import { clamp } from "./rng.js";

export class Player {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.vx = 0;
    this.vy = 0;
    this.radius = PLAYER.radius;
    this.maxHp = 100;
    this.hp = 100;
    this.hunger = 100;
    this.warmth = 100;
    this.stamina = 100;
    this.facing = 1;
    this.aim = 0;
    this.walk = 0;
    this.step = 0;
    this.attackT = 0;
    this.swing = 0;
    this.hurtT = 0;
    this.coldT = 0;
    this.eatT = 0;
    this.alive = true;
    this.sprinting = false;
    this.nearFire = 0;
    this.speedNow = 0;
    this.kills = 0;
  }

  key(game, code) {
    return game.input.down(code);
  }

  update(dt, game, frozen) {
    if (!this.alive) return;

    const k = game.input;
    let dx = 0, dy = 0;
    if (k.down("KeyA") || k.down("ArrowLeft")) dx -= 1;
    if (k.down("KeyD") || k.down("ArrowRight")) dx += 1;
    if (k.down("KeyW") || k.down("ArrowUp")) dy -= 1;
    if (k.down("KeyS") || k.down("ArrowDown")) dy += 1;
    const mag = Math.hypot(dx, dy);
    if (mag > 0) { dx /= mag; dy /= mag; }

    const wantSprint = (k.down("ShiftLeft") || k.down("ShiftRight")) && mag > 0;
    this.sprinting = wantSprint && this.stamina > 3;
    const speed = this.sprinting ? PLAYER.sprint : PLAYER.speed;
    this.speedNow = mag > 0 ? speed : 0;

    this.x += dx * speed * dt;
    this.y += dy * speed * dt;
    this.x = clamp(this.x, 40, WORLD.w - 40);
    this.y = clamp(this.y, 60, WORLD.h - 40);
    game.world.collideCircle(this, this.radius);

    if (dx !== 0) this.facing = dx > 0 ? 1 : -1;
    if (mag > 0) {
      this.walk += dt * (this.sprinting ? 13 : 9);
      this.step += dt * (this.sprinting ? 13 : 9);
    } else {
      this.walk += dt * 1.6;
    }

    const m = game.mouseWorld();
    this.aim = Math.atan2(m.y - this.y, m.x - this.x);

    this.attackT = Math.max(0, this.attackT - dt);
    this.swing = Math.max(0, this.swing - dt * 3.4);
    this.hurtT = Math.max(0, this.hurtT - dt * 2.6);
    this.coldT = Math.max(0, this.coldT - dt * 2);
    this.eatT = Math.max(0, this.eatT - dt * 2);

    if (frozen) return;

    // --- stamina -------------------------------------------------------
    if (this.sprinting) this.stamina -= STAT.sprintDrain * dt;
    else this.stamina += STAT.sprintRegen * dt;
    this.stamina = clamp(this.stamina, 0, 100);

    // --- hunger --------------------------------------------------------
    const hungerDrain = game.phase === "night" ? STAT.hungerDrainNight : STAT.hungerDrainDay;
    this.hunger = clamp(this.hunger - hungerDrain * dt, 0, 100);

    // --- warmth --------------------------------------------------------
    this.nearFire = game.world.warmthAt(this.x, this.y);
    if (this.nearFire > 0.2) {
      this.warmth = clamp(this.warmth + this.nearFire * dt, 0, 100);
    } else {
      const drain = game.phase === "night" ? STAT.warmthDrainNight : STAT.warmthDrainDay;
      this.warmth = clamp(this.warmth - drain * dt, 0, 100);
    }

    // --- health --------------------------------------------------------
    if (this.warmth <= 0) {
      this.hp -= STAT.coldDamage * dt;
      this.coldT = 1;
    } else if (this.warmth < 18) {
      this.hp -= STAT.coldDamage * 0.35 * dt;
      this.coldT = 0.7;
    }
    if (this.hunger <= 0) this.hp -= STAT.starveDamage * dt;

    if (this.hunger > 55 && this.warmth > 55 && this.hp < this.maxHp) {
      this.hp += STAT.hpRegen * dt;
    }
    this.hp = clamp(this.hp, 0, this.maxHp);
    if (this.hp <= 0 && this.alive) {
      this.alive = false;
      game.onPlayerDeath();
    }
  }

  hurt(amount, game) {
    if (!this.alive) return;
    this.hp = clamp(this.hp - amount, 0, this.maxHp);
    this.hurtT = 1;
    game.effects.shake(7, 0.28);
    game.effects.hurtFlash(0.55);
    if (this.hp <= 0) {
      this.alive = false;
      game.onPlayerDeath();
    }
  }

  eat(game) {
    const item = this.selectedItem;
    if (!item || item.kind !== "food") return false;
    if (this.hunger > 96) { game.toast("Not hungry yet"); return false; }
    if (game.inv.count(this.selected) <= 0) { game.toast("Nothing left to eat"); return false; }
    game.inv.take(this.selected, 1);
    this.hunger = clamp(this.hunger + item.hunger, 0, 100);
    this.hp = clamp(this.hp + 6, 0, this.maxHp);
    this.eatT = 1;
    game.audio.eat();
    game.effects.float(this.x, this.y - 46, `+${item.hunger} FOOD`, "#8fe6a8");
    return true;
  }

  attack(game) {
    if (!this.alive || this.attackT > 0) return;
    this.attackT = PLAYER.attackCd;
    this.swing = 1;
    this.stamina = clamp(this.stamina - PLAYER.hitStamina, 0, 100);

    const tool = ITEMS[this.selected];
    const reach = PLAYER.reach + (tool?.reach || 0);
    const dmg = PLAYER.dmg + (tool?.dmg || 0);

    let struck = false;
    for (const w of game.wolves) {
      if (!w.alive) continue;
      const d = Math.hypot(w.x - this.x, w.y - this.y);
      if (d > reach + w.radius) continue;
      const ang = Math.atan2(w.y - this.y, w.x - this.x);
      let diff = Math.abs(((ang - this.aim + Math.PI * 3) % (Math.PI * 2)) - Math.PI);
      if (diff > 1.25) continue;
      w.hurt(dmg, game, this);
      struck = true;
    }
    if (struck) {
      game.audio.hit();
      game.effects.shake(3.5, 0.14);
      return;
    }

    const node = game.world.nearestResource(this.x, this.y, reach + 6);
    if (node) {
      game.gather(node, this);
      return;
    }
    game.audio.swing();
  }
}