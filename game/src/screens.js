// Title, pause, death and result overlays. Pure DOM on top of the canvas.

export class Screens {
  constructor(game) {
    this.game = game;
    this.root = document.getElementById("screens");
    this.current = null;
  }

  hide() {
    this.current = null;
    this.root.innerHTML = "";
  }

  show(name, data = {}) {
    this.current = name;
    this.root.innerHTML = "";
    const g = this.game;

    if (name === "title") {
      const el = document.createElement("div");
      el.className = "screen title";
      el.innerHTML = `
        <div class="logo">FROSTBOUND</div>
        <div class="tag">SURVIVE THE LONG NIGHT</div>
        <div class="cta">BEGIN THE WATCH</div>
        <div class="keys">
          <span><b>WASD</b> MOVE</span>
          <span><b>SHIFT</b> SPRINT</span>
          <span><b>LMB</b> GATHER / STRIKE</span>
          <span><b>B</b> BUILD</span>
          <span><b>C</b> CRAFT</span>
          <span><b>1-8</b> HOTBAR</span>
          <span><b>F</b> EAT</span>
          <span><b>ESC</b> PAUSE</span>
        </div>
        <div class="credit">FIVE NIGHTS · ONE FIRE · NO SECOND CHANCES</div>
      `;
      el.querySelector(".cta").addEventListener("click", () => g.startRun());
      this.root.appendChild(el);
      return;
    }

    if (name === "pause") {
      const el = document.createElement("div");
      el.className = "screen";
      el.style.background = "rgba(3,8,16,.62)";
      el.innerHTML = `
        <div class="big">PAUSED</div>
        <div class="sub">THE COLD WAITS</div>
        <div class="row">
          <div class="cta" data-a="resume">RESUME</div>
          <div class="cta" data-a="restart" style="opacity:.7">RESTART</div>
        </div>
      `;
      el.querySelectorAll("[data-a]").forEach((b) =>
        b.addEventListener("click", () => {
          if (b.dataset.a === "resume") g.resume();
          else g.startRun();
        })
      );
      this.root.appendChild(el);
      return;
    }

    // death / result
    const dead = name === "dead";
    const nights = data.nights ?? g.stats.nights;
    const s = g.stats;
    const el = document.createElement("div");
    el.className = "screen";
    el.style.background = dead
      ? "radial-gradient(ellipse at 50% 45%, rgba(60,10,16,.55), rgba(3,6,12,.93) 72%)"
      : "radial-gradient(ellipse at 50% 45%, rgba(10,30,52,.55), rgba(3,6,12,.9) 72%)";
    el.innerHTML = `
      <div class="big ${dead ? "dead" : ""}">${dead ? "YOU FROZE" : `NIGHT ${nights} SURVIVED`}</div>
      <div class="sub">${dead ? "THE WASTE KEEPS WHAT IT TAKES" : nights >= 5 ? "YOU ENDURED THE LONG NIGHT" : "DAWN BREAKS OVER THE WASTE"}</div>
      <div class="statgrid">
        <div class="stat"><span class="sv">${nights}</span><span class="sl">NIGHTS</span></div>
        <div class="stat"><span class="sv">${s.gathered}</span><span class="sl">GATHERED</span></div>
        <div class="stat"><span class="sv">${s.built}</span><span class="sl">BUILT</span></div>
        <div class="stat"><span class="sv">${s.kills}</span><span class="sl">WOLVES</span></div>
        <div class="stat"><span class="sv" style="color:#8fd6ff">${s.score}</span><span class="sl">SCORE</span></div>
      </div>
      <div class="row">
        <div class="cta" data-a="again">WATCH AGAIN</div>
      </div>
    `;
    el.querySelector("[data-a=again]").addEventListener("click", () => g.startRun());
    this.root.appendChild(el);
  }
}