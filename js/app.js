(() => {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

  /* ---------- Language ---------- */
  const params = new URLSearchParams(location.search);
  const browserLang = (navigator.language || "ru").toLowerCase();
  let lang = params.get("lang") || localStorage.getItem("lang") ||
    (browserLang.startsWith("uz") ? "uz" : browserLang.startsWith("ru") ? "ru" : "en");
  if (!I18N[lang]) lang = "ru";

  const t = (key, vars = {}) =>
    (I18N[lang][key] ?? I18N.ru[key] ?? key).replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? "");

  const money = (n) => {
    if (lang === "ru") return new Intl.NumberFormat("ru-RU").format(n) + " ₽";
    if (lang === "uz") return new Intl.NumberFormat("ru-RU").format(n) + " söm";
    return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(n);
  };
  const TITLES = {
    ru: "Ритм — здоровый образ жизни в вашем темпе",
    en: "Rhythm — a healthy lifestyle at your own pace",
    uz: "Ritm — öz sur'atingizda soğlom turmuş tarzi"
  };

  function applyStatic() {
    document.documentElement.lang = lang;
    document.title = TITLES[lang];
    $$("[data-i18n]").forEach(el => { el.textContent = t(el.dataset.i18n); });
    $$("[data-i18n-aria]").forEach(el => el.setAttribute("aria-label", t(el.dataset.i18nAria)));
    $$("[data-i18n-ph]").forEach(el => el.setAttribute("placeholder", t(el.dataset.i18nPh)));
    $$(".lang button").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.lang === lang)));
    $$("[data-social]").forEach(a => { a.href = SOCIAL[a.dataset.social].url; });
    $(".logo").setAttribute("aria-label", t("brand"));
    $("#menuBtn").setAttribute("aria-label", menuOpen ? t("menu.close") : t("menu"));
    $(".menu-label").textContent = menuOpen ? t("menu.close") : t("menu");
  }

  function setLang(next) {
    lang = next;
    localStorage.setItem("lang", lang);
    const url = new URL(location);
    url.searchParams.set("lang", lang);
    history.replaceState(null, "", url);
    renderAll();
  }
  $$(".lang button").forEach(b => b.addEventListener("click", () => setLang(b.dataset.lang)));

  /* ---------- Hero photo ---------- */
  $("#heroImg").src = HERO_IMAGE;

  /* ---------- Header + full-screen menu ---------- */
  const header = $(".site-header");
  const hero = $("#hero");
  const menu = $("#menu"), menuBtn = $("#menuBtn");
  let menuOpen = false;

  function paintHeader() {
    const overHero = hero.getBoundingClientRect().bottom > 76;
    header.classList.toggle("light", menuOpen || overHero);
    $("#toTop").classList.toggle("on", scrollY > innerHeight * 1.2 && !menuOpen);
  }
  function setMenu(open) {
    menuOpen = open;
    menu.classList.toggle("on", open);
    menu.setAttribute("aria-hidden", String(!open));
    menuBtn.setAttribute("aria-expanded", String(open));
    document.body.classList.toggle("menu-open", open);
    $(".menu-label").textContent = open ? t("menu.close") : t("menu");
    menuBtn.setAttribute("aria-label", open ? t("menu.close") : t("menu"));
    paintHeader();
    if (open) setTimeout(() => $(".menu-nav a")?.focus({ preventScroll: true }), 300);
  }
  $$(".menu-nav a").forEach((a, i) => a.style.setProperty("--i", i));
  menuBtn.addEventListener("click", () => setMenu(!menuOpen));
  menu.addEventListener("click", e => { if (e.target.closest("a[href^='#']")) setMenu(false); });
  addEventListener("keydown", e => { if (e.key === "Escape" && menuOpen) { setMenu(false); menuBtn.focus(); } });

  /* ---------- Day dial ---------- */
  const C = 200, R = 150;
  const polar = (hour, r = R) => {
    const a = (hour / 24) * Math.PI * 2 - Math.PI / 2;
    return [C + r * Math.cos(a), C + r * Math.sin(a)];
  };
  const span = s => ((s.to - s.from + 24) % 24) || 24;
  const svgEl = (tag, attrs) => {
    const el = document.createElementNS("http://www.w3.org/2000/svg", tag);
    for (const k in attrs) el.setAttribute(k, attrs[k]);
    return el;
  };
  const fmt = h => String(Math.floor(h) % 24).padStart(2, "0") + ":" + String(Math.round((h % 1) * 60)).padStart(2, "0").replace("60", "00");
  const nowHours = () => { const d = new Date(); return d.getHours() + d.getMinutes() / 60; };
  let dialBuilt = false;
  let sceneStep = 0;        // which part of the day the scroll scene is on (index in DAY_ORDER)
  let hoverSeg = null;      // segment under the mouse, overrides the scene for a moment

  function buildDial() {
    const ticks = $("#dialTicks");
    for (let h = 0; h < 24; h++) {
      const major = h % 6 === 0;
      const [x1, y1] = polar(h, 178), [x2, y2] = polar(h, major ? 168 : 173);
      ticks.append(svgEl("line", { x1, y1, x2, y2, class: "dial-tick" + (major ? " major" : "") }));
      if (major) {
        const [tx, ty] = polar(h, 116);
        const num = svgEl("text", { x: tx, y: ty, class: "dial-num" });
        num.textContent = String(h).padStart(2, "0");
        ticks.append(num);
      }
    }
    const g = $("#dialSegments");
    DAY.forEach((s, i) => {
      const gap = 0.12, len = span(s);
      const [x1, y1] = polar(s.from + gap), [x2, y2] = polar(s.from + len - gap);
      const path = svgEl("path", {
        d: `M ${x1} ${y1} A ${R} ${R} 0 ${len > 12 ? 1 : 0} 1 ${x2} ${y2}`,
        class: "seg", stroke: s.color, tabindex: "0", role: "button", "data-i": i
      });
      g.append(path);
      const L = path.getTotalLength();
      path.style.setProperty("--len", L);
      path.style.strokeDasharray = L;
      path.style.animationDelay = (i * 0.09) + "s";
      path.addEventListener("mouseenter", () => { hoverSeg = i; paintDay(); });
      path.addEventListener("mouseleave", () => { hoverSeg = null; paintDay(); });
      path.addEventListener("click", () => jumpToSeg(i));
      path.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); jumpToSeg(i); } });
    });
    const sun = $("#dialSun");
    sun.append(svgEl("circle", { r: 20, class: "sun-halo", id: "sunHalo" }));
    sun.append(svgEl("circle", { r: 11, class: "sun-dot", id: "sunDot" }));
    dialBuilt = true;
  }

  function placeSun() {
    const [x, y] = polar(nowHours());
    ["#sunHalo", "#sunDot"].forEach(id => { $(id).setAttribute("cx", x); $(id).setAttribute("cy", y); });
  }

  function renderDayList() {
    $("#dayList").innerHTML = DAY_ORDER.map((di, k) => {
      const s = DAY[di];
      return `<li data-k="${k}" style="--c:${s.color}"><time>${fmt(s.from)}–${fmt(s.to)}</time><b>${s[lang][0]}</b><span class="tip">${s[lang][1]}</span></li>`;
    }).join("");
  }
  $("#dayList").addEventListener("click", e => {
    const li = e.target.closest("li");
    if (li) jumpToSeg(DAY_ORDER[+li.dataset.k]);
  });

  /* paint the dial centre, list and mobile tip for the current part of the day */
  function paintDay() {
    const i = hoverSeg ?? DAY_ORDER[sceneStep];
    const s = DAY[i];
    $("#dialTime").textContent = `${fmt(s.from)}–${fmt(s.to)}`;
    $("#dialName").textContent = s[lang][0];
    $("#dialTip").textContent = s[lang][1];
    $("#dayTipMobile").textContent = s[lang][1];
    $("#dial").classList.add("has-active");
    $$(".seg").forEach(p => p.classList.toggle("is-active", +p.dataset.i === i));
    $$("#dayList li").forEach((li, k) => {
      li.classList.toggle("is-on", k === sceneStep);
      li.classList.toggle("is-past", k < sceneStep);
    });
  }

  /* click on a segment or list item: scroll the scene to that hour */
  function jumpToSeg(i) {
    const k = DAY_ORDER.indexOf(i);
    const sec = $("#day");
    const top = sec.getBoundingClientRect().top + scrollY;
    const room = sec.offsetHeight - innerHeight;
    scrollTo({ top: top + room * ((k + .5) / DAY_ORDER.length), behavior: reduceMotion ? "auto" : "smooth" });
  }

  function renderDial() {
    if (!dialBuilt) buildDial();
    placeSun();
    renderDayList();
    paintDay();
  }
  setInterval(placeSun, 60000);

  /* ---------- Scroll scenes: day dial and scan bot stay pinned while you scroll ---------- */
  const sceneProgress = el => {
    const r = el.getBoundingClientRect();
    const room = r.height - innerHeight;
    return room > 0 ? clamp(-r.top / room) : 0;
  };
  let botStep = -1;
  function onScenes() {
    const dp = sceneProgress($("#day"));
    $("#dayBar").style.transform = `scaleX(${dp})`;
    const k = Math.min(DAY_ORDER.length - 1, Math.floor(dp * DAY_ORDER.length));
    if (k !== sceneStep) { sceneStep = k; paintDay(); }

    const bp = sceneProgress($("#bot"));
    $("#botBar").style.transform = `scaleX(${bp})`;
    const step = Math.min(2, Math.floor(bp * 3));
    if (step !== botStep) {
      botStep = step;
      $("#phone").dataset.step = step;
      $$("#botSteps li").forEach((li, n) => li.classList.toggle("is-on", n <= step));
    }
  }
  let ticking = false;
  addEventListener("scroll", () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => { ticking = false; onScenes(); paintHeader(); });
  }, { passive: true });
  addEventListener("resize", () => { onScenes(); paintHeader(); });

  /* ---------- Pillars tabs ---------- */
  let pillar = "sleep";
  const tabs = $$('[role="tab"]');
  function renderPillar(animate) {
    const p = PILLARS[pillar], c = p[lang];
    const panel = $("#panel");
    panel.style.setProperty("--pc", p.color);
    panel.style.setProperty("--pc-soft", p.soft);
    $(".tabs").style.setProperty("--pc", p.color);
    $("#pillarImg").src = p.image;
    $("#pillarImg").alt = c.title;
    $("#pillarTitle").textContent = c.title;
    $("#pillarText").textContent = c.text;
    $("#pillarList").innerHTML = c.list.map(x => `<li>${x}</li>`).join("");
    const link = $("#pillarLink");
    link.textContent = c.cta;
    link.href = p.link;
    tabs.forEach(tb => {
      const on = tb.dataset.pillar === pillar;
      tb.setAttribute("aria-selected", String(on));
      tb.tabIndex = on ? 0 : -1;
      if (on) panel.setAttribute("aria-labelledby", tb.id);
    });
    if (animate && !reduceMotion) { panel.classList.remove("swap"); void panel.offsetWidth; panel.classList.add("swap"); }
  }
  tabs.forEach((tb, idx) => {
    tb.addEventListener("click", () => { pillar = tb.dataset.pillar; renderPillar(true); });
    tb.addEventListener("keydown", e => {
      const dir = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
      if (!dir) return;
      const next = tabs[(idx + dir + tabs.length) % tabs.length];
      next.focus(); next.click();
    });
  });

  /* ---------- Cart ---------- */
  let cart = JSON.parse(localStorage.getItem("cart") || "[]");
  const findItem = id => PRODUCTS.find(p => p.id === id) || PROGRAMS.find(p => p.id === id);
  const itemName = it => Array.isArray(it[lang]) ? it[lang][0] : it[lang].name;
  const itemImage = it => it.image || PILLARS[it.pillar].image;
  const save = () => localStorage.setItem("cart", JSON.stringify(cart));

  function addToCart(id) {
    const line = cart.find(l => l.id === id);
    line ? line.qty++ : cart.push({ id, qty: 1 });
    save(); renderCart();
    const count = $("#cartCount");
    count.classList.remove("bump"); void count.offsetWidth; count.classList.add("bump");
    toast(t("cart.added", { name: itemName(findItem(id)) }));
  }
  function changeQty(id, d) {
    const line = cart.find(l => l.id === id);
    if (!line) return;
    line.qty += d;
    if (line.qty <= 0) cart = cart.filter(l => l !== line);
    save(); renderCart();
  }

  function renderCart() {
    cart = cart.filter(l => findItem(l.id));
    const count = cart.reduce((n, l) => n + l.qty, 0);
    $("#cartCount").textContent = count;
    const total = cart.reduce((s, l) => s + findItem(l.id).price[lang] * l.qty, 0);
    $("#cartTotal").textContent = money(total);
    const list = $("#cartItems");
    if (!cart.length) {
      list.innerHTML = `<li class="cart-empty"><p>${t("cart.empty")}</p><a class="btn btn-ghost" href="#cats" data-close>${t("cart.toShop")}</a></li>`;
    } else {
      list.innerHTML = cart.map(l => {
        const it = findItem(l.id);
        return `<li class="cart-item">
          <img src="${itemImage(it)}" alt="" loading="lazy">
          <div><div class="name">${itemName(it)}</div>
            <div class="qty"><button type="button" data-q="-1" data-id="${l.id}" aria-label="${t("cart.less")}">−</button><span>${l.qty}</span><button type="button" data-q="1" data-id="${l.id}" aria-label="${t("cart.more")}">+</button></div>
          </div>
          <strong>${money(it.price[lang] * l.qty)}</strong>
        </li>`;
      }).join("");
    }
    const limit = FREE_SHIP[lang];
    $("#shipFill").style.width = Math.min(100, (total / limit) * 100) + "%";
    $("#shipText").textContent = total >= limit ? t("cart.shipFree") : t("cart.ship", { sum: money(limit - total) });
    $("#checkout").disabled = !cart.length;
    $("#checkout").style.opacity = cart.length ? 1 : .5;
  }
  $("#cartItems").addEventListener("click", e => {
    const b = e.target.closest("[data-q]");
    if (b) changeQty(b.dataset.id, +b.dataset.q);
    if (e.target.closest("[data-close]")) closeCart();
  });

  const cartEl = $("#cart"), scrim = $("#scrim");
  let lastFocus = null;
  function openCart() {
    if (menuOpen) setMenu(false);
    $("#toast").classList.remove("on");   // the item is visible in the cart, no need for the message
    lastFocus = document.activeElement;
    scrim.hidden = false;
    requestAnimationFrame(() => { scrim.classList.add("on"); cartEl.classList.add("on"); });
    cartEl.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
    setTimeout(() => $("#cartClose").focus(), 60);
  }
  function closeCart() {
    scrim.classList.remove("on"); cartEl.classList.remove("on");
    cartEl.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
    setTimeout(() => { scrim.hidden = true; }, 300);
    lastFocus?.focus();
  }
  $("#cartOpen").addEventListener("click", openCart);
  $("#cartClose").addEventListener("click", closeCart);
  scrim.addEventListener("click", closeCart);
  addEventListener("keydown", e => { if (e.key === "Escape" && cartEl.classList.contains("on")) closeCart(); });
  $("#checkout").addEventListener("click", () => {
    cart = []; save(); renderCart(); closeCart();
    toast(t("cart.done"));
  });

  /* ---------- Programs ---------- */
  function renderPrograms() {
    $("#programList").innerHTML = PROGRAMS.map(p => {
      const c = p[lang];
      return `<article class="program${p.featured ? " featured" : ""}" id="program-${p.id}">
        ${c.badge ? `<span class="badge">${c.badge}</span>` : ""}
        <span class="program-meta">${c.meta}</span>
        <h3>${c.name}</h3>
        <ul>${c.points.map(x => `<li>${x}</li>`).join("")}</ul>
        <div class="program-price"><strong>${money(p.price[lang])}</strong>${p.old ? `<span class="program-old">${money(p.old[lang])}</span>` : ""}</div>
        <button class="btn btn-primary btn-block" type="button" data-add="${p.id}">${t("program.buy")}</button>
      </article>`;
    }).join("");
  }

  /* ---------- Shop by goal (photo cards) ---------- */
  const arrow = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  function renderCats() {
    $("#catGrid").innerHTML = CATEGORIES.map(c => {
      const n = PRODUCTS.filter(p => p.cat === c.id).length;
      return `<button type="button" class="cat" data-cat-go="${c.id}">
        <img src="${c.image}" alt="" loading="lazy">
        <span class="cat-text"><span><span class="cat-title">${t("cats." + c.id)}</span><span class="cat-count">${t("cats.count", { n })}</span></span><span class="cat-arrow">${arrow}</span></span>
      </button>`;
    }).join("");
  }
  $("#catGrid").addEventListener("click", e => {
    const b = e.target.closest("[data-cat-go]");
    if (!b) return;
    setFilter(b.dataset.catGo);
    $("#shop").scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth" });
  });

  /* ---------- New arrivals carousel ---------- */
  const plus = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14" stroke="currentColor" stroke-width="1.8" fill="none" stroke-linecap="round"/></svg>`;
  function renderNew() {
    $("#newTrack").innerHTML = PRODUCTS.filter(p => p.isNew).map(p => {
      const [name, note] = p[lang];
      return `<article class="ncard">
        <div class="product-media"><img src="${p.image}" alt="${name}" loading="lazy" onerror="this.style.opacity=0"><span class="badge-new">${t("new.badge")}</span></div>
        <div class="product-name">${name}</div>
        <div class="product-note">${note}</div>
        <div class="ncard-foot">
          <span class="product-price">${money(p.price[lang])}</span>
          <button type="button" class="btn btn-outline btn-block" data-add="${p.id}">${t("new.add")}</button>
        </div>
      </article>`;
    }).join("");
    updateCarNav();
  }
  const track = $("#newTrack");
  function updateCarNav() {
    const max = track.scrollWidth - track.clientWidth - 4;
    $("#newPrev").disabled = track.scrollLeft <= 4;
    $("#newNext").disabled = track.scrollLeft >= max;
  }
  const step = () => (track.querySelector(".ncard")?.offsetWidth || 280) + 20;
  $("#newPrev").addEventListener("click", () => track.scrollBy({ left: -step() }));
  $("#newNext").addEventListener("click", () => track.scrollBy({ left: step() }));
  track.addEventListener("scroll", () => requestAnimationFrame(updateCarNav), { passive: true });
  addEventListener("resize", updateCarNav);

  /* ---------- Shop catalog ---------- */
  let filter = "all";
  function renderShop() {
    $("#productGrid").innerHTML = PRODUCTS.map(p => {
      const [name, note] = p[lang];
      return `<article class="product" data-cat="${p.cat}" ${filter !== "all" && filter !== p.cat ? "hidden" : ""}>
        <div class="product-media" style="background:${PILLARS[p.cat].soft}">
          <img src="${p.image}" alt="${name}" loading="lazy" onerror="this.style.opacity=0">
          <span class="product-tag">${t("p." + p.cat + ".t")}</span>
          <button class="quick-add" type="button" data-add="${p.id}" aria-label="${t("add")}: ${name}">${plus}</button>
        </div>
        <div class="product-info">
          <div><div class="product-name">${name}</div><div class="product-note">${note}</div></div>
          <div class="product-price">${money(p.price[lang])}</div>
        </div>
      </article>`;
    }).join("");
  }
  function setFilter(f) {
    filter = f;
    $$(".chip").forEach(c => c.classList.toggle("is-active", c.dataset.filter === f));
    $$(".product").forEach(p => {
      p.hidden = filter !== "all" && filter !== p.dataset.cat;
      p.classList.remove("reveal");                     // filtered cards show at once
    });
  }
  $("#filters").addEventListener("click", e => {
    const b = e.target.closest("[data-filter]");
    if (b) setFilter(b.dataset.filter);
  });

  document.addEventListener("click", e => {
    const b = e.target.closest("[data-add]");
    if (!b) return;
    addToCart(b.dataset.add);
    if (b.classList.contains("quick-add")) {
      b.classList.add("added");
      setTimeout(() => b.classList.remove("added"), 900);
    }
  });

  /* ---------- Quiz ---------- */
  let quizStep = 0, answers = [];
  function renderQuiz() {
    const card = $("#quizCard");
    const qs = QUIZ[lang];
    const progress = `<div class="quiz-progress">${qs.map((_, i) => `<span class="${i <= quizStep ? "on" : ""}"></span>`).join("")}</div>`;
    if (quizStep < qs.length) {
      const q = qs[quizStep];
      card.innerHTML = `${progress}<div class="fade">
        <span class="quiz-step">${t("quiz.step", { n: quizStep + 1 })}</span>
        <p class="quiz-q">${q.q}</p>
        <div class="quiz-options">${q.a.map((a, i) => `<button type="button" class="quiz-opt" data-a="${i}">${a[0]}</button>`).join("")}</div>
      </div>`;
      return;
    }
    // Score: pillar votes from Q1 (x2) and Q3
    const votes = { sleep: 0, move: 0, food: 0 };
    votes[QUIZ[lang][0].a[answers[0]][1]] += 2;
    votes[QUIZ[lang][2].a[answers[2]][1]] += 1;
    const best = Object.entries(votes).sort((a, b) => b[1] - a[1])[0][0];
    const prog = PROGRAMS.find(p => p.pillar === best);
    card.innerHTML = `${progress}<div class="quiz-result fade">
        <span class="quiz-step">${t("quiz.result")}</span>
        <h3>${prog[lang].name}</h3>
        <p>${QUIZ.why[lang][best]}</p>
        <p style="margin-top:14px"><strong>${money(prog.price[lang])}</strong> · ${prog[lang].meta}</p>
      </div>
      <div class="quiz-actions">
        <button class="btn btn-primary" type="button" data-add="${prog.id}">${t("program.buy")}</button>
        <button class="btn btn-ghost" type="button" data-restart>${t("quiz.again")}</button>
      </div>`;
  }
  $("#quizCard").addEventListener("click", e => {
    const opt = e.target.closest("[data-a]");
    if (opt) { answers[quizStep] = +opt.dataset.a; quizStep++; renderQuiz(); $("#quizCard button")?.focus({ preventScroll: true }); }
    if (e.target.closest("[data-restart]")) { quizStep = 0; answers = []; renderQuiz(); }
  });

  /* ---------- Stories & journal ---------- */
  function renderStories() {
    $("#stories").innerHTML = STORIES.map(s => {
      const [quote, who, prog] = s[lang];
      return `<figure class="story"><blockquote>${quote}</blockquote>
        <footer><span class="avatar" aria-hidden="true">${s.initials}</span><span class="who">${who}<span>${prog}</span></span></footer></figure>`;
    }).join("");
  }
  function renderJournal() {
    $("#journalGrid").innerHTML = ARTICLES.map(a => {
      const [cat, title] = a[lang];
      return `<a class="article" href="#journal">
        <div class="article-media"><img src="${a.image}" alt="" loading="lazy" onerror="this.style.opacity=0"></div>
        <span class="article-meta">${cat} · ${a.min} ${t("journal.min")}</span>
        <h3>${title}</h3></a>`;
    }).join("");
  }

  /* ---------- Lead form ---------- */
  $("#guideForm").addEventListener("submit", e => {
    e.preventDefault();
    const input = $("#email"), msg = $("#formMsg");
    const ok = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.value.trim());
    input.setAttribute("aria-invalid", String(!ok));
    msg.className = "form-msg" + (ok ? "" : " err");
    msg.textContent = ok ? t("guide.ok") : t("guide.err");
    if (ok) input.value = "";
  });

  /* ---------- Toast ---------- */
  let toastTimer;
  function toast(text) {
    const el = $("#toast");
    el.textContent = text;
    el.classList.add("on");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove("on"), 2600);
  }

  /* ---------- Soft animations ---------- */
  let ready = false;
  const pending = [];
  /* Hero choreography after the preloader: badges, title, text, buttons, numbers */
  const HERO_DELAY = [
    [".hero-badges li", .05], [".hero h1", .15], [".hero .lead", .55], [".hero-cta .btn", .75], [".hero-proof li", .95]
  ];
  const SPLIT = ".hero h1, .section-head h2, .day-copy h2, .quiz-intro h2, .guide h2, .bot-copy h2, .pillar-body h3";
  const BLOCK = [
    ".hero-badges li", ".hero .lead", ".hero-proof li", ".day-lead", ".dial-wrap", ".section-head p", ".section-head .link", ".filters",
    ".tabs", ".pillar-media", ".pillar-body p", ".checklist li",
    ".bot-lead", ".bot-free", ".phone",
    ".program", ".cat", ".ncard", ".car-nav", ".product", ".story", ".article", ".channel",
    ".quiz-intro p", ".quiz-card", ".guide p", ".guide-form", ".footer-grid > div"
  ].join(",");
  const BUTTON = ".hero-cta .btn, .pillar-body .btn, .bot-copy .btn";

  function splitWords(el) {
    const words = el.textContent.trim().split(/\s+/);
    el.innerHTML = words.map((w, i) => `<span class="w"><span style="--i:${i}">${w}</span></span>`).join(" ");
    el.classList.add("split");
  }

  const revealIO = "IntersectionObserver" in window ? new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (!e.isIntersecting) return;
      revealIO.unobserve(e.target);
      ready ? reveal(e.target) : pending.push(e.target); // wait until the preloader is gone
    });
  }, { rootMargin: "0px 0px -8% 0px", threshold: .12 }) : null;

  function reveal(el) {
    el.classList.add("in");
    if (el.classList.contains("split")) return;
    // hand the element back to its normal styles (hover effects etc.) once it has settled
    const delay = parseFloat(getComputedStyle(el).getPropertyValue("--d")) || 0;
    setTimeout(() => el.classList.remove("reveal", "reveal-btn", "in"), (delay + 1.1) * 1000);
  }

  function markReveal() {
    if (reduceMotion || !revealIO) return;
    const fold = innerHeight;
    const visibleNow = el => ready && el.getBoundingClientRect().top < fold;

    $$(SPLIT).forEach(el => {
      if (el.dataset.rv === el.textContent) return;      // already split with current text
      splitWords(el);
      el.dataset.rv = el.textContent;
      if (visibleNow(el)) el.classList.add("in"); else revealIO.observe(el);
    });

    const tag = (sel, cls) => $$(sel).forEach(el => {
      if (el.dataset.rv) return;
      el.dataset.rv = "1";
      if (visibleNow(el)) return;                          // re-rendered on screen: show as is
      const group = [...el.parentElement.children].filter(c => c.matches(sel));
      el.style.setProperty("--d", Math.min(group.indexOf(el), 6) * 0.09 + "s");
      el.classList.add(cls);
      revealIO.observe(el);
    });
    tag(BLOCK, "reveal");
    tag(BUTTON, "reveal-btn");

    if (!ready) HERO_DELAY.forEach(([sel, base]) =>
      $$(sel).forEach((el, i) => el.style.setProperty("--d", (base + i * 0.1).toFixed(2) + "s")));
  }

  /* the dial draws its segments the first time it comes into view */
  if ("IntersectionObserver" in window && !reduceMotion) {
    const dialIO = new IntersectionObserver(entries => {
      if (!entries[0].isIntersecting || !ready) return;
      $("#dial").classList.add("dial-load");
      dialIO.disconnect();
    }, { threshold: .3 });
    dialIO.observe($("#dial"));
  }

  /* Living photos: tilt toward the cursor, image drifts the other way, light follows */
  const LIVE = ".pillar-media, .product-media, .article-media, .msg.photo";
  if (!reduceMotion && matchMedia("(hover: hover) and (pointer: fine)").matches) {
    let live = null, raf = 0;
    const reset = el => {
      el.classList.remove("is-live", "is-moving");
      ["--rx", "--ry", "--px", "--py", "--mx", "--my"].forEach(v => el.style.removeProperty(v));
    };
    document.addEventListener("pointermove", e => {
      const el = e.target.closest?.(LIVE);
      if (live && live !== el) { reset(live); live = null; }
      if (!el) return;
      if (!live) { live = el; el.classList.add("is-live"); }
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const r = el.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width - .5;   // -0.5 … 0.5
        const y = (e.clientY - r.top) / r.height - .5;
        el.classList.add("is-moving");
        el.style.setProperty("--ry", (x * 9).toFixed(2) + "deg");
        el.style.setProperty("--rx", (-y * 9).toFixed(2) + "deg");
        el.style.setProperty("--px", (-x * 16).toFixed(1) + "px");
        el.style.setProperty("--py", (-y * 16).toFixed(1) + "px");
        el.style.setProperty("--mx", ((x + .5) * 100).toFixed(1) + "%");
        el.style.setProperty("--my", ((y + .5) * 100).toFixed(1) + "%");
      });
    }, { passive: true });
    document.addEventListener("pointerleave", () => { if (live) { reset(live); live = null; } });
    addEventListener("blur", () => { if (live) { reset(live); live = null; } });
  }

  /* Menu: mark the section you are in */
  const navLinks = $$('.menu-nav a[href^="#"]');
  if ("IntersectionObserver" in window) {
    const navIO = new IntersectionObserver(entries => {
      entries.forEach(e => {
        if (!e.isIntersecting) return;
        navLinks.forEach(a => a.setAttribute("aria-current", String(a.getAttribute("href") === "#" + e.target.id)));
      });
    }, { rootMargin: "-45% 0px -50% 0px" });
    navLinks.forEach(a => { const s = $(a.getAttribute("href")); if (s) navIO.observe(s); });
  }

  /* Preloader: logo animates in the centre, then the page opens */
  const loader = $("#loader");
  const started = performance.now();
  const MIN_SHOW = reduceMotion ? 300 : 1900;
  let opened = false;
  function openSite() {
    if (opened) return;
    opened = true;
    setTimeout(() => {
      loader.classList.add("done");
      document.body.classList.remove("is-loading");
      ready = true;
      pending.splice(0).forEach(reveal);
      setTimeout(() => loader.remove(), 900);
    }, Math.max(0, MIN_SHOW - (performance.now() - started)));
  }
  if (document.readyState === "complete") openSite();
  else addEventListener("load", openSite);
  setTimeout(openSite, 3500); // don't make anyone wait for slow images

  /* ---------- Render ---------- */
  function renderAll() {
    applyStatic();
    renderDial();
    renderPillar(false);
    renderPrograms();
    renderCats();
    renderNew();
    renderShop();
    renderQuiz();
    renderStories();
    renderJournal();
    renderCart();
    $("#formMsg").textContent = "";
    markReveal();
    onScenes();
    paintHeader();
  }
  renderAll();
})();
