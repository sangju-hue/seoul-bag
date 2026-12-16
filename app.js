/* The Seoul Bag — planner
   ------------------------------------------------------------------
   Pure logic first (buildPlan, refundFor, formatting), UI second.
   The logic is exposed on window.KBP so it can be tested without a
   browser; see tests/selftest.py.
   ------------------------------------------------------------------ */
(function () {
  "use strict";

  var global = (typeof window !== "undefined") ? window
             : (typeof globalThis !== "undefined" ? globalThis : this);
  var D = global.KBP_DATA;

  /* ============================================================= logic */

  var byId = {};
  D.products.forEach(function (p) { byId[p.id] = p; });

  function round(n) { return Math.round(n); }

  function thousand(s) {
    return String(s).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  }

  function krw(n) { return "₩" + thousand(round(n)); }

  function usd(krwAmount, rate) {
    var r = rate || D.meta.krwPerUsd;
    var v = (krwAmount / r).toFixed(2).split(".");
    return "$" + thousand(v[0]) + "." + v[1];
  }

  function pad(n) { return (n < 10 ? "0" : "") + n; }

  function pick(list, id) {
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
    return null;
  }

  /* The refund, on one receipt. Low and high are the 5% and 8% ends;
     the till pays in ₩1,000 steps, so the note says so separately. */
  function refundFor(total) {
    var R = D.refund;
    var eligible = total >= R.minReceipt && total < R.maxReceipt;
    var low = round(total * R.lowPct);
    var high = round(total * R.highPct);
    var vat = round(total - total / (1 + R.vatPct));
    return {
      total: total,
      eligible: eligible,
      low: low,
      high: high,
      vat: vat,
      payLow: total - high,
      payHigh: total - low,
      stepLow: Math.round(low / 1000) * 1000,
      stepHigh: Math.round(high / 1000) * 1000
    };
  }

  /* One plan: the pool in priority order, each item marked with whether
     the budget still covers it. The free three are the first three that
     fit, so a small budget still gets a usable bag. */
  function buildPlan(concernId, budgetId, areaId) {
    var concern = pick(D.concerns, concernId);
    var budget = pick(D.budgets, budgetId);
    var area = pick(D.areas, areaId);
    if (!concern || !budget || !area) return null;

    var max = (budget.maxKrw === null || budget.maxKrw === undefined) ? Infinity : budget.maxKrw;
    var spent = 0;
    var rows = concern.pool.map(function (id, i) {
      var item = byId[id];
      if (!item) throw new Error("Unknown product id: " + id);
      var fits = spent + item.price <= max;
      if (fits) spent += item.price;
      return { item: item, n: i + 1, fits: fits };
    });

    var fitting = rows.filter(function (r) { return r.fits; });
    var free = fitting.slice(0, 3);
    if (free.length < 3) free = rows.slice(0, 3);

    var freeIds = free.map(function (r) { return r.item.id; });
    var locked = rows.filter(function (r) { return freeIds.indexOf(r.item.id) === -1; });

    var sum = function (list) {
      return list.reduce(function (a, r) { return a + r.item.price; }, 0);
    };
    var freeTotal = sum(free);
    var fitsTotal = sum(fitting);
    var fullTotal = sum(rows);
    var lockedFitting = locked.filter(function (r) { return r.fits; });

    /* The free bag's card: the first pharmacy item among the free three,
       or the first pharmacy item in the pool if none of them is one. */
    var cardRow = null;
    for (var i = 0; i < free.length; i++) {
      if (free[i].item.store === "pharmacy") { cardRow = free[i]; break; }
    }
    if (!cardRow) {
      for (var j = 0; j < rows.length; j++) {
        if (rows[j].item.store === "pharmacy") { cardRow = rows[j]; break; }
      }
    }

    return {
      concern: concern,
      budget: budget,
      area: area,
      rows: rows,
      free: free,
      locked: locked,
      fitting: fitting,
      lockedFitting: lockedFitting,
      freeTotal: freeTotal,
      fitsTotal: fitsTotal,
      fullTotal: fullTotal,
      leftover: (max === Infinity) ? null : max - fitsTotal,
      max: max,
      card: cardRow ? cardRow.item : null
    };
  }

  function reasonFor(item, concernId) {
    if (item.angles && item.angles[concernId]) return item.angles[concernId];
    return item.why;
  }

  global.KBP = {
    data: D,
    refundFor: refundFor,
    buildPlan: buildPlan,
    reasonFor: reasonFor,
    krw: krw,
    usd: usd
  };

  /* ================================================================ ui */

  if (typeof document === "undefined" || !document.getElementById) return;

  var state = { step: 1, concern: null, budget: null, area: null, unlocked: false, demo: false };
  var plan = null;
  var clockTimer = null;
  var lastFocus = null;

  var STORE = "kbp.v1";

  function el(id) { return document.getElementById(id); }
  function esc(s) {
    return String(s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }
  function on(node, ev, fn) { if (node) node.addEventListener(ev, fn); }

  /* ---------------------------------------------------------- storage */
  function save() {
    try {
      localStorage.setItem(STORE, JSON.stringify({
        concern: state.concern, budget: state.budget, area: state.area,
        unlocked: state.unlocked, demo: state.demo
      }));
    } catch (e) { /* private mode: the planner still works for this visit */ }
  }
  function load() {
    try {
      var raw = localStorage.getItem(STORE);
      if (!raw) return false;
      var s = JSON.parse(raw);
      if (!s || !s.concern || !s.budget || !s.area) return false;
      if (!pick(D.concerns, s.concern) || !pick(D.budgets, s.budget) || !pick(D.areas, s.area)) return false;
      state.concern = s.concern;
      state.budget = s.budget;
      state.area = s.area;
      state.unlocked = !!s.unlocked;
      state.demo = !!s.demo;
      return true;
    } catch (e) { return false; }
  }

  /* ------------------------------------------------------------ toast */
  var toastTimer = null;
  function toast(msg) {
    var t = el("toast");
    if (!t) return;
    t.textContent = msg;
    t.classList.add("is-on");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.classList.remove("is-on"); }, 3200);
  }

  /* --------------------------------------------------------- quiz ui */
  function quizData(step) {
    if (step === 1) {
      return {
        q: "What are you shopping for?",
        sub: "Pick the one that decides the shelf. It changes the pharmacy too.",
        options: D.concerns
      };
    }
    if (step === 2) {
      return {
        q: "What is the bag allowed to cost?",
        sub: "Prices are the December shelf, in won. The tax refund is worked out on the receipt as you go.",
        options: D.budgets
      };
    }
    return {
      q: "Where will you be?",
      sub: "The exits, the pharmacy hours and the order to walk them all change with the neighbourhood.",
      options: D.areas
    };
  }

  function renderQuiz() {
    var d = quizData(state.step);
    el("quiz-step").textContent = "Step " + state.step + " of 3";
    el("quiz-question").textContent = d.q;
    el("quiz-sub").textContent = d.sub;
    el("quiz-fill").style.width = (state.step / 3 * 100) + "%";
    el("quiz-back").hidden = state.step === 1;

    var letters = "ABCDE";
    var box = el("quiz-options");
    box.innerHTML = d.options.map(function (o, i) {
      return '<button class="opt" type="button" data-opt="' + o.id + '">' +
               '<span class="opt__l">' + letters.charAt(i) + "</span>" +
               '<span><span class="opt__t">' + esc(o.label) + "</span>" +
               '<span class="opt__s">' + esc(o.sub) + "</span></span>" +
             "</button>";
    }).join("");

    Array.prototype.forEach.call(box.querySelectorAll("[data-opt]"), function (btn) {
      btn.addEventListener("click", function () { choose(btn); });
    });
  }

  function choose(btn) {
    var id = btn.getAttribute("data-opt");
    btn.classList.add("is-picked");
    if (state.step === 1) state.concern = id;
    else if (state.step === 2) state.budget = id;
    else state.area = id;
    save();

    var delay = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 170;
    setTimeout(function () {
      if (state.step < 3) {
        state.step += 1;
        renderQuiz();
        var q = el("quiz-question");
        q.setAttribute("tabindex", "-1");
        q.focus({ preventScroll: true });
      } else {
        finishQuiz();
      }
    }, delay);
  }

  function finishQuiz() {
    el("fitting").hidden = true;
    el("result").hidden = false;
    renderResult();
    var h = el("result-h");
    h.setAttribute("tabindex", "-1");
    h.focus({ preventScroll: true });
    el("result").scrollIntoView({ block: "start" });
  }

  function restart() {
    state.step = 1;
    state.concern = state.budget = state.area = null;
    save();
    el("result").hidden = true;
    el("fitting").hidden = false;
    renderQuiz();
    el("fitting").scrollIntoView({ block: "start" });
  }

  /* ------------------------------------------------------ result ui */
  function rowHTML(row, opts) {
    opts = opts || {};
    var p = row.item;
    var isPharm = p.store === "pharmacy";
    var head =
      '<span class="row__n">' + pad(row.n) + "</span>" +
      "<div>" +
        '<p class="row__name">' + esc(p.name) + "</p>" +
        '<p class="row__kr" lang="ko">' + esc(p.kr) +
          (p.rom ? '<span class="rom">' + esc(p.rom) + "</span>" : "") +
        "</p>" +
        '<p class="row__meta">' +
          '<span class="chip ' + (isPharm ? "chip--pharm" : "chip--oy") + '">' +
            (isPharm ? "Pharmacy" : "Olive Young") + "</span>" +
          "<span>" + esc(p.role) + (p.size ? " · " + esc(p.size) : "") + "</span>" +
        "</p>";
    if (opts.why) {
      head += '<p class="row__why">' + esc(opts.why) + "</p>";
    }
    if (isPharm && p.ingredient) {
      head += '<p class="row__note">' + esc(p.ingredient) + " · " + esc(p.cls) + "</p>";
    }
    if (isPharm && p.priceNote) {
      head += '<p class="row__note">' + esc(p.priceNote) + "</p>";
    }
    if (isPharm && p.pregnancy) {
      head += '<p class="row__warn"><b>Pregnancy · nursing</b> ' + esc(p.pregnancy) + "</p>";
    }
    if (isPharm) {
      head += '<button class="cardbtn" type="button" data-card="' + p.id + '">Pharmacist card</button>';
    }
    head += "</div>";

    var price =
      '<p class="row__price">' +
        krw(p.price) +
        '<span class="row__usd">' + usd(p.price) + "</span>" +
      "</p>";

    return '<li class="row">' + head + price + "</li>";
  }

  function lockedRowHTML(row) {
    var p = row.item;
    var isPharm = p.store === "pharmacy";
    var flag = row.fits ? '<span class="chip chip--ok">In your budget</span>' : "";
    return '<li class="row">' +
      '<span class="row__n">' + pad(row.n) + "</span>" +
      "<div>" +
        '<span class="mask" style="--w:74%"></span>' +
        '<span class="mask mask--sm" style="--w:41%"></span>' +
        '<p class="row__meta">' +
          '<span class="chip ' + (isPharm ? "chip--pharm" : "chip--oy") + '">' +
            (isPharm ? "Pharmacy" : "Olive Young") + "</span>" +
          "<span>" + esc(p.role) + "</span>" + flag +
        "</p>" +
      "</div>" +
      '<p class="row__price">' + krw(p.price) +
        '<span class="row__usd">' + usd(p.price) + "</span></p>" +
    "</li>";
  }

  function storeHTML(s) {
    var map = "https://map.naver.com/p/search/" + encodeURIComponent(s.kr);
    return '<li class="store">' +
      '<span class="store__top">' +
        (s.kind === "pharmacy" ? '<span class="chip chip--pharm">Pharmacy</span>' : "") +
        '<span class="store__name">' + esc(s.name) + "</span>" +
        '<span class="store__kr" lang="ko">' + esc(s.kr) + "</span>" +
      "</span>" +
      '<span class="store__meta"><b>' + esc(s.exit) + "</b> · " + esc(s.hours) + "</span>" +
      '<span class="store__meta">' + esc(s.addr) + "</span>" +
      '<span class="store__why">' + esc(s.why) + "</span>" +
      '<a class="store__map" href="' + map + '" target="_blank" rel="noopener">Naver Map</a>' +
    "</li>";
  }

  function setGate(id, open) {
    var g = el(id);
    if (!g) return;
    g.classList.toggle("is-open", open);
    var chip = g.querySelector(".gate__chip");
    if (chip) chip.textContent = open ? "Open" : "Locked";
  }

  function renderResult() {
    plan = buildPlan(state.concern, state.budget, state.area);
    if (!plan) return;

    el("brief-concern").textContent = plan.concern.label;
    el("brief-budget").textContent = plan.budget.label;
    el("brief-area").textContent = plan.area.label;
    el("brief-note").textContent = plan.concern.note;
    el("stores-sub").textContent = plan.area.label;
    el("stores-note").textContent = plan.area.note;

    /* the free three */
    el("free-list").innerHTML = plan.free.map(function (r) {
      return rowHTML(r, { why: reasonFor(r.item, plan.concern.id) });
    }).join("");
    bindCardButtons(el("free-list"));

    /* the pharmacist card */
    if (plan.card) {
      el("sc-kr").textContent = plan.card.kr;
      el("sc-en").textContent = plan.card.name + " · " + plan.card.role;
      el("showcard-tease").setAttribute("data-card", plan.card.id);
    }

    /* stores */
    el("stores").innerHTML = plan.area.stores.map(storeHTML).join("");

    /* receipt */
    var total = state.unlocked ? plan.fitsTotal : plan.freeTotal;
    var count = state.unlocked
      ? plan.fitting.length + " of " + plan.rows.length + " fit"
      : plan.free.length + " items";
    var ref = refundFor(total);
    el("r-count").textContent = count;
    el("r-items").textContent = krw(total) + " · " + usd(total);
    el("r-vat").textContent = ref.eligible ? krw(ref.vat) : "—";
    el("r-refund").textContent = ref.eligible
      ? "−" + krw(ref.low) + "–" + krw(ref.high)
      : "Not on this receipt";
    el("r-net").innerHTML = ref.eligible
      ? krw(ref.payLow) + "–" + krw(ref.payHigh) +
        "<small>≈ " + usd(ref.payLow) + "–" + usd(ref.payHigh) + "</small>"
      : krw(total) + "<small>" + usd(total) + "</small>";
    el("r-foot").textContent = receiptFoot(plan, state.unlocked);

    el("r-check").value = thousand(total);

    /* the locked half */
    el("locked-list").innerHTML = state.unlocked
      ? plan.locked.map(function (r) {
          return rowHTML(r, { why: reasonFor(r.item, plan.concern.id) });
        }).join("")
      : plan.locked.map(lockedRowHTML).join("");
    bindCardButtons(el("locked-list"));
    el("gate-list-p").textContent = lockedCopy(plan);
    el("gate-list").classList.toggle("is-open", state.unlocked);

    renderShades();
    renderRoute();
    renderChecks();
    renderCards();

    ["gate-shades", "gate-route", "gate-check", "gate-cards"].forEach(function (id) {
      setGate(id, state.unlocked);
    });
    var chip = el("gate-list").querySelector(".gate__chip");
    if (chip) chip.textContent = state.unlocked ? "Open" : "Locked";

    el("locked-count").textContent = state.unlocked
      ? "all open"
      : plan.locked.length + " items and four pages";
    el("unlockbar").hidden = state.unlocked;
    el("relock").hidden = !state.unlocked;

    renderCalc();
    renderPromo();
  }

  function receiptFoot(plan, unlocked) {
    if (!unlocked) {
      return "The other " + plan.locked.length + " are behind the kit. One receipt of ₩15,000 or more with the physical passport is what earns the refund above.";
    }
    if (plan.leftover === null) {
      return "All " + plan.rows.length + " fit. One receipt: the refund needs a single receipt of ₩15,000 or more, under ₩1,000,000, with the physical passport at the till.";
    }
    if (plan.leftover >= 0) {
      return plan.fitting.length + " of " + plan.rows.length + " fit your budget, with " +
        krw(plan.leftover) + " left. One receipt, physical passport, and the Tax Free line printed.";
    }
    return "This bag is " + krw(-plan.leftover) + " over your budget. Take out one item, or raise it — the list is in priority order.";
  }

  function lockedCopy(plan) {
    var n = plan.lockedFitting.length;
    var sum = plan.lockedFitting.reduce(function (a, r) { return a + r.item.price; }, 0);
    if (n === 0) {
      return "Seven more, in the order to buy them. None of them fits what is left of your budget: they are what the next trip, or a bigger bag, buys.";
    }
    if (n === plan.locked.length) {
      return "Seven more, in the order to buy them, and all seven fit your budget: " +
        krw(sum) + " on the same receipt.";
    }
    return "Seven more, in the order to buy them. " + n + " of them fit what is left of your budget (" +
      krw(sum) + "); the rest are the next trip.";
  }

  /* --------------------------------------------------------- shades */
  function renderShades() {
    var box = el("shade-list");
    if (!box) return;
    if (!state.unlocked) {
      box.innerHTML =
        '<li class="shade"><span class="shade__want">' + esc(D.shades[0].want) + "</span>" +
          '<span class="mask" style="--w:70%"></span></li>' +
        '<li class="shade"><span class="shade__want">' + esc(D.shades[3].want) + "</span>" +
          '<span class="mask" style="--w:58%"></span></li>' +
        '<li class="shade"><span class="shade__want">' + esc(D.shades[6].want) + "</span>" +
          '<span class="mask" style="--w:64%"></span></li>';
      return;
    }
    box.innerHTML = D.shades.map(function (s) {
      return '<li class="shade">' +
        '<span class="shade__want">' + esc(s.want) + "</span>" +
        '<span class="shade__ask" lang="ko">' + esc(s.ask) + "</span>" +
        '<span class="shade__price">' + (s.price ? krw(s.price) : "ask") + "</span>" +
        '<span class="shade__rom">' + esc(s.rom) + "</span>" +
        '<span class="shade__note">' + esc(s.note) + "</span>" +
      "</li>";
    }).join("");
  }

  /* ---------------------------------------------------------- route */
  function renderRoute() {
    var a = plan.area;
    el("route-h").textContent = a.route.title;
    el("route-p").textContent = a.route.intro;
    var box = el("route-list");
    if (!state.unlocked) {
      box.innerHTML = a.route.steps.map(function (s) {
        return '<li class="step">' +
          '<span class="step__when">' + esc(s.when) + "</span>" +
          "<div><p class=\"step__t\">" + esc(s.title) + "</p>" +
          '<span class="mask" style="--w:92%"></span>' +
          '<span class="mask mask--sm" style="--w:68%"></span></div>' +
        "</li>";
      }).join("");
      el("route-foot").hidden = true;
      return;
    }
    box.innerHTML = a.route.steps.map(function (s) {
      return '<li class="step">' +
        '<span class="step__when">' + esc(s.when) + "</span>" +
        '<div><p class="step__t">' + esc(s.title) + "</p>" +
        '<p class="step__b">' + esc(s.body) + "</p></div>" +
      "</li>";
    }).join("");
    el("route-foot").textContent = a.route.foot;
    el("route-foot").hidden = false;
  }

  /* --------------------------------------------------------- checks */
  function renderChecks() {
    var box = el("check-list");
    if (!box) return;
    if (!state.unlocked) {
      box.innerHTML = D.checklist.map(function (g) {
        return '<div class="checkgroup">' +
          '<p class="checkgroup__h"><span>' + esc(g.title) + "</span><span>" + g.items.length + " lines</span></p>" +
          '<span class="mask" style="--w:88%;margin-top:10px"></span>' +
          '<span class="mask mask--sm" style="--w:72%"></span>' +
          '<span class="mask mask--sm" style="--w:80%"></span>' +
        "</div>";
      }).join("");
      return;
    }
    box.innerHTML = D.checklist.map(function (g) {
      return '<div class="checkgroup">' +
        '<p class="checkgroup__h"><span>' + esc(g.title) + "</span><span>" + g.items.length + " lines</span></p>" +
        g.items.map(function (t) { return '<p class="check">' + esc(t) + "</p>"; }).join("") +
      "</div>";
    }).join("");
  }

  /* ---------------------------------------------------------- cards */
  function renderCards() {
    var box = el("cards-list");
    if (!box) return;
    box.innerHTML = D.cards.map(function (c) {
      var tag = state.unlocked ? "button" : "div";
      var attr = state.unlocked
        ? ' type="button" class="cardmini" data-entries="' + c.key + '"'
        : ' class="cardmini"';
      return "<" + tag + attr + ">" +
        '<span class="cardmini__label">' + esc(c.label) + "</span>" +
        '<span class="cardmini__n">' + c.entries.length + " lines</span>" +
        '<span class="cardmini__t">' + esc(c.title) + "</span>" +
      "</" + tag + ">";
    }).join("");
    if (state.unlocked) {
      Array.prototype.forEach.call(box.querySelectorAll("[data-entries]"), function (b) {
        b.addEventListener("click", function () { openEntries(b.getAttribute("data-entries")); });
      });
    }
  }

  /* ------------------------------------------------------- calculator */
  function renderCalc() {
    var input = el("r-check");
    var out = el("r-check-out");
    if (!input || !out) return;
    var digits = String(input.value).replace(/[^\d]/g, "");
    if (!digits) {
      out.textContent = "A receipt total in won. The refund is 5 to 8% of it, at the till, with the passport.";
      out.classList.remove("is-off");
      return;
    }
    var t = parseInt(digits, 10);
    input.value = thousand(t);
    var ref = refundFor(t);
    if (t < D.refund.minReceipt) {
      out.innerHTML = "Under " + krw(D.refund.minReceipt) + ": no instant refund at the till. Top the bag up, or put the toiletries on their own receipt.";
      out.classList.add("is-off");
      return;
    }
    if (!ref.eligible) {
      out.innerHTML = krw(D.refund.maxReceipt) + " or more on one receipt: the till cannot refund it. Ask to ring it as two receipts, each under the ceiling.";
      out.classList.add("is-off");
      return;
    }
    out.innerHTML = "Back at the till <b>" + krw(ref.low) + "–" + krw(ref.high) +
      "</b> (5–8%, paid in ₩1,000 steps). You pay " + krw(ref.payLow) + "–" + krw(ref.payHigh) +
      " · " + usd(ref.payLow) + "–" + usd(ref.payHigh) + ".";
    out.classList.remove("is-off");
  }

  /* ----------------------------------------------------------- promo */
  function renderPromo() {
    var m = D.meta;
    var end = Date.parse(m.promoEnds);
    var live = Date.now() < end;
    var kicker = el("promo-kicker"), price = el("promo-price"),
        buy = el("promo-buy"), clock = el("promo-clock"), line = el("promo-line");

    if (live) {
      kicker.textContent = "Tonight only · launch code";
      price.innerHTML = "<s>$" + m.kitPriceUsd.toFixed(2) + "</s><strong>$" + m.promoPriceUsd.toFixed(2) +
        "</strong><em>" + m.promoCode + "</em>";
      buy.textContent = "";
      buy.innerHTML = "Get the kit — $" + m.promoPriceUsd.toFixed(2) + ' <span class="btn__arrow" aria-hidden="true">→</span>';
      buy.href = m.promoUrl;
      line.textContent = "The 27-page PDF, the three counter cards, every item in this list and the two half-days: one page you can hold up at the counter.";
      clock.hidden = false;
      tickClock();
    } else {
      kicker.textContent = "The kit";
      price.innerHTML = "<strong>$" + m.kitPriceUsd.toFixed(2) + "</strong><em>PDF · " + m.kitPages + " pages</em>";
      buy.innerHTML = "Get the kit — $" + m.kitPriceUsd.toFixed(2) + ' <span class="btn__arrow" aria-hidden="true">→</span>';
      buy.href = m.kitUrl;
      line.textContent = "The same research as a 27-page PDF: the refund chapter, four stores, seven pharmacy tubes, two bags and the three cards.";
      clock.hidden = true;
      if (clockTimer) { clearInterval(clockTimer); clockTimer = null; }
    }
    el("unlockbar-buy").href = live ? m.promoUrl : m.kitUrl;
    el("kit-buy").href = live ? m.promoUrl : m.kitUrl;
    el("kit-price").textContent = live
      ? "$" + m.kitPriceUsd.toFixed(2) + " · $" + m.promoPriceUsd.toFixed(2) + " with " + m.promoCode + " tonight · PDF, 3.7 MB"
      : "$" + m.kitPriceUsd.toFixed(2) + " · instant download · PDF, 3.7 MB";
  }

  function tickClock() {
    var clock = el("promo-clock");
    if (!clock) return;
    var left = Date.parse(D.meta.promoEnds) - Date.now();
    if (left <= 0) {
      renderPromo();
      return;
    }
    var s = Math.floor(left / 1000);
    var h = Math.floor(s / 3600), mm = Math.floor((s % 3600) / 60), ss = s % 60;
    clock.textContent = "Code ends in " + pad(h) + ":" + pad(mm) + ":" + pad(ss) + " KST";
    if (!clockTimer) clockTimer = setInterval(tickClock, 1000);
  }

  /* ---------------------------------------------------------- modals */
  function openModal(id) {
    var m = el(id);
    if (!m) return;
    lastFocus = document.activeElement;
    m.hidden = false;
    document.body.style.overflow = "hidden";
    var panel = m.querySelector(".modal__panel");
    var first = panel.querySelector("input") || panel.querySelector("button, a[href]");
    if (first) first.focus({ preventScroll: true });
  }

  function closeModal(m) {
    if (!m) return;
    m.hidden = true;
    document.body.style.overflow = "";
    if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
  }

  function anyOpen() {
    return Array.prototype.filter.call(document.querySelectorAll(".modal"), function (m) {
      return !m.hidden;
    });
  }

  function trap(ev) {
    if (ev.key === "Tab") {
      var m = anyOpen()[0];
      if (!m) return;
      var f = m.querySelectorAll('button, [href], input, [tabindex]:not([tabindex="-1"])');
      if (!f.length) return;
      var first = f[0], last = f[f.length - 1];
      if (ev.shiftKey && document.activeElement === first) { ev.preventDefault(); last.focus(); }
      else if (!ev.shiftKey && document.activeElement === last) { ev.preventDefault(); first.focus(); }
    }
  }

  /* the pharmacist card */
  function openCard(id) {
    var p = byId[id];
    if (!p || !p.card) return;
    var c = p.card;
    el("card-body").innerHTML =
      '<p class="pcard__label"><span>Pharmacist card · 약국</span><span>' + esc(p.cls.split(" · ")[0]) + "</span></p>" +
      '<p class="pcard__kr" lang="ko">' + esc(p.kr) + "</p>" +
      '<p class="pcard__rom">' + esc(p.rom) + "</p>" +
      '<p class="pcard__en">' + esc(p.name) + (p.size ? " · " + esc(p.size) : "") + "</p>" +
      '<hr class="pcard__sep">' +
      '<div class="pcard__row"><span class="pcard__k">For</span>' +
        '<span class="pcard__kr2" lang="ko">' + esc(c.useKr) + "</span>" +
        '<span class="pcard__en2">' + esc(c.useEn) + "</span></div>" +
      '<div class="pcard__row"><span class="pcard__k">How to apply</span>' +
        '<span class="pcard__kr2" lang="ko">' + esc(c.doseKr) + "</span>" +
        '<span class="pcard__en2">' + esc(c.doseEn) + "</span></div>" +
      '<div class="pcard__ask"><span class="pcard__k">Say this</span>' +
        '<span class="pcard__kr2" lang="ko">' + esc(c.askKr) + "</span>" +
        '<span class="pcard__en2">' + esc(c.askEn) + "</span></div>" +
      '<div class="pcard__warn" lang="ko">' + esc(c.cautionKr) +
        "<span>" + esc(c.cautionEn) + "</span></div>";
    openModal("card-modal");
  }

  function openEntries(key) {
    var card = null;
    D.cards.forEach(function (c) { if (c.key === key) card = c; });
    if (!card) return;
    el("card-body").innerHTML =
      '<p class="pcard__label"><span>' + esc(card.label) + "</span><span>Kit page</span></p>" +
      '<p class="pcard__en" style="margin-top:6px">' + esc(card.intro) + "</p>" +
      '<hr class="pcard__sep">' +
      card.entries.map(function (e) {
        return '<div class="pcard__row">' +
          '<span class="pcard__kr2" lang="ko">' + esc(e.kr) + "</span>" +
          '<span class="pcard__rom">' + esc(e.rom) + "</span>" +
          '<span class="pcard__en2">' + esc(e.en) + "</span></div>";
      }).join("");
    openModal("card-modal");
  }

  function bindCardButtons(scope) {
    if (!scope) return;
    Array.prototype.forEach.call(scope.querySelectorAll("[data-card]"), function (b) {
      b.addEventListener("click", function () { openCard(b.getAttribute("data-card")); });
    });
  }

  /* the licence key */
  function keyMsg(text, ok) {
    var m = el("key-msg");
    m.textContent = text || "";
    m.classList.toggle("is-ok", !!ok);
  }

  function unlock(demo) {
    state.unlocked = true;
    state.demo = !!demo;
    save();
    closeModal(el("key-modal"));
    renderResult();
    toast("Unlocked. The seven, the matcher, the walking order and the airport page are open.");
  }

  function verifyKey(ev) {
    if (ev) ev.preventDefault();
    var input = el("key-input");
    var key = input.value.trim();
    if (!key) { keyMsg("Enter the key from your receipt."); return; }
    if (key.toUpperCase() === String(D.meta.demoKey).toUpperCase()) { unlock(true); return; }

    var url = String(D.meta.verifyEndpoint || "").trim();
    if (!url) {
      keyMsg("Licence checking is not connected on this copy yet. Your kit is the PDF: every list, route and card in it is unlocked.");
      return;
    }
    keyMsg("Checking the key…", true);
    var btn = el("key-submit");
    btn.disabled = true;
    fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ license_key: key })
    }).then(function (r) { return r.json(); })
      .then(function (d) {
        if (d && (d.success === true || d.valid === true)) { unlock(false); }
        else { keyMsg((d && (d.message || d.error)) || "That key did not check out. Paste it again from the receipt, without spaces."); }
      })
      .catch(function () {
        keyMsg("Could not reach the licence server. Check the proxy address in data.js.");
      })
      .then(function () { btn.disabled = false; });
  }

  /* ------------------------------------------------------------ init */
  function init() {
    var m = D.meta;
    el("fx-note").textContent = m.fxNote;

    el("numbers-list").innerHTML = D.numbers.map(function (n) {
      return "<li><b>" + esc(n.n) + "</b><span>" + esc(n.what) + "</span></li>";
    }).join("");

    on(el("quiz-back"), "click", function () {
      if (state.step > 1) { state.step -= 1; renderQuiz(); }
    });
    on(el("restart"), "click", restart);
    on(el("startover"), "click", restart);

    on(el("showcard-tease"), "click", function () {
      var id = el("showcard-tease").getAttribute("data-card");
      if (id) openCard(id);
    });

    /* Licence unlocking appears only when this copy can check a key at all. */
    var canUnlock = !!(String(m.verifyEndpoint || "").trim() || String(m.demoKey || "").trim());
    var keyEntries = ["open-key", "unlockbar-key"];
    for (var ke = 0; ke < keyEntries.length; ke += 1) {
      var keyBtn = el(keyEntries[ke]);
      if (keyBtn) {
        keyBtn.hidden = !canUnlock;
        if (!canUnlock) keyBtn.style.display = "none";
      }
    }
    var unlockP = el("unlockbar-p");
    if (unlockP) {
      unlockP.textContent = canUnlock
        ? "Buy it on Gumroad, then unlock this planner with the licence key on your receipt — or try the whole thing now with the preview key."
        : "Buy the kit on Gumroad for the 27-page PDF, the three counter cards, every route and every item in this list.";
    }

    on(el("open-key"), "click", function () { keyMsg(""); openModal("key-modal"); });
    on(el("unlockbar-key"), "click", function () { keyMsg(""); openModal("key-modal"); });
    on(el("key-form"), "submit", verifyKey);
    el("key-demo-line").hidden = !m.demoKey;
    on(el("key-demo"), "click", function () {
      el("key-input").value = m.demoKey;
      keyMsg("Preview key filled in. Press Unlock.");
      el("key-input").focus();
    });

    on(el("relock"), "click", function () {
      state.unlocked = false;
      state.demo = false;
      save();
      renderResult();
      toast("Locked again — this is what a visitor sees before buying.");
    });

    Array.prototype.forEach.call(document.querySelectorAll("[data-close]"), function (b) {
      b.addEventListener("click", function () {
        closeModal(b.closest(".modal"));
      });
    });

    document.addEventListener("keydown", function (ev) {
      if (ev.key === "Escape") {
        var open = anyOpen()[0];
        if (open) closeModal(open);
      } else {
        trap(ev);
      }
    });

    on(el("r-check"), "input", renderCalc);
    on(el("r-check"), "blur", renderCalc);

    if (load()) {
      el("fitting").hidden = true;
      el("result").hidden = false;
      renderResult();
    } else {
      renderQuiz();
    }
    renderPromo();
  }

  /* A hook for tests/selftest.py; inert in a browser. */
  if (global.__KBP_TEST__) {
    global.KBP.ui = {
      state: state,
      set: function (patch) {
        for (var k in patch) if (Object.prototype.hasOwnProperty.call(patch, k)) state[k] = patch[k];
      },
      renderQuiz: renderQuiz,
      renderResult: renderResult,
      renderCalc: renderCalc,
      renderPromo: renderPromo,
      openCard: openCard,
      openEntries: openEntries,
      verify: verifyKey,
      verifyDemo: function () {
        el("key-input").value = D.meta.demoKey;
        verifyKey();
      }
    };
  }

  init();
})();
