// Single source of truth for colour. Cold blues, bone whites, one warm accent
// that only ever comes from fire — that contrast is the whole visual identity.

export const C = {
  // sky / distance
  skyTop: "#0a1a30",
  skyMid: "#122c4a",
  skyLow: "#1d3f60",

  // snow
  snowLit: "#f2f8fd",
  snow: "#e2edf6",
  snowMid: "#cbdcea",
  snowShade: "#aec6d9",
  snowDeep: "#8fabc3",
  ice: "#b7dcef",
  iceDark: "#7fb3cf",
  iceGlow: "#cfeeff",

  // rock / wood / foliage
  rock: "#5b6b7c",
  rockLit: "#8295a6",
  rockDark: "#3c4959",
  trunk: "#3a2d28",
  trunkLit: "#55423a",
  pine: "#16303a",
  pineLit: "#224a55",
  pineSnow: "#dceaf5",
  berry: "#c33b4a",
  berryLit: "#e8616f",
  twig: "#4a3a30",

  // fire
  fireCore: "#fff2c4",
  fireMid: "#ffb45c",
  fireOut: "#ff6a2a",
  ember: "#ffcf7a",
  warmGlow: "rgba(255,150,70,0.55)",

  // player
  parka: "#2f6f8f",
  parkaLit: "#3f8fae",
  parkaDark: "#1d4a63",
  fur: "#c9d8de",
  scarf: "#c0553f",
  skin: "#e8c3a3",
  hood: "#255c78",

  // wolves
  wolf: "#4b5a6b",
  wolfDark: "#2b3644",
  wolfLit: "#6d8095",
  wolfBelly: "#8d9cab",
  frost: "#a8e6ff",
  eye: "#ffcf6a",
  eyeElite: "#8fe6ff",

  // ui
  ice: "#8fd6ff",
  ink: "#e9f4ff",
  danger: "#e05252",
  good: "#5fd6a0",
  warm: "#ff9a3c",
};

// Time-of-day tint tables. t is 0..1 through the current phase.
export const DAY_TINT = [
  { t: 0.0, sky: "#2b4d6e", light: 0.86 },
  { t: 0.25, sky: "#4c7ba3", light: 1.0 },
  { t: 0.6, sky: "#5f8fb5", light: 1.0 },
  { t: 0.85, sky: "#3a5f83", light: 0.92 },
  { t: 1.0, sky: "#243f5c", light: 0.8 },
];

export const NIGHT_TINT = [
  { t: 0.0, sky: "#1a2f4a", light: 0.62 },
  { t: 0.12, sky: "#0a1730", light: 0.4 },
  { t: 0.5, sky: "#050d1d", light: 0.3 },
  { t: 0.88, sky: "#0a1730", light: 0.4 },
  { t: 1.0, sky: "#223a56", light: 0.66 },
];

export function tintAt(table, t) {
  for (let i = 0; i < table.length - 1; i++) {
    const a = table[i], b = table[i + 1];
    if (t >= a.t && t <= b.t) {
      const k = (t - a.t) / Math.max(0.0001, b.t - a.t);
      return { sky: mixHex(a.sky, b.sky, k), light: a.light + (b.light - a.light) * k };
    }
  }
  return table[table.length - 1];
}

export function mixHex(a, b, t) {
  const pa = hex(a), pb = hex(b);
  const r = Math.round(pa[0] + (pb[0] - pa[0]) * t);
  const g = Math.round(pa[1] + (pb[1] - pa[1]) * t);
  const bl = Math.round(pa[2] + (pb[2] - pa[2]) * t);
  return `rgb(${r},${g},${bl})`;
}

export function hex(h) {
  if (h[0] === "#") {
    return [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  }
  const m = h.match(/(\d+)[^\d]+(\d+)[^\d]+(\d+)/);
  return m ? [+m[1], +m[2], +m[3]] : [255, 255, 255];
}

export function rgba(h, a) {
  const [r, g, b] = hex(h);
  return `rgba(${r},${g},${b},${a})`;
}