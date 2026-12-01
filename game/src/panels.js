import { RECIPES, BUILD, ITEMS, PACK } from "./config.js";
import { icon } from "./render/icons.js";

const SHORT = {
  wood: "wood", stone: "stone", berry: "berry", kindling: "kindling",
  campfireKit: "kit", hutKit: "kit", towerKit: "kit",
};

export class Panels {
  constructor(game) {
    this.game = game;
    this.root = document.getElementById("panels");
    this.mode = null;
    this.el = null;
    this.backdrop = null;
  }

  get open() {
    return this.mode !== null;
  }

  toggle(mode) {
    if (this.mode === mode) this.close();
    else this.show(mode);
  }

  show(mode) {
    this.mode = mode;
    this.render();
    this.game.input.uiBlock = true;
    this.game.audio.ui();
  }

  close() {
    this.mode = null;
    this.root.innerHTML = "";
    this.el = null;
    this.backdrop = null;
    this.game.input.uiBlock = false;
  }

  render() {
    this.root.innerHTML = "";
    const back = document.createElement("div");
    back.style.cssText = "position:absolute;inset:0;background:rgba(2,7,14,0.55);pointer-events:auto;backdrop-filter:blur(2px)";
    back.addEventListener("mousedown", () => this.close());
    this.root.appendChild(back);
    this.backdrop = back;

    if (this.mode === "craft") this.renderCraft();
    else this.renderBuild();
  }

  // ------------------------------------------------------------- crafting
  renderCraft() {
    const g = this.game;
    const wrap = document.createElement("div");
    wrap.className = "modal";
    wrap.style.width = "1080px";
    wrap.style.padding = "22px 26px 24px";

    const total = PACK.map((id) => `${ITEMS[id].name.split(" ")[0]} ${g.inv.count(id)}`).join("   ·   ");

    wrap.innerHTML = `
      <div class="mhead">
        <div class="mtitle">WORKBENCH</div>
        <div class="mhint">CLICK A RECIPE TO CRAFT   ·   ESC TO CLOSE</div>
      </div>
      <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:12px"></div>
      <div style="margin-top:16px;font-size:10px;letter-spacing:.08em;color:#7f9bb8;display:flex;justify-content:space-between">
        <span>PACK  ·  ${total}</span>
        <span>CRAFTED  ·  <b style="color:#8fd6ff">${g.stats.crafted.size}</b> / 8</span>
      </div>
    `;
    const grid = wrap.querySelector("div[style*='grid']");
    RECIPES.forEach((r, i) => {
      const ok = g.inv.can(r.cost);
      const card = document.createElement("div");
      card.className = "card" + (ok ? "" : " no");
      card.style.padding = "14px 12px 12px";
      const costs = Object.entries(r.cost)
        .map(([k, v]) => {
          const have = g.inv.count(k);
          return `<span class="${have >= v ? "" : "no"}"><i>${SHORT[k] || k}</i>${have}/${v}</span>`;
        })
        .join("");
      card.innerHTML = `
        <div class="ic" style="width:52px;height:52px">${icon(r.out)}</div>
        <div class="nm" style="font-size:11.5px">${r.name}</div>
        <div class="ds" style="min-height:26px;font-size:9px">${r.desc}</div>
        <div class="cost" style="font-size:9.5px;gap:9px">${costs}</div>
      `;
      card.addEventListener("mousedown", (e) => {
        e.stopPropagation();
        if (!g.inv.can(r.cost)) {
          g.audio.deny();
          g.toast("Missing materials");
          return;
        }
        g.craft(r);
        this.renderCraftRefresh();
      });
      grid.appendChild(card);
    });

    this.root.appendChild(wrap);
    this.el = wrap;
  }

  renderCraftRefresh() {
    // re-render in place, keeping scroll position irrelevant here
    this.root.innerHTML = "";
    this.renderCraft();
  }

  // -------------------------------------------------------------- building
  renderBuild() {
    const g = this.game;
    const wrap = document.createElement("div");
    wrap.className = "modal";
    wrap.style.width = "900px";

    wrap.innerHTML = `
      <div class="mhead">
        <div class="mtitle">BUILD</div>
        <div class="mhint">PICK A BLUEPRINT, THEN CLICK THE GROUND</div>
      </div>
      <div style="display:grid;grid-template-columns:repeat(5,1fr);gap:10px"></div>
      <div style="margin-top:14px;font-size:10px;letter-spacing:.06em;color:#7f9bb8">
        Shelters hold warmth. Walls stop a charge. Towers push the dark back.
      </div>
    `;
    const grid = wrap.querySelector("div[style*='grid']");
    BUILD.forEach((b, i) => {
      const ok = g.inv.can(b.cost);
      const card = document.createElement("div");
      card.className = "card" + (ok ? "" : " no");
      const costs = Object.entries(b.cost)
        .map(([k, v]) => {
          const have = g.inv.count(k);
          return `<span class="${have >= v ? "" : "no"}"><i>${SHORT[k] || k}</i>${have}/${v}</span>`;
        })
        .join("");
      card.innerHTML = `
        <div class="ic">${icon(b.id)}</div>
        <div class="nm">${b.name}</div>
        <div class="ds">${b.desc}</div>
        <div class="cost">${costs}</div>
      `;
      card.addEventListener("mousedown", (e) => {
        e.stopPropagation();
        if (!g.inv.can(b.cost)) {
          g.audio.deny();
          g.toast("Missing materials");
          return;
        }
        this.close();
        g.build.open(i);
      });
      grid.appendChild(card);
    });

    this.root.appendChild(wrap);
    this.el = wrap;
  }
}