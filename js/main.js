(() => {
  "use strict";

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const hero = document.querySelector(".hero");

  /* ---------- Falling petals (created once; CSS animates transform only) ---------- */
  const petalBox = document.getElementById("petals");
  if (petalBox && !reduceMotion) {
    const colors = ["#13244f", "#2a4580", "#b8945a", "#e8d9b8"];
    const count = window.innerWidth < 600 ? 10 : 18;
    const frag = document.createDocumentFragment();
    for (let i = 0; i < count; i++) {
      const p = document.createElement("span");
      p.className = "petal";
      const t = 11 + Math.random() * 10;
      p.style.cssText =
        `--x:${(Math.random() * 100).toFixed(1)}%;` +
        `--s:${(8 + Math.random() * 10).toFixed(1)}px;` +
        `--c:${colors[i % colors.length]};` +
        `--o:${(0.35 + Math.random() * 0.45).toFixed(2)};` +
        `--t:${t.toFixed(1)}s;` +
        `--delay:${(-Math.random() * t).toFixed(1)}s;` +
        `--drift:${(Math.random() * 160 - 80).toFixed(0)}px;`;
      frag.appendChild(p);
    }
    petalBox.appendChild(frag);
  }

  /* Pause hero animations while the hero is offscreen (saves battery / CPU) */
  if (hero && "IntersectionObserver" in window) {
    new IntersectionObserver(([e]) => hero.classList.toggle("paused", !e.isIntersecting))
      .observe(hero);
  }

  /* ---------- Parallax ----------
     - one passive scroll listener, work batched into requestAnimationFrame
     - only transform: translate3d (GPU), no layout reads inside the loop
     - hero stops updating once scrolled past; band only updates while visible */
  if (!reduceMotion && hero) {
    const heroLayers = [...hero.querySelectorAll("[data-speed]")].map(el => ({
      el, speed: parseFloat(el.dataset.speed) || 0
    }));
    const band = document.querySelector(".band");
    const bandLayers = [...document.querySelectorAll("[data-band-speed]")].map(el => ({
      el, speed: parseFloat(el.dataset.bandSpeed) || 0
    }));

    let heroH = hero.offsetHeight;
    let bandTop = 0, bandH = 0;
    const measure = () => {
      heroH = hero.offsetHeight;
      if (band) {
        const r = band.getBoundingClientRect();
        bandTop = r.top + window.scrollY;
        bandH = r.height;
      }
    };

    let ticking = false;
    let lastHeroY = -1;

    const update = () => {
      ticking = false;
      const y = window.scrollY;
      const vh = window.innerHeight;

      const heroY = Math.min(y, heroH);
      if (heroY !== lastHeroY) {
        lastHeroY = heroY;
        for (const l of heroLayers) {
          l.el.style.transform = `translate3d(0, ${(heroY * l.speed).toFixed(1)}px, 0)`;
        }
      }

      if (band && y + vh > bandTop && y < bandTop + bandH) {
        const center = y + vh / 2 - (bandTop + bandH / 2);
        for (const l of bandLayers) {
          l.el.style.transform = `translate3d(0, ${(center * l.speed).toFixed(1)}px, 0)`;
        }
      }
    };

    const onScroll = () => {
      if (!ticking) { ticking = true; requestAnimationFrame(update); }
    };

    measure();
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", () => { measure(); onScroll(); }, { passive: true });
    window.addEventListener("load", () => { measure(); onScroll(); });
  }

  /* ---------- Reveal on scroll ---------- */
  const revealEls = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window && !reduceMotion) {
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) {
        if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
      }
    }, { threshold: 0.15, rootMargin: "0px 0px -40px 0px" });
    revealEls.forEach(el => io.observe(el));
  } else {
    revealEls.forEach(el => el.classList.add("in"));
  }

  /* ---------- RSVP form ---------- */
  const form = document.getElementById("rsvp-form");
  if (!form) return;
  const yesOnly = document.getElementById("yes-only");
  const errorEl = document.getElementById("form-error");
  const submitBtn = document.getElementById("submit-btn");
  const thanks = document.getElementById("thanks");

  form.addEventListener("change", (e) => {
    if (e.target.name === "attending") {
      yesOnly.hidden = e.target.value !== "yes";
      errorEl.textContent = "";
    }
  });

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    errorEl.textContent = "";

    const fd = new FormData(form);
    const name = (fd.get("name") || "").toString().trim();
    const email = (fd.get("email") || "").toString().trim();
    const attending = fd.get("attending");
    const nameInput = form.elements.name;
    const emailInput = form.elements.email;

    nameInput.removeAttribute("aria-invalid");
    emailInput.removeAttribute("aria-invalid");

    if (!name) {
      nameInput.setAttribute("aria-invalid", "true");
      errorEl.textContent = "Please enter your name.";
      nameInput.focus();
      return;
    }
    if (email && !emailInput.checkValidity()) {
      emailInput.setAttribute("aria-invalid", "true");
      errorEl.textContent = "That email doesn't look quite right.";
      emailInput.focus();
      return;
    }
    if (!attending) {
      errorEl.textContent = "Please let us know if you'll be attending.";
      return;
    }

    const isYes = attending === "yes";
    const payload = {
      name,
      email,
      attending: isYes ? "Yes" : "No",
      guests: isYes ? Number(fd.get("guests")) || 1 : 0,
      dietary: isYes ? (fd.get("dietary") || "").toString().trim() : "",
      message: (fd.get("message") || "").toString().trim()
    };

    submitBtn.disabled = true;
    submitBtn.textContent = "Sending…";

    try {
      await RSVP_API.submit(payload);
      form.hidden = true;
      document.querySelectorAll(".rsvp-card > .script, .rsvp-card > h2, .rsvp-card > .muted")
        .forEach(el => { el.hidden = true; });
      thanks.hidden = false;
      document.getElementById("thanks-title").textContent = isYes
        ? `We can't wait to celebrate with you, ${name.split(" ")[0]}!`
        : `We'll miss you, ${name.split(" ")[0]}.`;
      document.getElementById("thanks-msg").textContent = isYes
        ? "Your RSVP is saved. Don't forget to share your photos on the day with #REDENakayJosefa."
        : "Thank you for letting us know. You'll be in our hearts on the day.";
      thanks.focus();
    } catch (err) {
      console.error(err);
      errorEl.textContent = "Something went wrong sending your RSVP. Please try again.";
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = "Send RSVP";
    }
  });
})();
