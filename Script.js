/* =========================================================
   Manoj Kumar S — Portfolio interactions
   Modules: split text · reveal · counters · typed text
            header + scroll-spy · scroll loop (progress, parallax,
            timeline, back-to-top) · tilt · spotlight · magnetic
            hero particles · mobile menu
   ========================================================= */
(() => {
  "use strict";

  const $ = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));
  const clamp = (v, a, b) => Math.min(Math.max(v, a), b);

  const root = document.documentElement;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = window.matchMedia(
    "(hover: hover) and (pointer: fine)",
  ).matches;
  const hasIO = "IntersectionObserver" in window;

  /* ---------- Elements ---------- */
  const header = $("#siteHeader");
  const nav = $("#mainNav");
  const toggle = $("#menuToggle");
  const indicator = $(".nav-indicator", nav || document);
  const progressBar = $("#scrollProgress");
  const hero = $("#home");
  const heroArt = $("#heroArt");
  const stage = $("#artStage");
  const toTop = $("#toTop");
  const ringFg = toTop ? $(".ring-fg", toTop) : null;
  const timeline = $("#timeline");
  const tlFill = $("#timelineFill");

  /* ---------- Small utilities ---------- */
  const yearEl = $("#year");
  if (yearEl) yearEl.textContent = new Date().getFullYear();

  // Hide images that fail to load instead of showing a broken icon
  // Missing artwork gets a neutral placeholder (once) so layouts never collapse into empty boxes
  const svgURI = (body) =>
    "data:image/svg+xml," +
    encodeURIComponent(
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300">' +
        body +
        "</svg>",
    );
  const gear = (bg) =>
    svgURI(
      bg +
        '<g fill="none" stroke="#2a0f6e" stroke-width="10" opacity=".45"><circle cx="200" cy="150" r="62" stroke-dasharray="16 11"/><circle cx="200" cy="150" r="46"/><circle cx="200" cy="150" r="14"/></g>',
    );
  const PH_GEAR = gear('<rect width="400" height="300" fill="#f4f1fc"/>');
  const PH_GEAR_BARE = gear("");
  const PH_MK = svgURI(
    '<rect width="400" height="300" fill="#f4f1fc"/><text x="200" y="178" font-family="Arial" font-size="96" font-weight="800" text-anchor="middle" fill="#2a0f6e" opacity=".6">MK</text>',
  );
  const markMissing = (img) => {
    if (img.dataset.fallback) {
      img.classList.add("is-missing");
      return;
    }
    img.dataset.fallback = "1";
    img.removeAttribute("loading");
    img.src = img.closest(".about-portrait")
      ? PH_MK
      : img.closest(".art-stage")
        ? PH_GEAR_BARE
        : PH_GEAR;
  };
  document.addEventListener(
    "error",
    (e) => {
      if (e.target && e.target.tagName === "IMG") markMissing(e.target);
    },
    true,
  );
  $$("img").forEach((img) => {
    if (img.complete && img.naturalWidth === 0) markMissing(img);
  });

  /* ---------- Split heading into animated characters ---------- */
  function splitText(el) {
    let i = 0;
    el.setAttribute("aria-label", el.textContent.trim().replace(/\s+/g, " "));
    const walk = (node) => {
      Array.from(node.childNodes).forEach((child) => {
        if (child.nodeType === 3) {
          const frag = document.createDocumentFragment();
          child.textContent.split(/(\s+)/).forEach((part) => {
            if (!part) return;
            if (/^\s+$/.test(part)) {
              frag.appendChild(document.createTextNode(" "));
              return;
            }
            const word = document.createElement("span");
            word.className = "word";
            word.setAttribute("aria-hidden", "true");
            Array.from(part).forEach((ch) => {
              const c = document.createElement("span");
              c.className = "char";
              c.style.setProperty("--i", i++);
              c.textContent = ch;
              word.appendChild(c);
            });
            frag.appendChild(word);
          });
          child.replaceWith(frag);
        } else if (child.nodeType === 1) {
          walk(child);
        }
      });
    };
    walk(el);
  }
  $$("[data-split]").forEach(splitText);

  /* ---------- Scroll reveal ---------- */
  function initReveal() {
    const els = $$("[data-reveal], [data-split]");
    if (!hasIO) {
      els.forEach((el) => el.classList.add("in"));
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("in");
            io.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.14, rootMargin: "0px 0px -6% 0px" },
    );
    els.forEach((el) => io.observe(el));
  }

  /* ---------- Animated counters ---------- */
  function initCounters() {
    const els = $$("[data-count]");
    if (!els.length) return;
    const run = (el) => {
      const target = parseFloat(el.dataset.count) || 0;
      const suffix = el.dataset.suffix || "";
      if (reduce) {
        el.textContent = target + suffix;
        return;
      }
      const dur = 1800;
      const t0 = performance.now();
      const tick = (now) => {
        const p = Math.min((now - t0) / dur, 1);
        const eased = p === 1 ? 1 : 1 - Math.pow(2, -10 * p);
        el.textContent = Math.round(target * eased) + suffix;
        if (p < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    };
    if (!hasIO) {
      els.forEach((el) => {
        el.textContent = el.dataset.count + (el.dataset.suffix || "");
      });
      return;
    }
    if (!reduce)
      els.forEach((el) => {
        el.textContent = "0" + (el.dataset.suffix || "");
      });
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            run(entry.target);
            io.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.6 },
    );
    els.forEach((el) => io.observe(el));
  }

  /* ---------- Typewriter ---------- */
  function initTyped() {
    const el = $("#typed");
    if (!el) return;
    const words = (el.dataset.words || "")
      .split("|")
      .map((s) => s.trim())
      .filter(Boolean);
    if (!words.length) return;
    if (reduce) {
      el.textContent = words[0];
      return;
    }
    let w = 0,
      c = 0,
      deleting = false;
    const tick = () => {
      const word = words[w];
      el.textContent = word.slice(0, c);
      if (!deleting && c === word.length) {
        deleting = true;
        setTimeout(tick, 1700);
        return;
      }
      if (deleting && c === 0) {
        deleting = false;
        w = (w + 1) % words.length;
        setTimeout(tick, 380);
        return;
      }
      c += deleting ? -1 : 1;
      setTimeout(tick, deleting ? 35 : 75);
    };
    el.textContent = "";
    tick();
  }

  /* ---------- Mobile menu ---------- */
  let menuOpen = false;
  function setMenu(open) {
    menuOpen = open;
    if (nav) nav.classList.toggle("open", open);
    if (toggle) {
      toggle.setAttribute("aria-expanded", String(open));
      toggle.setAttribute(
        "aria-label",
        open ? "Close navigation" : "Open navigation",
      );
    }
    if (open && header) header.classList.remove("hide");
  }
  if (toggle && nav) {
    toggle.addEventListener("click", () => setMenu(!menuOpen));
    nav.addEventListener("click", (e) => {
      if (e.target.closest("a")) setMenu(false);
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && menuOpen) setMenu(false);
    });
    document.addEventListener("click", (e) => {
      if (menuOpen && !nav.contains(e.target) && !toggle.contains(e.target))
        setMenu(false);
    });
  }

  /* ---------- Nav indicator + scroll-spy ---------- */
  const navLinks = nav ? $$('a[href^="#"]', nav) : [];
  const spyTargets = navLinks
    .map((a) => ({ a, el: $(a.getAttribute("href")) }))
    .filter((t) => t.el)
    .sort((x, y) =>
      x.el.compareDocumentPosition(y.el) & Node.DOCUMENT_POSITION_FOLLOWING
        ? -1
        : 1,
    );
  let activeLink = null;

  function moveIndicator(link) {
    if (!indicator || !link) return;
    indicator.style.width = link.offsetWidth + "px";
    indicator.style.transform = "translateX(" + link.offsetLeft + "px)";
  }
  function setActive(link) {
    if (!link || link === activeLink) return;
    activeLink = link;
    navLinks.forEach((a) => a.classList.toggle("active", a === link));
    moveIndicator(link);
  }
  function spy() {
    if (!spyTargets.length) return;
    const probe = window.innerHeight * 0.4;
    let current = spyTargets[0];
    spyTargets.forEach((t) => {
      if (t.el.getBoundingClientRect().top <= probe) current = t;
    });
    const atBottom =
      window.innerHeight + window.scrollY >=
      document.documentElement.scrollHeight - 4;
    if (atBottom) current = spyTargets[spyTargets.length - 1];
    setActive(current.a);
  }

  /* ---------- Scroll loop (one rAF per frame) ---------- */
  const parallaxItems = $$("[data-parallax]").map((el) => ({
    el,
    speed: parseFloat(el.dataset.parallax) || 0,
    parent: el.parentElement,
  }));
  const rotateItems = $$("[data-rotate]").map((el) => ({
    el,
    speed: parseFloat(el.dataset.rotate) || 0,
  }));
  const tlItems = $$(".timeline-item");
  const RING = 131.95;
  let lastY = window.scrollY;
  let lastHs = -1;
  let ticking = false;

  function update() {
    ticking = false;
    const y = window.scrollY;
    const vh = window.innerHeight;
    const max = Math.max(document.documentElement.scrollHeight - vh, 1);
    const p = clamp(y / max, 0, 1);

    // progress bar
    if (progressBar)
      progressBar.style.transform = "scaleX(" + p.toFixed(4) + ")";

    // header: glass on scroll, hide on scroll down, show on scroll up
    if (header) {
      header.classList.toggle("scrolled", y > 30);
      const delta = y - lastY;
      if (!menuOpen) {
        if (delta > 6 && y > 260) header.classList.add("hide");
        else if (delta < -6 || y <= 260) header.classList.remove("hide");
      }
      if (Math.abs(delta) > 6) lastY = y;
    }

    // hero fade-out as you scroll away
    if (hero) {
      const hs = clamp(y / (hero.offsetHeight * 0.8), 0, 1);
      if (Math.abs(hs - lastHs) > 0.002) {
        hero.style.setProperty("--hs", hs.toFixed(3));
        lastHs = hs;
      }
    }

    // parallax + scroll-linked rotation
    if (!reduce) {
      parallaxItems.forEach((item) => {
        const r = item.parent.getBoundingClientRect();
        if (r.bottom < -300 || r.top > vh + 300) return;
        const c = r.top + r.height / 2 - vh / 2;
        item.el.style.setProperty("--py", (-c * item.speed).toFixed(1) + "px");
      });
      rotateItems.forEach((item) =>
        item.el.style.setProperty("--rot", (y * item.speed).toFixed(1) + "deg"),
      );
    }

    // timeline draws itself as it scrolls into view
    if (timeline && tlFill) {
      const r = timeline.getBoundingClientRect();
      const fill = clamp(vh * 0.6 - r.top, 0, r.height);
      tlFill.style.height = fill.toFixed(1) + "px";
      tlItems.forEach((item) => {
        const dot = $(".timeline-dot", item);
        if (!dot) return;
        const dotCenter = item.offsetTop + dot.offsetTop + dot.offsetHeight / 2;
        item.classList.toggle("reached", fill + 10 >= dotCenter);
      });
    }

    // back-to-top with progress ring
    if (toTop) {
      toTop.classList.toggle("show", y > 700);
      if (ringFg) ringFg.style.strokeDashoffset = (RING * (1 - p)).toFixed(2);
    }

    spy();
  }
  function onScroll() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(update);
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  if (toTop)
    toTop.addEventListener("click", () =>
      window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" }),
    );

  /* ---------- Card tilt, spotlight, magnetic buttons ---------- */
  if (finePointer) {
    $$(".spot").forEach((el) => {
      el.addEventListener("pointermove", (e) => {
        const r = el.getBoundingClientRect();
        el.style.setProperty("--mx", e.clientX - r.left + "px");
        el.style.setProperty("--my", e.clientY - r.top + "px");
      });
    });
  }

  if (finePointer && !reduce) {
    $$("[data-tilt]").forEach((el) => {
      const max = parseFloat(el.dataset.tilt) || 8;
      el.addEventListener("pointermove", (e) => {
        const r = el.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width;
        const y = (e.clientY - r.top) / r.height;
        el.style.transform =
          "perspective(900px) rotateX(" +
          ((0.5 - y) * max).toFixed(2) +
          "deg) rotateY(" +
          ((x - 0.5) * max).toFixed(2) +
          "deg) translateY(var(--lift, 0px))";
      });
      el.addEventListener("pointerleave", () => {
        el.style.transform = "";
      });
    });

    $$("[data-magnetic]").forEach((el) => {
      el.addEventListener("pointermove", (e) => {
        const r = el.getBoundingClientRect();
        const dx = e.clientX - (r.left + r.width / 2);
        const dy = e.clientY - (r.top + r.height / 2);
        el.style.translate =
          (dx * 0.22).toFixed(1) + "px " + (dy * 0.3).toFixed(1) + "px";
      });
      el.addEventListener("pointerleave", () => {
        el.style.translate = "";
      });
    });

    // hero artwork follows the pointer in 3D
    if (hero && stage) {
      hero.addEventListener("pointermove", (e) => {
        const r = hero.getBoundingClientRect();
        const nx = (e.clientX - r.left) / r.width - 0.5;
        const ny = (e.clientY - r.top) / r.height - 0.5;
        stage.style.transform =
          "perspective(1000px) rotateY(" +
          (nx * 12).toFixed(2) +
          "deg) rotateX(" +
          (-ny * 10).toFixed(2) +
          "deg)";
      });
      hero.addEventListener("pointerleave", () => {
        stage.style.transform = "";
      });
    }
  }

  /* ---------- Hero particle network ---------- */
  const particles = (function initParticles() {
    const canvas = $("#heroCanvas");
    if (!canvas || reduce || !canvas.getContext) return null;
    const ctx = canvas.getContext("2d");
    const LINK = 130;
    const mouse = { x: -9999, y: -9999 };
    let w = 0,
      h = 0,
      parts = [],
      raf = 0,
      running = false,
      inView = true;

    function resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const r = canvas.getBoundingClientRect();
      w = r.width;
      h = r.height;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const n = clamp(Math.round((w * h) / 18000), 18, 64);
      parts = Array.from({ length: n }, () => ({
        x: Math.random() * w,
        y: Math.random() * h,
        vx: (Math.random() - 0.5) * 0.35,
        vy: (Math.random() - 0.5) * 0.35,
        r: Math.random() * 1.6 + 0.8,
      }));
    }

    function frame() {
      if (!running) return;
      ctx.clearRect(0, 0, w, h);
      for (let i = 0; i < parts.length; i++) {
        const p = parts[i];
        p.x += p.vx;
        p.y += p.vy;
        if (p.x < 0 || p.x > w) p.vx *= -1;
        if (p.y < 0 || p.y > h) p.vy *= -1;
        const dx = p.x - mouse.x,
          dy = p.y - mouse.y,
          d2 = dx * dx + dy * dy;
        if (d2 < 16000) {
          const d = Math.sqrt(d2) || 1;
          p.x += (dx / d) * 1.1;
          p.y += (dy / d) * 1.1;
        }
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(8,116,185,.55)";
        ctx.fill();
        for (let j = i + 1; j < parts.length; j++) {
          const q = parts[j];
          const ax = p.x - q.x,
            ay = p.y - q.y,
            dd = ax * ax + ay * ay;
          if (dd < LINK * LINK) {
            ctx.strokeStyle =
              "rgba(8,116,185," +
              (0.22 * (1 - Math.sqrt(dd) / LINK)).toFixed(3) +
              ")";
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(p.x, p.y);
            ctx.lineTo(q.x, q.y);
            ctx.stroke();
          }
        }
      }
      raf = requestAnimationFrame(frame);
    }
    function start() {
      if (running || !inView || document.hidden) return;
      running = true;
      raf = requestAnimationFrame(frame);
    }
    function stop() {
      running = false;
      cancelAnimationFrame(raf);
    }

    resize();
    if (hasIO) {
      new IntersectionObserver((entries) => {
        inView = entries[0].isIntersecting;
        inView ? start() : stop();
      }).observe(canvas);
    } else {
      start();
    }
    document.addEventListener("visibilitychange", () =>
      document.hidden ? stop() : start(),
    );
    if (hero && finePointer) {
      hero.addEventListener("pointermove", (e) => {
        const r = canvas.getBoundingClientRect();
        mouse.x = e.clientX - r.left;
        mouse.y = e.clientY - r.top;
      });
      hero.addEventListener("pointerleave", () => {
        mouse.x = -9999;
        mouse.y = -9999;
      });
    }
    return { resize };
  })();

  /* ---------- Resize ---------- */
  let resizeTimer = 0;
  window.addEventListener("resize", () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      if (particles) particles.resize();
      moveIndicator(activeLink);
      onScroll();
    }, 120);
  });

  /* ---------- Boot: start animations ---------- */
  let started = false;
  function start() {
    if (started) return;
    started = true;
    // animations are booting, so cancel the "show everything" failsafe from <head>
    clearTimeout(window.__revealFailsafe);
    root.classList.add("loaded");
    initReveal();
    initCounters();
    initTyped();
  }

  const realign = () => {
    moveIndicator(activeLink);
  };
  window.addEventListener("load", realign, { once: true });
  if (document.fonts && document.fonts.ready)
    document.fonts.ready.then(realign);

  update(); // set initial state (header, nav indicator, progress)
  moveIndicator(activeLink);

  requestAnimationFrame(start);
})();
/* ===== Layout extras: services highlight, portfolio carousel, email form ===== */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));

  // Services: hovered / focused / tapped card becomes the highlighted (orange) one
  const cards = $$(".svc");
  cards.forEach((c) =>
    ["mouseenter", "focus", "click"].forEach((ev) =>
      c.addEventListener(ev, () =>
        cards.forEach((o) => o.classList.toggle("active", o === c)),
      ),
    ),
  );

  // Portfolio carousel
  const track = $("#pfTrack");
  if (track) {
    const slides = $$(".pf-slide", track);
    const tags = $("#pfTags"),
      title = $("#pfTitle"),
      desc = $("#pfDesc");
    let idx = 0;
    const show = (i) => {
      idx = Math.max(0, Math.min(slides.length - 1, i));
      slides.forEach((s, n) =>
        s.classList.toggle(
          "on",
          n === idx || (n === idx + 1 && window.innerWidth > 900),
        ),
      );
      const s = slides[idx];
      title.textContent = s.dataset.title;
      desc.textContent = s.dataset.desc;
      tags.innerHTML = "";
      s.dataset.tags.split("|").forEach((t) => {
        const sp = document.createElement("span");
        sp.textContent = t;
        tags.appendChild(sp);
      });
    };
    const go = (i) => {
      show(i);
      track.scrollTo({
        left: slides[idx].offsetLeft - track.offsetLeft,
        behavior: "smooth",
      });
    };
    $("#pfPrev").addEventListener("click", () => go(idx - 1));
    $("#pfNext").addEventListener("click", () => go(idx + 1));
    slides.forEach((s, n) => s.addEventListener("click", () => go(n)));
    let t;
    track.addEventListener(
      "scroll",
      () => {
        clearTimeout(t);
        t = setTimeout(() => {
          const left = track.scrollLeft;
          let best = 0,
            d = Infinity;
          slides.forEach((s, n) => {
            const dd = Math.abs(s.offsetLeft - track.offsetLeft - left);
            if (dd < d) {
              d = dd;
              best = n;
            }
          });
          show(best);
        }, 90);
      },
      { passive: true },
    );
    show(0);
  }

  // "Send Message" opens the visitor's mail app, addressed to Manoj, with every field filled in
  // (no backend needed). For direct delivery without a mail app, swap this for Formspree / Web3Forms.
  const form = $("#ideaForm");
  if (form)
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const name = form.elements.name.value.trim();
      const mail = form.elements.email.value.trim();
      const msg = form.elements.message.value.trim();
      location.href =
        "mailto:manojkumar22032005@gmail.com?subject=" +
        encodeURIComponent("Portfolio enquiry from " + name) +
        "&body=" +
        encodeURIComponent(
          "Hi Manoj,\n\n" + msg + "\n\n— " + name + "\n" + mail,
        );
    });
})();