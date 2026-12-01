import { VIEW, BUILD } from "./config.js";
import { Wolf } from "./entities.js";

// Deterministic scenes for the four capture URLs. Each one builds its world state out of the
// same systems the game uses in play — stage direction, not special-case drawing.

function snapCamera(game, x, y) {
  game.camX = Math.max(0, Math.min(game.world.w - VIEW.w, x - VIEW.w / 2));
  game.camY = Math.max(0, Math.min(game.world.h - VIEW.h, y - VIEW.h / 2));
}

function place(game, id, x, y) {
  const def = BUILD.find((b) => b.id === id);
  if (!def) return null;
  const b = game.world.addBuilding(def, x, y);
  b.t = Math.random() * 5;
  return b;
}

// Nudge a staged wolf onto open snow so no canopy ever swallows it.
function openSpot(game, x, y) {
  let best = { x, y };
  let bestD = -1;
  for (let i = 0; i < 30; i++) {
    const a = i * 2.399963;
    const r = i === 0 ? 0 : 24 + i * 8;
    const px = x + Math.cos(a) * r;
    const py = y + Math.sin(a) * r * 0.75;
    let d = 1e9;
    for (const n of game.world.resources) {
      if (!n.alive || n.type === "berry" || n.type === "branch") continue;
      const dd = Math.hypot(n.x - px, n.y - py);
      if (dd < d) d = dd;
    }
    if (d > bestD) {
      bestD = d;
      best = { x: px, y: py };
    }
    if (d > 120) break;
  }
  return best;
}

function wolfAt(game, x, y, face, state) {
  const spot = openSpot(game, x, y);
  const w = new Wolf(spot.x, spot.y, false, game.rng);
  w.spawnT = 0;
  w.face = face;
  w.state = state || "stalk";
  w.speedNow = 0;
  w.barT = 0;
  w.scale = 1.35;
  game.wolves.push(w);
  return w;
}

function clearField(game) {
  game.wolves.length = 0;
  game.world.buildings.length = 0;
}

// A trail of paw prints between two points, so the snow reads as walked on.
function tracks(ax, ay, bx, by, count) {
  const prints = [];
  for (let i = 0; i < count; i++) {
    const t = i / (count - 1);
    const x = ax + (bx - ax) * t;
    const y = ay + (by - ay) * t;
    const side = i % 2 ? 1 : -1;
    const a = Math.atan2(by - ay, bx - ax);
    prints.push({
      x: x + Math.cos(a + Math.PI / 2) * 7 * side,
      y: y + Math.sin(a + Math.PI / 2) * 7 * side,
      a,
    });
  }
  return prints;
}

export function applyShot(game, mode) {
  game.shot = mode;
  game.screens.hide();
  game.frozen = true;
  // the pointer reticle sits at screen centre before the first mouse move; a still shouldn't show it
  if (game.hud && game.hud.cross) game.hud.cross.style.display = "none";

  if (mode === "cover") {
    clearField(game);
    const p = game.player;
    p.x = 1246;
    p.y = 902;
    p.facing = 1;
    p.aim = -0.3;
    p.hp = 62;
    p.hunger = 40;
    p.warmth = 55;
    p.stamina = 70;
    p.walk = 1.2;

    place(game, "campfire", 1318, 946);
    place(game, "wall", 1200, 972);
    place(game, "wall", 1264, 998);
    place(game, "wall", 1392, 986);
    place(game, "tower", 1420, 880);

    // one on the rim of the fire light, one half framed out on the right edge, one below left
    wolfAt(game, 1566, 900, -1, "stalk");
    wolfAt(game, 1874, 800, -1, "circle");
    wolfAt(game, 1120, 1130, 1, "stalk");

    game.night = 2;
    game.phase = "night";
    game.phaseT = 73;
    game.stats.nights = 2;

    game.inv.counts.wood = 14;
    game.inv.counts.stone = 9;
    game.inv.counts.berry = 6;
    game.inv.counts.kindling = 5;
    game.inv.counts.axe = 1;
    game.inv.counts.spear = 1;
    game.inv.counts.torch = 1;
    game.inv.sel = 2;

    game.decor = {
      drifts: [
        { x: 1020, y: 720, r: 120 },
        { x: 1700, y: 1080, r: 150 },
        { x: 860, y: 1180, r: 96 },
        { x: 1480, y: 620, r: 88 },
        { x: 1180, y: 1260, r: 110 },
      ],
      prints: [
        ...tracks(1060, 1180, 1290, 968, 9),
        ...tracks(1700, 1020, 1420, 900, 7),
      ],
    };

    game.goalState = [true, true, true, true, false, false, false];
    game.state = "playing";
    snapCamera(game, p.x, p.y - 30);
    return;
  }

  if (mode === "day") {
    clearField(game);
    const p = game.player;
    const tx = 1280;
    const ty = 940;
    const px = tx + 46;
    const py = ty + 10;

    // The hero tree is the live tree nearest the staging spot; two others become the stumps
    // already felled in this clearing, and every remaining tree near the frame is moved out of
    // it — otherwise a random canopy ends up standing in front of the character.
    const trees = game.world.resources.filter((n) => n.type === "tree" && n.alive);
    let hero = trees[0] || null;
    let best = 1e9;
    for (const n of trees) {
      const d = Math.hypot(n.x - tx, n.y - ty);
      if (d < best) {
        best = d;
        hero = n;
      }
    }

    const stumps = [
      { x: tx + 150, y: ty + 96 },
      { x: tx - 168, y: ty + 118 },
    ];
    trees
      .filter((n) => n !== hero)
      .slice(0, 2)
      .forEach((n, i) => {
        n.x = stumps[i].x;
        n.y = stumps[i].y;
        n.alive = false;
        n.scale = 1.5;
      });

    for (const n of trees) {
      if (n === hero || !n.alive) continue;
      if (Math.hypot(n.x - tx, n.y - ty) < 300 || Math.hypot(n.x - px, n.y - py) < 300) {
        n.x = 2380;
        n.y = 260 + ((n.y | 0) % 7) * 52;
      }
    }

    if (hero) {
      hero.x = tx;
      hero.y = ty;
      hero.hp = Math.max(1, hero.maxHp - 1);
      hero.hitT = 0.9;
      hero.scale = 1.2;
    }

    // loose wood around the stump
    game.world.resources
      .filter((n) => n.type === "branch")
      .slice(0, 4)
      .forEach((n, i) => {
        n.x = tx + 100 + (i % 2) * 32;
        n.y = ty + 66 + Math.floor(i / 2) * 28;
        n.alive = true;
        n.scale = 1.25;
      });

    // stand east of the trunk, swinging west into it
    p.x = px;
    p.y = py;
    p.facing = -1;
    p.aim = -0.4;
    p.hp = 88;
    p.hunger = 72;
    p.warmth = 84;
    p.stamina = 61;
    p.walk = 2.4;

    game.phase = "day";
    game.phaseT = 66;
    game.night = 2;
    game.stats.nights = 1;

    game.inv.counts.wood = 24;
    game.inv.counts.stone = 9;
    game.inv.counts.berry = 6;
    game.inv.counts.kindling = 7;
    game.inv.counts.axe = 1;
    game.inv.sel = 0;

    game.decor = {
      drifts: [
        { x: 1120, y: 1060, r: 110 },
        { x: 1620, y: 760, r: 90 },
        { x: 1460, y: 1180, r: 130 },
      ],
      prints: tracks(1180, 1140, 1400, 990, 8),
    };

    game.goalState = [true, true, false, false, true, false, false];
    game.state = "playing";
    snapCamera(game, tx + 30, ty - 30);
    return;
  }

  if (mode === "craft") {
    clearField(game);
    const p = game.player;
    p.x = 1246;
    p.y = 902;
    p.hp = 74;
    p.hunger = 58;
    p.warmth = 66;
    p.stamina = 80;
    p.facing = 1;
    p.aim = -0.15;

    // the build moment: dusk, the first structures already standing in the snow
    place(game, "campfire", 1330, 946);
    place(game, "wall", 1178, 986);
    place(game, "wall", 1248, 1012);
    place(game, "tower", 1436, 906);
    place(game, "hut", 1100, 1040);

    game.phase = "day";
    game.phaseT = 143;
    game.night = 2;
    game.stats.nights = 1;
    game.stats.built = 5;
    game.stats.gathered = 34;

    game.inv.counts.wood = 18;
    game.inv.counts.stone = 11;
    game.inv.counts.berry = 4;
    game.inv.counts.kindling = 6;
    game.inv.counts.campfireKit = 1;
    game.inv.counts.towerKit = 1;
    game.inv.counts.hutKit = 1;
    game.inv.counts.axe = 1;
    game.inv.sel = 0;

    game.goalState = [true, true, false, false, true, false, false];
    game.decor = {
      drifts: [
        { x: 1372, y: 700, r: 110 },
        { x: 980, y: 1160, r: 90 },
      ],
      prints: tracks(1760, 1090, 1400, 980, 9),
    };
    game.state = "playing";
    snapCamera(game, p.x + 30, p.y - 10);

    // wall ghost one pace in front of the character, snapped onto clear snow
    game.build.index = 1;
    game.build.active = true;
    const def = BUILD[1];
    let gx = p.x + 140;
    let gy = p.y + 80;
    outer: for (let dy = -60; dy <= 100; dy += 20) {
      for (let dx = 80; dx <= 200; dx += 20) {
        if (game.build.canPlace(def, p.x + dx, p.y + dy)) {
          gx = p.x + dx;
          gy = p.y + dy;
          break outer;
        }
      }
    }
    game.input.mouse.x = gx - game.camX;
    game.input.mouse.y = gy - game.camY;
    game.build.update();
    return;
  }

  if (mode === "result") {
    clearField(game);
    const p = game.player;
    p.x = 1246;
    p.y = 902;
    p.hp = 71;
    p.hunger = 48;
    p.warmth = 63;
    p.stamina = 55;

    place(game, "campfire", 1318, 946);
    place(game, "hut", 1332, 1078);
    place(game, "wall", 1178, 1010);
    place(game, "wall", 1264, 1046);

    game.phase = "day";
    game.phaseT = 8;
    game.night = 5;
    game.stats.nights = 5;
    game.stats.gathered = 312;
    game.stats.built = 12;
    game.stats.kills = 31;
    game.stats.crafted = new Set(["torch", "axe", "kit", "dried", "pick", "spear", "hutKit"]);
    game.stats.score = game.computeScore();
    game.goalState = [true, true, true, true, true, true, true];

    game.inv.counts.wood = 41;
    game.inv.counts.stone = 26;
    game.inv.counts.berry = 9;
    game.inv.counts.kindling = 18;
    game.inv.counts.torch = 3;
    game.inv.counts.dried = 4;
    game.inv.counts.axe = 1;
    game.inv.counts.pick = 1;
    game.inv.counts.spear = 1;
    game.inv.sel = 0;

    game.decor = {
      drifts: [
        { x: 1060, y: 1060, r: 120 },
        { x: 1620, y: 780, r: 96 },
      ],
      prints: tracks(1120, 1160, 1300, 960, 8),
    };

    game.state = "result";
    snapCamera(game, p.x, p.y - 190);
    game.screens.show("result", { nights: 5 });
    return;
  }

  game.state = "title";
  game.screens.show("title");
}