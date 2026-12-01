import { HOTBAR, PACK, ITEMS } from "./config.js";

// Plain count map. Tools are counts of 0 or 1 — owning one is owning it.

export class Inventory {
  constructor() {
    this.counts = Object.create(null);
    for (const k of Object.keys(ITEMS)) this.counts[k] = 0;
    this.sel = 0;
    this.pulse = 0;
  }

  add(id, n = 1) {
    this.counts[id] = (this.counts[id] || 0) + n;
    this.pulse = 1;
    return this.counts[id];
  }

  take(id, n = 1) {
    this.counts[id] = Math.max(0, (this.counts[id] || 0) - n);
    return this.counts[id];
  }

  count(id) {
    return this.counts[id] || 0;
  }

  can(cost) {
    for (const k in cost) if (this.count(k) < cost[k]) return false;
    return true;
  }

  missing(cost) {
    const out = {};
    for (const k in cost) {
      const d = cost[k] - this.count(k);
      if (d > 0) out[k] = d;
    }
    return out;
  }

  pay(cost) {
    for (const k in cost) this.counts[k] = Math.max(0, this.counts[k] - cost[k]);
  }

  select(i) {
    if (i < 0 || i >= HOTBAR.length) return;
    this.sel = i;
  }

  get selected() {
    return HOTBAR[this.sel];
  }

  get selectedItem() {
    return ITEMS[HOTBAR[this.sel]];
  }

  get packSlots() {
    return PACK.map((id) => ({ id, n: this.count(id), item: ITEMS[id] }));
  }
}