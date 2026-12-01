// Every tunable number in one place. Gameplay code never hard-codes a value.

export const VIEW = { w: 1280, h: 800 };
export const WORLD = { w: 2560, h: 1800, cell: 40 };

export const PHASE = {
  day: 150,      // seconds of daylight
  night: 120,    // seconds of darkness
  nights: 5,
  dawn: 6,       // seconds of dawn/dusk crossfade
};

export const PLAYER = {
  speed: 198,
  sprint: 312,
  radius: 15,
  reach: 78,
  dmg: 13,
  attackCd: 0.36,
  hitStamina: 4,
  start: { x: 1280, y: 900 },
};

export const STAT = {
  hungerDrainDay: 0.42,
  hungerDrainNight: 0.36,
  warmthDrainDay: 0.30,
  warmthDrainNight: 1.55,
  warmthFire: 9.5,
  warmthHut: 13,
  fireRange: 168,
  hutRange: 132,
  hpRegen: 1.15,
  coldDamage: 6.5,
  starveDamage: 3.2,
  sprintDrain: 26,
  sprintRegen: 17,
  eatBerry: 22,
  eatDried: 42,
};

export const RES = {
  tree:   { hp: 3, r: 30, item: "wood",     min: 4, max: 6, respawn: 0,  hits: 3 },
  rock:   { hp: 3, r: 26, item: "stone",    min: 3, max: 5, respawn: 0,  hits: 3 },
  berry:  { hp: 2, r: 22, item: "berry",    min: 2, max: 4, respawn: 62, hits: 2 },
  branch: { hp: 1, r: 17, item: "kindling", min: 2, max: 3, respawn: 44, hits: 1 },
};

export const ITEMS = {
  wood:      { name: "Wood",       kind: "res" },
  stone:     { name: "Stone",      kind: "res" },
  berry:     { name: "Berries",    kind: "food", hunger: STAT.eatBerry },
  kindling:  { name: "Kindling",   kind: "res" },
  dried:     { name: "Dried Berries", kind: "food", hunger: STAT.eatDried },
  torch:     { name: "Torch",      kind: "tool", light: 205, dmg: 4 },
  axe:       { name: "Stone Axe",  kind: "tool", wood: 2.4, stone: 1.0, dmg: 6 },
  pick:      { name: "Ice Pick",   kind: "tool", wood: 1.0, stone: 2.4, dmg: 2 },
  spear:     { name: "Bone Spear", kind: "tool", dmg: 20, reach: 30 },
  campfireKit: { name: "Campfire Kit", kind: "kit" },
  hutKit:    { name: "Snow Hut Kit",  kind: "kit" },
  towerKit:  { name: "Light Tower Kit", kind: "kit" },
};

// Fixed hotbar: 8 slots, keys 1..8.
export const HOTBAR = ["axe", "pick", "spear", "torch", "berry", "dried", "wood", "stone"];
// Backpack readout: 6 slots.
export const PACK = ["wood", "stone", "berry", "kindling", "torch", "dried"];

export const RECIPES = [
  { id: "torch", out: "torch",       n: 1, cost: { kindling: 2, wood: 1 },            name: "Torch",         desc: "A burning brand. Cuts the dark." },
  { id: "axe",   out: "axe",         n: 1, cost: { wood: 3, stone: 2 },               name: "Stone Axe",     desc: "Fells pines twice as fast." },
  { id: "kit",   out: "campfireKit", n: 1, cost: { wood: 5, stone: 4 },               name: "Campfire Kit",  desc: "Stack it, then raise a fire." },
  { id: "dried", out: "dried",       n: 2, cost: { berry: 3, kindling: 1 },           name: "Dried Berries", desc: "Lasts longer. Restores more." },
  { id: "pick",  out: "pick",        n: 1, cost: { wood: 3, stone: 3 },               name: "Ice Pick",      desc: "Splits frozen stone." },
  { id: "spear", out: "spear",       n: 1, cost: { wood: 4, stone: 2, kindling: 1 },  name: "Bone Spear",    desc: "Longer reach. Kills wolves." },
  { id: "hut",   out: "hutKit",      n: 1, cost: { wood: 10, stone: 8, kindling: 3 }, name: "Snow Hut Kit",  desc: "Shelter that keeps the cold out." },
  { id: "tower", out: "towerKit",    n: 1, cost: { wood: 6, stone: 6, kindling: 2 },  name: "Light Tower Kit", desc: "Pushes the dark back a long way." },
];

export const BUILD = [
  { id: "campfire", name: "Campfire",    cost: { campfireKit: 1 },     desc: "Heat + light",      w: 40, h: 34, light: 235, warmth: STAT.warmthFire },
  { id: "wall",     name: "Wood Wall",   cost: { wood: 4 },            desc: "Blocks wolves",     w: 52, h: 22, solid: true },
  { id: "tower",    name: "Light Tower", cost: { towerKit: 1 },        desc: "Wide light radius", w: 34, h: 34, light: 330 },
  { id: "trap",     name: "Spike Trap",  cost: { wood: 3, stone: 2 },  desc: "Bleeds wolves",     w: 38, h: 26, damage: 26 },
  { id: "hut",      name: "Snow Hut",    cost: { hutKit: 1 },          desc: "Warm shelter",      w: 96, h: 76, light: 120, warmth: STAT.warmthHut, shelter: true },
];

export const WOLF = {
  hp: 55,
  speed: 148,
  charge: 236,
  dmg: 9,
  attackCd: 1.25,
  radius: 15,
  keep: 460,          // daytime keep-away distance from the player
  elite: { hp: 320, speed: 138, charge: 212, dmg: 22, attackCd: 1.05, radius: 24, name: "FROSTFANG" },
  nightCounts: [3, 4, 6, 8, 10],
  reward: 1,          // wolves repelled per kill
};

export const OBJECTIVES = [
  { id: "night1",  text: "Survive the first night" },
  { id: "build3",  text: "Raise 3 structures" },
  { id: "craft4",  text: "Craft 4 different items" },
  { id: "wolves10", text: "Drive off 10 wolves" },
  { id: "gather40", text: "Gather 40 resources" },
  { id: "fire1",   text: "Keep a fire alive all night" },
  { id: "night5",  text: "Endure the fifth night" },
];

export const CAM = {
  lerp: 4.2,
  edge: 0,
};

export const SAVE_KEY = "frostbound.run.v1";