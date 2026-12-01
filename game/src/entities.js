import { WOLF, WORLD } from "./config.js";
import { clamp } from "./rng.js";

let uid = 1;

// Wolves are the only hostile thing out here. By day they keep their distance;
// by night they close in as a pack, circle, and lunge one at a time.

export class Wolf {
  constructor(x, y, elite, rng) {
    const cfg = elite ? WOLF.elite : WOLF;
    this.id = uid++;
    this.x = x;
    this.y = y;
    this.elite = !!elite;
    this.radius = cfg.radius;
    this.maxHp = cfg.hp;
    this.hp = cfg.hp;
    this.dmg = cfg.dmg;
    this.speed = cfg.speed;
    this.chargeSpeed = cfg.charge;
    this.cd = cfg.attackCd;
    this.alive = true;
    this.state = "wander";
    this.t = rng.f(0, 50);
    this.attackT = 0;
    this.hurtT = 0;
    this.lungeT = 0;
    this.barT = 0;
    this.spawnT = 1.4;
    this.leg = rng.f(0, 10);
    this.face = rng.chance(0.5) ? 1 : -1;
    this.orbit = rng.chance(0.5) ? 1 : -1;
    this.knockX = 0;
    this.knockY = 0;
    this.flee = false;
    this.wanderA = rng.f(0, Math.PI * 2);
    this.think = 0;
    this.speedNow = 0;
    this.breath = rng.f(0, 6);
    this.deadT = 0;
    this.attackWind = 0;
  }

  hurt(dmg, game, from) {
    if (!this.alive) return;
    this.hp -= dmg;
    this.hurtT = 1;
    this.barT = 2.4;
    this.spawnT = 0;
    const ang = Math.atan2(this.y - from.y, this.x - from.x);
    this.knockX += Math.cos(ang) * 210;
    this.knockY += Math.sin(ang) * 210;
    game.effects.float(this.x + (Math.random() - 0.5) * 12, this.y - 42, `-${dmg}`, "#ffd08a");
    game.effects.spark(this.x, this.y - 12, 9);
    if (this.hp <= 0) this.die(game);
  }

  die(game) {
    this.alive = false;
    game.onWolfKilled(this);
    game.effects.burst(this.x, this.y - 10, this.elite ? 26 : 16, this.elite ? "#8fe6ff" : "#cfe0ee");
    game.effects.ring(this.x, this.y, 10, this.elite ? 120 : 70, 0.5);
    game.audio.wolfDie(this.elite);
  }

  update(dt, game, frozen) {
    if (!this.alive) return;
    this.t += dt;
    this.breath += dt;
    this.attackT = Math.max(0, this.attackT - dt);
    this.hurtT = Math.max(0, this.hurtT - dt * 2.6);
    this.lungeT = Math.max(0, this.lungeT - dt * 3.4);
    this.barT = Math.max(0, this.barT - dt);
    this.spawnT = Math.max(0, this.spawnT - dt);
    this.think -= dt;

    if (frozen) {
      this.speedNow = 0;
      return;
    }

    const p = game.player;
    let dx = p.x - this.x;
    let dy = p.y - this.y;
    const dist = Math.hypot(dx, dy) || 1;
    const night = game.phase === "night";
    let tx = 0, ty = 0, speed = this.speed;

    if (this.flee) {
      this.state = "flee";
      tx = -dx / dist;
      ty = -dy / dist;
      speed = this.chargeSpeed;
      if (dist > 950) { this.alive = false; return; }
    } else if (night && p.alive) {
      if (dist > 250) {
        this.state = "stalk";
        tx = dx / dist;
        ty = dy / dist;
        speed = this.speed;
      } else if (dist > 82) {
        this.state = "circle";
        const a = Math.atan2(dy, dx) + this.orbit * 1.15;
        tx = Math.cos(a);
        ty = Math.sin(a);
        speed = this.speed * 0.92;
      } else {
        this.state = "attack";
        tx = dx / dist * 0.2;
        ty = dy / dist * 0.2;
        speed = this.speed * 0.4;
        if (this.attackT <= 0) {
          this.attackT = this.cd;
          this.lungeT = 1;
          p.hurt(this.dmg, game);
          game.effects.float(p.x, p.y - 62, `-${this.dmg}`, "#ff7d7d");
          game.audio.bite();
        }
      }
    } else {
      if (dist < WOLF.keep) {
        this.state = "avoid";
        tx = -dx / dist;
        ty = -dy / dist;
        speed = this.speed * 1.15;
      } else {
        this.state = "wander";
        if (this.think <= 0) {
          this.think = 2.4 + Math.random() * 2.4;
          this.wanderA += (Math.random() - 0.5) * 1.8;
        }
        tx = Math.cos(this.wanderA);
        ty = Math.sin(this.wanderA);
        speed = this.speed * 0.34;
      }
    }

    // separation so a pack does not stack into one silhouette
    for (const o of game.wolves) {
      if (o === this || !o.alive) continue;
      const ox = this.x - o.x, oy = this.y - o.y;
      const d2 = ox * ox + oy * oy;
      const min = this.radius + o.radius + 12;
      if (d2 < min * min && d2 > 0.5) {
        const d = Math.sqrt(d2);
        tx += (ox / d) * 0.85;
        ty += (oy / d) * 0.85;
      }
    }

    const m = Math.hypot(tx, ty);
    if (m > 0.001) { tx /= m; ty /= m; }

    const vx = tx * speed + this.knockX;
    const vy = ty * speed + this.knockY;
    this.x += vx * dt;
    this.y += vy * dt;
    this.speedNow = Math.hypot(vx, vy);
    this.leg += dt * (3.5 + this.speedNow * 0.032);

    this.knockX *= Math.exp(-7.5 * dt);
    this.knockY *= Math.exp(-7.5 * dt);

    if (Math.abs(vx) > 8) this.face = vx > 0 ? 1 : -1;

    const wall = game.world.collideCircle(this, this.radius);
    if (wall) {
      wall.hp -= (this.elite ? 34 : 17) * dt;
      if (wall.hp <= 0 && wall.alive) {
        wall.alive = false;
        game.effects.burst(wall.x, wall.y - 10, 20, "#6b5240");
        game.effects.float(wall.x, wall.y - 40, "BREACHED", "#ff9a3c");
        game.audio.crumble();
      }
    }

    this.x = clamp(this.x, 30, WORLD.w - 30);
    this.y = clamp(this.y, 60, WORLD.h - 30);
  }
}

export function spawnNightWolves(game, night) {
  const rng = game.rng;
  const want = WOLF.nightCounts[Math.min(night - 1, WOLF.nightCounts.length - 1)];
  // The day's wanderers turn on the player at dusk too, so they count toward the night's
  // pack: the night is as hard as the night list says, not the list plus whatever is alive.
  const already = game.wolves.filter((w) => w.alive && !w.flee).length;
  const count = Math.max(0, want - already);
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2 + rng.f(-0.35, 0.35);
    const r = rng.f(540, 800);
    const x = clamp(game.player.x + Math.cos(a) * r, 50, WORLD.w - 50);
    const y = clamp(game.player.y + Math.sin(a) * r * 0.8, 90, WORLD.h - 50);
    game.wolves.push(new Wolf(x, y, false, rng));
  }
  if (night >= 5) {
    const a = rng.f(0, Math.PI * 2);
    const x = clamp(game.player.x + Math.cos(a) * 660, 50, WORLD.w - 50);
    const y = clamp(game.player.y + Math.sin(a) * 560, 90, WORLD.h - 50);
    const boss = new Wolf(x, y, true, rng);
    game.wolves.push(boss);
    game.toast("SOMETHING BIG IS MOVING OUT THERE", 3200);
    game.audio.howl(true);
  }
}

export function spawnDayWolves(game, count = 4) {
  const rng = game.rng;
  for (let i = 0; i < count; i++) {
    const a = rng.f(0, Math.PI * 2);
    const r = rng.f(700, 1050);
    const x = clamp(game.player.x + Math.cos(a) * r, 50, WORLD.w - 50);
    const y = clamp(game.player.y + Math.sin(a) * r * 0.8, 90, WORLD.h - 50);
    game.wolves.push(new Wolf(x, y, false, rng));
  }
}

export function retreatAll(game) {
  for (const w of game.wolves) if (w.alive) w.flee = true;
}