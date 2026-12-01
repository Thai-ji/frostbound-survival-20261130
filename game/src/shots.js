import { VIEW, PLAYER, BUILD, RES } from "./config.js";
import { Wolf } from "./entities.js";

// Deterministic scenes for the four capture URLs. Each one is built from the
// same systems the game uses — no faked pixels, just a staged world state.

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

    wolfAt(game, 1580, 852, -1, "stalk");
    wolfAt(game, 1546, 1046, -1, "circle");
    wolfAt(game, 1088, 1092, 1, "stalk");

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

    game.goalState = [true, true, true, true, false, false, false];
    game.state = "playing";
    snapCamera(game, p.x, p.y - 30);
    return;
  }

  if (mode === "day") {
    clearField(game);
    const p = game.player;

    // find a real tree near spawn and stage the shot beside it
    const tree = game.world.resources.find(
      (n) => n.type === "tree" && n.alive && Math.abs(n.x - 1280) < 260 && Math.abs(n.y - 900) < 220
    ) || game.world.resources.find((n) => n.type === "tree" && n.alive);

    const tx = tree ? tree.x : 1400;
    const ty = tree ? tree.y : 900;
    p.x = tx - 62;
    p.y = ty + 12;
    p.facing = 1;
    p.aim = -0.25;
    p.hp = 88;
    p.hunger = 72;
    p.warmth = 84;
    p.stamina = 61;
    p.walk = 2.4;

    if (tree) { tree.hitT = 0.5; tree.hp = 2; }

    // a felled trunk + fresh chips beside the stump
    const stump = game.world.resources.find(
      (n) => n.type === "tree" && !n.alive && Math.abs(n.x - p.x) < 300
    );
    if (stump) { stump.x = tx + 96; stump.y = ty + 52; stump.alive = false; }

    for (let i = 0; i < 3; i++) {
      const n = game.world.resources.find((r) => r.type === "branch" && r.alive);
      if (n) { n.x = tx + 70 + i * 26; n.y = ty + 44 + i * 12; n.scale = 1.15; }
    }

    game.phase = "day";
    game.phaseT = 66;
    game.night = 2;
    game.stats.nights = 1;

    game.inv.counts.wood = 14;
    game.inv.counts.stone = 9;
    game.inv.counts.berry = 6;
    game.inv.counts.kindling = 4;
    game.inv.counts.axe = 1;
    game.inv.sel = 0;

    game.goalState = [true, true, false, false, true, false, false];
    game.state = "playing";
    snapCamera(game, p.x, p.y - 20);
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
    game.phase = "day";
    game.phaseT = 8;
    game.night = 4;
    game.stats.nights = 3;
    game.stats.gathered = 128;
    game.stats.built = 7;
    game.stats.kills = 14;
    game.stats.crafted = new Set(["torch", "axe", "kit", "dried", "pick", "spear"]);
    game.stats.score = game.computeScore();
    game.goalState = [true, true, true, true, true, true, false];
    game.state = "result";
    snapCamera(game, p.x, p.y);
    game.screens.show("result", { nights: 3 });
    return;
  }

  // fallback: title
  game.state = "title";
  game.screens.show("title");
}