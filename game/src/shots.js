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

function wolfAt(game, x, y, face, state) {
  const w = new Wolf(x, y, false, game.rng);
  w.spawnT = 0;
  w.face = face;
  w.state = state || "stalk";
  w.speedNow = 0;
  w.barT = 0;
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
    wolfAt(game, 1564, 934, -1, "stalk");
    wolfAt(game, 1884, 736, -1, "circle");
    wolfAt(game, 1124, 1128, 1, "stalk");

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

    const tree = game.world.resources.find(
      (n) => n.type === "tree" && n.alive && Math.abs(n.x - 1280) < 300 && Math.abs(n.y - 900) < 240
    ) || game.world.resources.find((n) => n.type === "tree" && n.alive);

    const tx = tree ? tree.x : 1420;
    const ty = tree ? tree.y : 900;

    // stand west of the trunk, swinging into it
    p.x = tx - 54;
    p.y = ty + 6;
    p.facing = 1;
    p.aim = -0.45;
    p.hp = 88;
    p.hunger = 72;
    p.warmth = 84;
    p.stamina = 61;
    p.walk = 2.4;

    if (tree) {
      tree.hitT = 0.9;
      tree.hp = Math.max(1, tree.maxHp - 1);
    }

    // two stumps and a felled trunk: this clearing has been worked
    const dead = game.world.resources.filter((n) => n.type === "tree" && !n.alive);
    const stumps = [
      { x: tx + 118, y: ty + 46 },
      { x: tx - 168, y: ty + 104 },
    ];
    stumps.forEach((want, i) => {
      const n = dead[i];
      if (n) {
        n.x = want.x;
        n.y = want.y;
        n.alive = false;
        n.scale = 1;
      }
    });

    // loose wood on the ground near the stump
    for (let i = 0; i < 4; i++) {
      const n = game.world.resources.find((r) => r.type === "branch" && r.alive && Math.abs(r.x - 1280) > 200);
      if (n) {
        n.x = tx + 74 + (i % 2) * 34;
        n.y = ty + 54 + i * 17;
        n.scale = 1.2;
        n.alive = true;
      }
    }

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
        { x: 1080, y: 1040, r: 110 },
        { x: 1560, y: 760, r: 90 },
        { x: 1420, y: 1120, r: 130 },
      ],
      prints: tracks(1160, 1120, 1330, 940, 8),
    };

    game.goalState = [true, true, false, false, true, false, false];
    game.state = "playing";
    snapCamera(game, p.x + 60, p.y - 40);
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

    place(game, "campfire", 1330, 950);
    place(game, "wall", 1190, 980);

    game.phase = "night";
    game.night = 2;
    game.phaseT = 40;
    game.stats.nights = 1;

    game.inv.counts.wood = 12;
    game.inv.counts.stone = 7;
    game.inv.counts.berry = 2;
    game.inv.counts.kindling = 4;
    game.inv.counts.axe = 1;

    game.goalState = [true, true, false, false, false, false, false];
    game.state = "playing";
    snapCamera(game, p.x, p.y);
    game.panels.show("craft");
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
    place(game, "hut", 1420, 1010);
    place(game, "wall", 1200, 972);
    place(game, "wall", 1264, 998);

    game.phase = "day";
    game.phaseT = 8;
    game.night = 6;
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
    snapCamera(game, p.x, p.y);
    game.screens.show("result", { nights: 5 });
    return;
  }

  game.state = "title";
  game.screens.show("title");
}