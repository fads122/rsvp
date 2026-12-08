/* ==========================================================
   Sealed envelope intro
   seal click → opening → rising → reading → read → (button) → done
   ========================================================== */
(() => {
  "use strict";

  const root = document.documentElement;
  const invite = document.getElementById("invite");
  if (!invite) return;
  if (!root.classList.contains("sealed")) { invite.remove(); return; }

  const $ = (id) => document.getElementById(id);
  const stage = $("stage");
  const seal = $("seal");
  const letter = $("letter");
  const clip = $("letter-clip");
  const enterBtn = $("enter-btn");
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const wait = (ms) => new Promise((r) => setTimeout(r, reduce ? 0 : ms));
  let state = "sealed";

  /* Tuck the full-size letter inside the envelope: scale it to the
     envelope's width and line its top up just under the envelope's top edge. */
  function fit() {
    if (state === "reading" || state === "read" || state === "done") return;
    const ew = stage.offsetWidth, eh = stage.offsetHeight;
    const lw = letter.offsetWidth, lh = letter.offsetHeight;
    if (!lw || !lh) return;
    const s = (ew * 0.86) / lw;
    invite.style.setProperty("--ls", s.toFixed(4));
    invite.style.setProperty("--ly", ((lh * s) / 2 - eh * 0.46).toFixed(1) + "px");
    invite.style.setProperty("--lrise", (-eh * 0.72).toFixed(1) + "px");
    invite.classList.add("fitted");
  }
  fit();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit);
  window.addEventListener("resize", fit, { passive: true });

  /* Gold dust */
  if (!reduce) {
    const dust = $("dust");
    const n = window.innerWidth < 600 ? 12 : 22;
    for (let i = 0; i < n; i++) {
      const d = document.createElement("span");
      const r = Math.random;
      d.style.cssText =
        `--x:${(r() * 100).toFixed(1)}%;--s:${(1.5 + r() * 2.5).toFixed(1)}px;` +
        `--o:${(0.35 + r() * 0.5).toFixed(2)};--t:${(14 + r() * 14).toFixed(1)}s;` +
        `--delay:${(-r() * 28).toFixed(1)}s;--drift:${(r() * 80 - 40).toFixed(0)}px`;
      dust.appendChild(d);
    }
  }

  /* Sparks that burst when the seal breaks */
  const sparks = $("sparks");
  for (let i = 0; i < 14; i++) {
    const sp = document.createElement("span");
    sp.style.cssText =
      `--a:${(i * (360 / 14) + Math.random() * 14).toFixed(0)}deg;` +
      `--dist:${(50 + Math.random() * 60).toFixed(0)}px;--s:${(4 + Math.random() * 5).toFixed(1)}px;` +
      `--sd:${(0.05 + Math.random() * 0.12).toFixed(2)}s`;
    sparks.appendChild(sp);
  }

  async function open() {
    if (state !== "sealed") return;
    fit();
    state = "opening";
    invite.classList.add("opening");
    seal.setAttribute("aria-hidden", "true");
    seal.tabIndex = -1;

    await wait(1150);
    state = "rising";
    invite.classList.add("rising");

    await wait(1300);
    state = "reading";
    invite.classList.add("reading");

    await wait(1250);
    state = "read";
    invite.classList.add("read");
    clip.inert = false;
    clip.removeAttribute("inert");
    enterBtn.focus({ preventScroll: true });
  }

  async function enter() {
    if (state === "done") return;
    state = "done";
    invite.classList.add("opening", "rising", "reading", "read", "done");
    window.scrollTo(0, 0);
    await wait(350);
    root.classList.remove("sealed"); // hero intro starts while the letter fades
    await wait(750);
    invite.hidden = true;
    const heading = document.querySelector(".hero .names");
    if (heading) { heading.tabIndex = -1; heading.focus({ preventScroll: true }); }
  }

  seal.addEventListener("click", (e) => { e.stopPropagation(); open(); });
  stage.addEventListener("click", open);
  enterBtn.addEventListener("click", enter);
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && state !== "done") enter();
  });
})();
