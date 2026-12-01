import { VIEW } from "./config.js";

const MOVE = new Set([
  "KeyW", "KeyA", "KeyS", "KeyD",
  "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight",
  "ShiftLeft", "ShiftRight",
]);

export class Input {
  constructor(game, canvas) {
    this.game = game;
    this.canvas = canvas;
    this.keys = new Set();
    this.mouse = { x: VIEW.w / 2, y: VIEW.h / 2, down: false };
    this.uiBlock = false;
    this.bind();
  }

  down(code) {
    if (this.uiBlock && MOVE.has(code)) return false;
    return this.keys.has(code);
  }

  stagePoint(e) {
    const r = this.canvas.getBoundingClientRect();
    const sx = r.width ? VIEW.w / r.width : 1;
    const sy = r.height ? VIEW.h / r.height : 1;
    return { x: (e.clientX - r.left) * sx, y: (e.clientY - r.top) * sy };
  }

  bind() {
    const c = this.canvas;

    window.addEventListener("keydown", (e) => {
      if (e.repeat) {
        if (MOVE.has(e.code) || e.code === "Space") e.preventDefault();
        return;
      }
      this.keys.add(e.code);
      if (MOVE.has(e.code) || e.code === "Space") e.preventDefault();
      this.onKey(e.code, e);
    });

    window.addEventListener("keyup", (e) => {
      this.keys.delete(e.code);
    });

    window.addEventListener("blur", () => this.keys.clear());

    c.addEventListener("mousemove", (e) => {
      const p = this.stagePoint(e);
      this.mouse.x = p.x;
      this.mouse.y = p.y;
    });

    c.addEventListener("mousedown", (e) => {
      const p = this.stagePoint(e);
      this.mouse.x = p.x;
      this.mouse.y = p.y;
      if (e.button === 0) {
        this.mouse.down = true;
        this.game.onPrimaryDown();
      } else if (e.button === 2) {
        this.game.onSecondaryDown();
      }
    });

    window.addEventListener("mouseup", (e) => {
      if (e.button === 0) this.mouse.down = false;
    });

    c.addEventListener("contextmenu", (e) => e.preventDefault());
  }

  onKey(code, e) {
    const g = this.game;

    if (code === "Escape") {
      if (g.panels.open) g.panels.close();
      else if (g.build.active) g.build.close();
      else g.togglePause();
      return;
    }
    if (code === "KeyB") {
      if (g.state !== "playing") return;
      if (g.build.active) { g.build.close(); return; }
      g.panels.toggle("build");
      return;
    }
    if (code === "KeyC") {
      if (g.state !== "playing") return;
      if (g.build.active) { g.build.close(); return; }
      g.panels.toggle("craft");
      return;
    }
    if (code === "KeyF") {
      if (g.state === "playing" && !g.panels.open) g.player.eat(g);
      return;
    }
    if (code === "KeyR" && g.state === "playing") {
      g.build.index = (g.build.index + 1) % 5;
      if (g.build.active) g.build.open(g.build.index);
      return;
    }
    if (code === "Space") {
      if (g.state === "title") g.startRun();
      return;
    }
    if (code.startsWith("Digit")) {
      const n = parseInt(code.slice(5), 10);
      if (n >= 1 && n <= 8 && g.state === "playing") g.inv.select(n - 1);
      return;
    }
    if (code === "Enter" && (g.state === "dead" || g.state === "result")) {
      g.startRun();
    }
  }
}