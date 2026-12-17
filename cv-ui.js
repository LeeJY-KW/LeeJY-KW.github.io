// Shared interaction effects for the CV designs. Every effect respects prefers-reduced-motion.
(function () {
  const reduce = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Role line that types, holds, erases, then moves to the next role.
  function typeRoles(el, roles) {
    if (!el || !roles || !roles.length) return;
    if (reduce()) { el.textContent = roles[0]; return; }
    let i = 0, j = 0, del = false;
    (function tick() {
      const word = roles[i];
      j += del ? -1 : 1;
      el.textContent = word.slice(0, j);
      let wait = del ? 40 : 90;
      if (!del && j === word.length) { del = true; wait = 1900; }
      else if (del && j === 0) { del = false; i = (i + 1) % roles.length; wait = 320; }
      setTimeout(tick, wait);
    })();
  }

  function reveals(selector = ".reveal") {
    const els = document.querySelectorAll(selector);
    if (reduce() || !("IntersectionObserver" in window)) { els.forEach((e) => e.classList.add("in")); return; }
    const io = new IntersectionObserver((entries) => entries.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
    }), { rootMargin: "0px 0px -8% 0px" });
    els.forEach((e) => io.observe(e));
  }

  function countUp(selector = "[data-count]") {
    const els = document.querySelectorAll(selector);
    if (reduce()) return;
    const io = new IntersectionObserver((entries) => entries.forEach((e) => {
      if (!e.isIntersecting) return;
      io.unobserve(e.target);
      const el = e.target, to = Number(el.dataset.count) || 0, t0 = performance.now();
      (function step(now) {
        const p = Math.min(1, (now - t0) / 900);
        el.textContent = Math.round(to * (1 - Math.pow(1 - p, 3)));
        if (p < 1) requestAnimationFrame(step);
      })(t0);
    }), { threshold: .6 });
    els.forEach((el) => { el.textContent = "0"; io.observe(el); });
  }

  // Grows bars to their data-value once they scroll into view.
  function bars(selector = "[data-bar]") {
    const els = document.querySelectorAll(selector);
    const fill = (el) => { el.style.setProperty("--w", `${el.dataset.bar}%`); };
    if (reduce() || !("IntersectionObserver" in window)) { els.forEach(fill); return; }
    const io = new IntersectionObserver((entries) => entries.forEach((e) => {
      if (e.isIntersecting) { fill(e.target); io.unobserve(e.target); }
    }), { threshold: .4 });
    els.forEach((el) => io.observe(el));
  }

  // Filter chips: buttons with data-f, items with data-c, optional groups hidden when empty.
  function chips(root, itemSel, groupSel) {
    if (!root) return;
    const buttons = [...root.querySelectorAll("[data-f]")];
    buttons.forEach((b) => b.addEventListener("click", () => {
      const f = b.dataset.f;
      buttons.forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
      document.querySelectorAll(itemSel).forEach((it) => it.classList.toggle("hide", f !== "all" && it.dataset.c !== f));
      if (groupSel) document.querySelectorAll(groupSel).forEach((g) => g.classList.toggle("hide", !g.querySelector(`${itemSel}:not(.hide)`)));
    }));
  }

  // Scroll-spy: marks the nav link whose section sits in the middle of the viewport.
  function spy(linkSel, attr = "data-id") {
    const links = [...document.querySelectorAll(linkSel)];
    const set = (id) => links.forEach((a) => {
      const on = a.getAttribute(attr) === id;
      a.classList.toggle("on", on);
      on ? a.setAttribute("aria-current", "true") : a.removeAttribute("aria-current");
    });
    const io = new IntersectionObserver((entries) => entries.forEach((e) => { if (e.isIntersecting) set(e.target.id); }),
      { rootMargin: "-40% 0px -55% 0px" });
    links.forEach((a) => { const s = document.getElementById(a.getAttribute(attr)); if (s) io.observe(s); });
    if (links[0]) set(links[0].getAttribute(attr));
  }

  // Copy buttons: data-copy holds the id of a <pre>/<template> with the text.
  function copyButtons() {
    document.addEventListener("click", async (e) => {
      const b = e.target.closest("[data-copy]");
      if (!b) return;
      const src = document.getElementById(b.dataset.copy);
      const text = src ? (src.content ? src.content.textContent : src.textContent) : "";
      const label = b.querySelector(".lbl") || b;
      const old = label.textContent;
      let ok = false;
      try { await navigator.clipboard.writeText(text.trim()); ok = true; }
      catch {
        // Fallback for pages or browsers that block the async clipboard API.
        const ta = document.createElement("textarea");
        ta.value = text.trim(); ta.setAttribute("readonly", ""); ta.style.cssText = "position:fixed;opacity:0";
        document.body.appendChild(ta); ta.select();
        try { ok = document.execCommand("copy"); } catch {}
        ta.remove();
      }
      label.textContent = ok ? "복사됨" : "복사 실패";
      b.classList.add("done");
      setTimeout(() => { label.textContent = old; b.classList.remove("done"); }, 1600);
    });
  }

  // Soft light that follows the pointer; writes --mx/--my on the target element.
  function spotlight(target = document.documentElement) {
    if (reduce() || matchMedia("(pointer: coarse)").matches) return;
    let raf = null, x = 0, y = 0;
    addEventListener("pointermove", (e) => {
      x = e.clientX; y = e.clientY;
      if (raf) return;
      raf = requestAnimationFrame(() => { target.style.setProperty("--mx", `${x}px`); target.style.setProperty("--my", `${y}px`); raf = null; });
    }, { passive: true });
  }

  // Light/dark toggle that remembers the choice; falls back to the OS setting.
  function theme(button, def = "dark") {
    const root = document.documentElement;
    let saved = null;
    try { saved = localStorage.getItem("cv-theme"); } catch {}
    const apply = (t) => {
      root.dataset.theme = t;
      if (button) {
        button.setAttribute("aria-pressed", String(t === "light"));
        button.setAttribute("aria-label", t === "light" ? "어두운 화면으로 바꾸기" : "밝은 화면으로 바꾸기");
      }
    };
    apply(saved || def);
    if (button) button.addEventListener("click", () => {
      const t = root.dataset.theme === "light" ? "dark" : "light";
      apply(t);
      try { localStorage.setItem("cv-theme", t); } catch {}
    });
  }

  function toTop(button) {
    if (!button) return;
    const onScroll = () => button.classList.toggle("show", scrollY > innerHeight * .6);
    addEventListener("scroll", onScroll, { passive: true }); onScroll();
    button.addEventListener("click", () => scrollTo({ top: 0, behavior: reduce() ? "auto" : "smooth" }));
  }

  // Thin reading-progress bar along the top edge.
  function progress(bar) {
    if (!bar) return;
    const onScroll = () => {
      const h = document.documentElement.scrollHeight - innerHeight;
      bar.style.transform = `scaleX(${h > 0 ? Math.min(1, scrollY / h) : 0})`;
    };
    addEventListener("scroll", onScroll, { passive: true }); onScroll();
  }

  // Media viewer: a YouTube preview loads the real player only when clicked (privacy-enhanced
  // domain, nothing from YouTube runs before that); tabs switch between videos and photos and
  // put any playing video back to its preview so two never play at once.
  function media() {
    if (media.bound) return;
    media.bound = true;
    document.addEventListener("click", (e) => {
      const yt = e.target.closest(".yt[data-yt]");
      if (yt) {
        const id = yt.dataset.yt;
        if (!/^[\w-]{11}$/.test(id)) return;
        const box = yt.parentElement;
        box._lite = box.innerHTML;
        const f = document.createElement("iframe");
        f.src = `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0&playsinline=1`;
        f.title = yt.getAttribute("aria-label") || "YouTube 영상";
        f.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen";
        f.allowFullscreen = true;
        f.referrerPolicy = "strict-origin-when-cross-origin";
        box.replaceChildren(f);
        return;
      }
      const tab = e.target.closest(".mtabs [data-m]");
      if (!tab) return;
      const m = tab.closest(".media");
      m.querySelectorAll(".mtabs [data-m]").forEach((b) => b.setAttribute("aria-pressed", String(b === tab)));
      m.querySelectorAll(".mpane").forEach((pane) => {
        const on = pane.dataset.i === tab.dataset.m;
        pane.hidden = !on;
        const box = pane.querySelector(".mbox");
        if (!on && box && box._lite) { box.innerHTML = box._lite; box._lite = null; }
      });
    });
  }

  window.CVUI = { reduce, typeRoles, reveals, countUp, bars, chips, spy, copyButtons, spotlight, theme, toTop, progress, media };
})();
