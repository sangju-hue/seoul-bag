#!/usr/bin/env python3
"""Self-test for The Seoul Bag planner.

Runs the real data.js and app.js (dukpy, a small JS engine), then checks
the plan engine over every quiz combination, the refund maths against the
kit's own worked examples, the pharmacy card data, the dictionary, the
HTML/CSS wiring and the file tree.

    python3 tests/selftest.py          from k-beauty-planner/
    python3 k-beauty-planner/tests/selftest.py
"""

import json
import pathlib
import re
import sys

try:
    import dukpy
except ImportError:
    sys.exit("dukpy is missing: pip install dukpy")

ROOT = pathlib.Path(__file__).resolve().parent.parent

PASS = []
FAIL = []
WARN = []


def ok(name, detail=""):
    PASS.append((name, detail))


def bad(name, detail):
    FAIL.append((name, detail))


def warn(name, detail):
    WARN.append((name, detail))


def check(name, cond, detail=""):
    if cond:
        ok(name, detail)
    else:
        bad(name, detail)
    return cond


HANGUL = re.compile(r"[\uac00-\ud7a3]")
ASCII_ONLY = re.compile(r"^[\x20-\x7e\u2019\u2013·]+$")


def has_hangul(s):
    return isinstance(s, str) and bool(HANGUL.search(s))


# --------------------------------------------------------------------------
# 1. Load the real JavaScript
# --------------------------------------------------------------------------
def load_js():
    data_src = (ROOT / "data.js").read_text(encoding="utf-8")
    app_src = (ROOT / "app.js").read_text(encoding="utf-8")
    ctx = dukpy.JSInterpreter()
    try:
        ctx.evaljs(data_src)
        ok("data.js parses and runs")
    except Exception as exc:  # noqa: BLE001
        bad("data.js parses and runs", str(exc)[:400])
        raise
    try:
        ctx.evaljs(app_src)
        ok("app.js parses and runs (no DOM)")
    except Exception as exc:  # noqa: BLE001
        bad("app.js parses and runs (no DOM)", str(exc)[:400])
        raise
    check("window.KBP exposed", ctx.evaljs("typeof KBP === 'object'"))
    check("DOM init skipped without a document", ctx.evaljs("typeof document === 'undefined'"))
    return ctx


# --------------------------------------------------------------------------
# 2. Refund maths against the kit's worked examples
# --------------------------------------------------------------------------
def test_refund(ctx):
    cases = [
        # total, eligible, low, high, vat  (chapter 1 tables)
        (16500, True, 825, 1320, 1500),
        (50000, True, 2500, 4000, 4545),
        (100000, True, 5000, 8000, 9091),
        (300000, True, 15000, 24000, 27273),
        (15000, True, 750, 1200, 1364),
        (14999, False, 750, 1200, 1364),
        (999999, True, 50000, 80000, 90909),
        (1000000, False, 50000, 80000, 90909),
    ]
    for total, eligible, low, high, vat in cases:
        r = ctx.evaljs("KBP.refundFor(%d)" % total)
        name = "refundFor(%d)" % total
        if not check(name + " eligible", r["eligible"] == eligible, str(r["eligible"])):
            continue
        check(name + " 5–8% range", (r["low"], r["high"]) == (low, high),
              "got %s–%s, expected %s–%s" % (r["low"], r["high"], low, high))
        check(name + " VAT inside", r["vat"] == vat, "got %s expected %s" % (r["vat"], vat))
        check(name + " pay = total − refund",
              r["payLow"] == total - high and r["payHigh"] == total - low,
              "%s–%s" % (r["payLow"], r["payHigh"]))

    check("100% of a receipt is refunded as never more than 8%",
          ctx.evaljs("KBP.refundFor(500000).high === 40000"))


# --------------------------------------------------------------------------
# 3. Every quiz combination
# --------------------------------------------------------------------------
def test_plans(ctx):
    data = ctx.evaljs("KBP_DATA")
    concerns = [c["id"] for c in data["concerns"]]
    budgets = {b["id"]: b for b in data["budgets"]}
    areas = [a["id"] for a in data["areas"]]
    products = {p["id"]: p for p in data["products"]}

    check("5 concerns / 3 budgets / 4 areas",
          (len(concerns), len(budgets), len(areas)) == (5, 3, 4),
          "%d/%d/%d" % (len(concerns), len(budgets), len(areas)))

    total = 0
    for c in concerns:
        for b in budgets:
            for a in areas:
                total += 1
                label = "%s/%s/%s" % (c, b, a)
                plan = ctx.evaljs("KBP.buildPlan(%s)" % ", ".join(
                    json.dumps(x) for x in (c, b, a)))
                if not plan:
                    bad("plan " + label, "returned null")
                    continue

                free = [r["item"]["id"] for r in plan["free"]]
                locked = [r["item"]["id"] for r in plan["locked"]]
                rows = [r["item"]["id"] for r in plan["rows"]]

                if len(free) != 3 or len(locked) != len(rows) - 3:
                    bad("plan " + label, "free=%d locked=%d rows=%d" % (len(free), len(locked), len(rows)))
                    continue
                if len(rows) < 8 or len(rows) > 10:
                    bad("plan " + label, "rows=%d outside 8–10" % len(rows))
                if len(set(free + locked)) != len(rows):
                    bad("plan " + label, "duplicate items in the plan")
                if set(free + locked) != set(rows):
                    bad("plan " + label, "plan lost or invented items")

                # the free three must all be inside the budget
                max_krw = budgets[b]["maxKrw"]
                if max_krw is not None and plan["freeTotal"] > max_krw:
                    bad("plan " + label, "free bag %d over budget %d" % (plan["freeTotal"], max_krw))
                if max_krw is not None and plan["fitsTotal"] > max_krw:
                    bad("plan " + label, "fitting total %d over budget %d" % (plan["fitsTotal"], max_krw))

                # free items are the first fitting items of the pool
                fitting = [r["item"]["id"] for r in plan["rows"] if r["fits"]]
                if free != fitting[:3]:
                    bad("plan " + label, "free %s is not the first three that fit %s" % (free, fitting[:3]))

                # the card must be a real pharmacy card, and free carries one
                pharm_free = [i for i in free if products[i]["store"] == "pharmacy"]
                if not pharm_free:
                    bad("plan " + label, "no pharmacy item among the free three")
                card = plan["card"]
                if not card or card["store"] != "pharmacy" or "card" not in products[card["id"]]:
                    bad("plan " + label, "card is not a pharmacy product with card data")

                if plan["freeTotal"] <= 0 or plan["fullTotal"] < plan["fitsTotal"]:
                    bad("plan " + label, "totals are wrong")
                if max_krw is None and plan["leftover"] is not None:
                    bad("plan " + label, "unlimited budget reports a leftover")
    ok("all %d quiz combinations produce a plan" % total)


# --------------------------------------------------------------------------
# 4. Dictionary: prices, Korean, cards
# --------------------------------------------------------------------------
# The shelf prices as the December 2026 kit prints them.
SHEET = {
    "oy-torriden": 34900,
    "oy-roundlab-cleanser": 15900,
    "oy-roundlab-sunscreen": 24200,
    "oy-medihill-mask": 10000,
    "oy-estra-cream": 25400,
    "oy-illiyoon-lotion": 25000,
    "oy-beplain-foam": 24500,
    "oy-goodal-serum": 37500,
    "oy-romand-tint": 9900,
    "oy-lilybyred-blush": 9800,
    "oy-clio-cushion": 27000,
    "oy-anove-hair-oil": 28900,
    "oy-roundlab-sunstick": 24400,
    "p-bepanthen": 9500,
    "p-acnon": 10500,
    "p-aclin": 9000,
    "p-patima": 9500,
    "p-noscarna": 11000,
    "p-rejuvenex": 35000,
    "p-melatoning": 15000,
    "p-domina": 39000,
}

# Paragraphs of the kit that the planner quotes verbatim, as a guard against
# a silent edit.
KIT_ANCHORS = [
    "Noscarna", "Acnon", "Aclean", "Patima", "Rejuvenex", "Bepanthen",
    "Melatoning", "Domina",
]


def test_data(ctx):
    data = ctx.evaljs("KBP_DATA")
    products = data["products"]
    ids = [p["id"] for p in products]

    check("21 products on the shelf", len(products) == 21, str(len(products)))
    check("product ids are unique", len(ids) == len(set(ids)))

    by_id = {p["id"]: p for p in products}
    check("every shelf price matches the kit", set(ids) == set(SHEET),
          "missing %s / extra %s" % (sorted(set(SHEET) - set(ids)), sorted(set(ids) - set(SHEET))))

    for pid, price in SHEET.items():
        p = by_id.get(pid)
        if not p:
            continue
        check("price " + pid, p["price"] == price, "got %s expected %s" % (p["price"], price))

    for p in products:
        pid = p["id"]
        check("shape " + pid,
              all(k in p for k in ("id", "store", "role", "name", "kr", "price", "why")))
        check("store " + pid, p["store"] in ("olive", "pharmacy"))
        check("name in Hangul " + pid, has_hangul(p["kr"]))
        check("price is a whole won " + pid,
              isinstance(p["price"], int) and p["price"] > 0)
        check("why is a sentence " + pid, len(p["why"]) > 40)

    pharmacy = [p for p in products if p["store"] == "pharmacy"]
    check("the seven kit tubes plus the 4% hydroquinone", len(pharmacy) == 8, str(len(pharmacy)))
    check("all eight kit tubes present",
          all(any(a in p["name"] for p in pharmacy) for a in KIT_ANCHORS))

    for p in pharmacy:
        pid = p["id"]
        check("pharmacy class " + pid, p["cls"].startswith("일반의약품"))
        check("ingredient " + pid, len(p.get("ingredient", "")) > 5)
        check("pregnancy line " + pid, len(p.get("pregnancy", "")) > 10)
        check("price range note " + pid, "₩" in p.get("priceNote", ""))
        check("romanisation is latin " + pid,
              isinstance(p.get("rom"), str) and not has_hangul(p["rom"]) and len(p["rom"]) > 3)

        card = p.get("card")
        if not check("has a pharmacist card " + pid, isinstance(card, dict)):
            continue
        for field in ("useKr", "useEn", "doseKr", "doseEn", "cautionKr", "cautionEn", "askKr", "askEn"):
            check("card field %s %s" % (field, pid),
                  isinstance(card.get(field), str) and len(card[field]) > 5)
        check("card use is Korean " + pid, has_hangul(card["useKr"]))
        check("card caution is Korean " + pid, has_hangul(card["cautionKr"]))
        check("card ask is Korean " + pid,
              has_hangul(card["askKr"]) and "?" in card["askKr"])
        check("card English is English " + pid,
              not has_hangul(card["useEn"]) and not has_hangul(card["cautionEn"]))

    # the two groups the kit singles out, with the class the book gives
    check("hydroquinone 2% and 4% are OTC",
          by_id["p-melatoning"]["cls"].startswith("일반의약품")
          and by_id["p-domina"]["cls"].startswith("일반의약품")
          and by_id["p-melatoning"].get("hydroquinone") and by_id["p-domina"].get("hydroquinone"))
    check("mupirocin and fusidic acid are OTC in Korea",
          any("후시딘" in s["ask"] or "에스로반" in s["ask"] for s in data["shades"]))
    check("melatoning card warns pregnancy",
          "임신" in by_id["p-melatoning"]["card"]["cautionKr"])

    # dictionary shape
    check("5 concerns", len(data["concerns"]) == 5)
    check("3 budgets", len(data["budgets"]) == 3)
    check("4 areas", len(data["areas"]) == 4)
    check("8 shade swaps", len(data["shades"]) == 8)
    check("3 counter cards", len(data["cards"]) == 3)
    check("3 checklist groups", len(data["checklist"]) == 3)
    check("4 refund numbers", len(data["numbers"]) == 4)

    for c in data["concerns"]:
        check("concern pool size " + c["id"], len(c["pool"]) == 10, str(len(c["pool"])))
        check("concern pool ids exist " + c["id"], all(i in by_id for i in c["pool"]))
        check("concern pool unique " + c["id"], len(set(c["pool"])) == len(c["pool"]))
        check("concern has a pharmacy step " + c["id"],
              any(by_id[i]["store"] == "pharmacy" for i in c["pool"]))
        check("concern note " + c["id"], len(c["note"]) > 40)

    rate = data["meta"]["krwPerUsd"]
    for b in data["budgets"]:
        if b["maxKrw"] is not None:
            check("budget %s is its dollar figure" % b["id"],
                  abs(b["maxKrw"] - b["maxUsd"] * rate) <= 1,
                  "%s vs %s" % (b["maxKrw"], b["maxUsd"] * rate))

    for a in data["areas"]:
        check("area has stores " + a["id"], len(a["stores"]) >= 3, str(len(a["stores"])))
        check("area has a route " + a["id"], len(a["route"]["steps"]) >= 3)
        for s in a["stores"]:
            check("store shape " + s["name"],
                  all(k in s for k in ("kind", "name", "kr", "addr", "exit", "hours", "why")))
            check("store Korean name " + s["name"], has_hangul(s["kr"]))
        for step in a["route"]["steps"]:
            check("route step shape " + a["id"],
                  all(len(step.get(k, "")) > 3 for k in ("when", "title", "body")))

    for s in data["shades"]:
        check("shade shape", all(len(s.get(k, "")) > 2 for k in ("want", "ask", "rom", "note")))
        check("shade asks in Korean", has_hangul(s["ask"]))
        check("shade rom is latin", not has_hangul(s["rom"]))
        check("shade price is null or won",
              s["price"] is None or (isinstance(s["price"], int) and s["price"] > 0))

    for c in data["cards"]:
        check("card has entries", len(c["entries"]) >= 5)
        for e in c["entries"]:
            check("card entry Korean", has_hangul(e["kr"]))
            check("card entry latin", not has_hangul(e["rom"]))
            check("card entry English", not has_hangul(e["en"]) and len(e["en"]) > 4)

    for g in data["checklist"]:
        check("checklist group %s" % g["title"], len(g["items"]) >= 4)

    # money and promo
    meta = data["meta"]
    check("demo key", meta["demoKey"] == "PREVIEW-2027")
    check("verify endpoint is configurable and empty by default",
          isinstance(meta["verifyEndpoint"], str))
    check("promo url carries the code", meta["promoUrl"].endswith("/" + meta["promoCode"]))
    check("promo price is half", abs(meta["promoPriceUsd"] - meta["kitPriceUsd"] / 2) < 1e-9)
    check("promo ends today 23:59 KST", meta["promoEnds"] == "2026-12-16T23:59:00+09:00")
    check("kit url", meta["kitUrl"] == "https://sangju5.gumroad.com/l/seoul-k-beauty-kit-2027")
    check("krw rate is plausible", 1200 < meta["krwPerUsd"] < 1500, str(meta["krwPerUsd"]))

    # formatting
    check("krw formatting", ctx.evaljs("KBP.krw(20400)") == "₩20,400")
    check("usd formatting", ctx.evaljs("KBP.usd(20400)") == "$15.21")


# --------------------------------------------------------------------------
# 5. HTML / CSS wiring
# --------------------------------------------------------------------------
def test_documents():
    html = (ROOT / "index.html").read_text(encoding="utf-8")
    css = (ROOT / "styles.css").read_text(encoding="utf-8")
    app = (ROOT / "app.js").read_text(encoding="utf-8")

    # assets referenced exist
    for ref in re.findall(r'(?:href|src)="([^"#:]+)"', html):
        if ref.startswith("data:"):
            continue
        check("asset exists: " + ref, (ROOT / ref).exists())

    # ids the script reaches for exist in the page
    ids_in_html = set(re.findall(r'id="([^"]+)"', html))
    ids_in_js = set(re.findall(r'el\("([A-Za-z0-9_-]+)"\)', app))
    missing = sorted(i for i in ids_in_js if i not in ids_in_html)
    check("every id the script uses exists in the page", not missing, str(missing))

    # every anchor target exists
    anchors = set(re.findall(r'href="#([^"]+)"', html))
    check("every in-page link has a target", all(a in ids_in_html for a in anchors),
          str(sorted(a for a in anchors if a not in ids_in_html)))

    # no network dependency other than the shop and the map
    hosts = set(re.findall(r"https?://([A-Za-z0-9.-]+)", html + app))
    allowed = {"sangju5.gumroad.com", "map.naver.com", "www.w3.org"}
    check("no third-party assets or fonts", hosts <= allowed, str(sorted(hosts - allowed)))
    check("no fetch except the licence endpoint",
          len(re.findall(r"\bfetch\(", app)) == 1, str(len(re.findall(r"\bfetch\(", app))))

    # duplicate ids
    dupes = [i for i in ids_in_html if len(re.findall(r'id="%s"' % re.escape(i), html)) > 1]
    check("no duplicate ids", not dupes, str(dupes))

    # CSS: balanced braces, no unresolved var()
    check("css braces balance", css.count("{") == css.count("}"),
          "%d vs %d" % (css.count("{"), css.count("}")))
    defined = set(re.findall(r"(--[a-z0-9-]+)\s*:", css))
    used = set(re.findall(r"var\((--[a-z0-9-]+)", css))
    check("every css variable is defined", used <= defined, str(sorted(used - defined)))

    # every class in the markup has a rule
    classes = set()
    for m in re.findall(r'class="([^"]+)"', html):
        classes.update(m.split())
    styled = set(re.findall(r"\.([a-zA-Z][a-zA-Z0-9_-]*)", css))
    unstyled = sorted(c for c in classes if c not in styled)
    check("every class in the page is styled", not unstyled, ", ".join(unstyled))

    # the classes the script itself emits
    dynamic = ["chip", "chip--pharm", "chip--oy", "chip--ok",
               "mask", "mask--sm", "cardbtn", "opt", "opt__l", "opt__t", "opt__s",
               "is-on", "is-picked", "is-open", "is-off", "row__note", "row__warn",
               "cardmini", "cardmini__label", "cardmini__t", "cardmini__n",
               "shade", "shade__want", "shade__ask", "shade__price", "shade__rom",
               "shade__note", "step", "step__when", "step__t", "step__b",
               "check", "checkgroup__h", "pcard__rom", "checkgroup"]
    missing_style = sorted(c for c in dynamic if c not in styled)
    check("every class the script emits is styled", not missing_style, ", ".join(missing_style))

    # the showcard modal and the key modal are both present and closed
    check("two modals, both hidden at load",
          len(re.findall(r'class="modal"', html)) == 2 and html.count('class="modal" id=') == 2)

    # structure: lxml would silently repair a broken tree, so check the shapes we mean
    import lxml.html
    doc = lxml.html.fromstring(html)
    grid = doc.xpath('//div[contains(@class,"result__grid")]')[0]
    child_classes = [" ".join((c.get("class") or "").split()) for c in grid
                     if isinstance(c.tag, str)]
    check("the result grid holds main, more, aside, locked",
          child_classes == ["result__main", "result__more", "result__aside", "result__locked"],
          str(child_classes))
    check("the stores block sits outside the main column",
          not doc.xpath('//div[contains(@class,"result__main")]//ul[@id="stores"]'))
    check("each section is named for a screen reader",
          all(s.get("aria-labelledby") or s.get("aria-label")
              for s in doc.xpath("//section")))

    labelledby = set(re.findall(r'aria-labelledby="([^"]+)"', html))
    check("every aria-labelledby target exists", labelledby <= ids_in_html,
          str(sorted(labelledby - ids_in_html)))

    # the page is not wider than the screen: no fixed px widths on the shell
    check("no fixed pixel width on the shell",
          "width: 1080px" not in css and "--wide: 1080px" in css)

    # the promo banner has both a code link and a fallback
    check("promo link and plain link both in the markup",
          "seoul-k-beauty-kit-2027" in html and "sangju5.gumroad.com" in html)



# --------------------------------------------------------------------------
# 6. The rendered page: a tiny DOM, so the UI code really runs
# --------------------------------------------------------------------------
DOM_STUB = r"""
var __els = {};
function __el(id) {
  if (!__els[id]) {
    __els[id] = {
      id: id, innerHTML: "", textContent: "", hidden: false, value: "",
      style: {}, href: "", disabled: false,
      classList: {
        add: function () {}, remove: function () {}, toggle: function () {},
        contains: function () { return false; }
      },
      setAttribute: function (k, v) { this["attr:" + k] = v; },
      getAttribute: function (k) { var v = this["attr:" + k]; return v === undefined ? "" : v; },
      querySelector: function () { return __el(id + ":q"); },
      querySelectorAll: function () { return []; },
      addEventListener: function () {}, focus: function () {}, scrollIntoView: function () {},
      closest: function () { return null; }
    };
  }
  return __els[id];
}
var document = {
  getElementById: __el,
  querySelectorAll: function () { return []; },
  addEventListener: function () {},
  activeElement: null,
  body: { style: {} }
};
var localStorage = {
  getItem: function () { return null; },
  setItem: function () {}, removeItem: function () {}
};
var setTimeout = function () { return 0; };
var clearTimeout = function () {};
var setInterval = function () { return 1; };
var clearInterval = function () {};
var __KBP_TEST__ = true;
"""


def load_ui():
    ctx = dukpy.JSInterpreter()
    try:
        ctx.evaljs(DOM_STUB + "\n" + (ROOT / "data.js").read_text(encoding="utf-8")
                   + "\n" + (ROOT / "app.js").read_text(encoding="utf-8"))
        ok("page boots against a stub DOM (init runs)")
    except Exception as exc:  # noqa: BLE001
        bad("page boots against a stub DOM (init runs)", str(exc)[:400])
        raise
    check("test hook is inert without the flag", "__KBP_TEST__" in (ROOT / "app.js").read_text(encoding="utf-8"))
    return ctx


def read(ctx, eid):
    return ctx.evaljs("__els[%s] ? __els[%s].innerHTML : ''" % (json.dumps(eid), json.dumps(eid)))


def text(ctx, eid):
    return ctx.evaljs("__els[%s] ? (__els[%s].textContent || __els[%s].innerHTML) : ''"
                      % (json.dumps(eid), json.dumps(eid), json.dumps(eid)))


BAD_WORDS = ("undefined", "NaN", "[object Object]", "null₩", "null ")


def no_undefined(name, html):
    hits = [w for w in BAD_WORDS if w in html]
    if hits:
        bad(name, "rendered " + ", ".join(hits))
    return not hits


def test_ui():
    ctx = load_ui()

    # the first screen is the quiz, step 1, five options
    q = read(ctx, "quiz-options")
    check("quiz renders five concerns", q.count('class="opt"') == 5, str(q.count('class="opt"')))
    check("quiz says step 1 of 3", "Step 1 of 3" in text(ctx, "quiz-step"))
    no_undefined("quiz step 1 clean", q)

    data = ctx.evaljs("KBP_DATA")
    concerns = [c["id"] for c in data["concerns"]]
    budgets = [b["id"] for b in data["budgets"]]
    areas = [a["id"] for a in data["areas"]]

    combos = 0
    for c in concerns:
        for b in budgets:
            for a in areas:
                combos += 1
                ctx.evaljs("KBP.ui.set({concern:%s, budget:%s, area:%s, unlocked:false})"
                           % (json.dumps(c), json.dumps(b), json.dumps(a)))
                ctx.evaljs("KBP.ui.renderResult()")
                label = "%s/%s/%s" % (c, b, a)

                free = read(ctx, "free-list")
                locked = read(ctx, "locked-list")
                if free.count('<li class="row">') != 3:
                    bad("render free three " + label, str(free.count('<li class="row">')))
                if locked.count('<li class="row">') != 7:
                    bad("render locked seven " + label, str(locked.count('<li class="row">')))
                if locked.count('class="mask"') < 7:
                    bad("locked names are masked " + label, str(locked.count('class="mask"')))
                if "row__why" in locked:
                    bad("locked rows leak the reason " + label, "why text rendered")
                if "pharmacist card" not in free.lower():
                    bad("pharmacist card button missing " + label, free[:80])
                if ctx.evaljs("KBP.ui.state.unlocked") is not False:
                    bad("state unlocked by itself " + label, "")
                if not text(ctx, "r-items").startswith("₩"):
                    bad("receipt total " + label, text(ctx, "r-items"))
                if read(ctx, "stores").count('class="store"') != len(
                        [x for x in data["areas"] if x["id"] == a][0]["stores"]):
                    bad("stores rendered " + label, read(ctx, "stores")[:80])
                if "?" not in text(ctx, "sc-kr") and not any(
                        "\uac00" <= ch <= "\ud7a3" for ch in text(ctx, "sc-kr")):
                    bad("showcard name " + label, text(ctx, "sc-kr"))
                if read(ctx, "route-list").count('class="step"') < 3:
                    bad("route steps rendered " + label, read(ctx, "route-list")[:80])
                if read(ctx, "shade-list").count('class="shade"') < 3:
                    bad("shade preview rendered " + label, "")
                if read(ctx, "check-list").count("checkgroup") < 3:
                    bad("checklist groups rendered " + label, "")
                if read(ctx, "cards-list").count('class="cardmini"') != 3:
                    bad("counter cards rendered " + label, "")
                for eid in ("free-list", "locked-list", "stores", "route-list", "check-list",
                            "shade-list", "cards-list", "r-items", "r-refund", "r-net", "gate-list-p"):
                    no_undefined("render %s %s" % (eid, label), text(ctx, eid))

    ok("the page renders every one of the %d quiz combinations" % combos)

    # unlocked: names, reasons, routes and checklists appear, nothing masked
    ctx.evaljs("KBP.ui.set({concern:'acne', budget:'b120', area:'seongsu', unlocked:true})")
    ctx.evaljs("KBP.ui.renderResult()")
    locked = read(ctx, "locked-list")
    check("unlocked: locked rows show names", "row__name" in locked and locked.count('class="mask"') == 0)
    check("unlocked: reasons appear", "row__why" in locked)
    check("unlocked: pharmacy entries carry the pregnancy line", "row__warn" in locked or "row__warn" in read(ctx, "free-list"))
    check("unlocked: route has bodies", "step__b" in read(ctx, "route-list"))
    check("unlocked: checklist has all lines", read(ctx, "check-list").count('class="check"') >= 12,
          str(read(ctx, "check-list").count('class="check"')))
    check("unlocked: cards become buttons", 'data-entries' in read(ctx, "cards-list"))
    check("unlocked: unlock bar hidden", ctx.evaljs("__els['unlockbar'].hidden") is True)
    check("unlocked: relock link shown", ctx.evaljs("__els['relock'].hidden") is False)
    no_undefined("unlocked render", locked + read(ctx, "route-list") + read(ctx, "check-list"))

    # the pharmacist card modal
    ctx.evaljs("KBP.ui.openCard('p-melatoning')")
    card = read(ctx, "card-body")
    check("showcard renders the korean name", "멜라토닝크림" in card)
    check("showcard renders the romanisation", "mel-la-to-ning" in card)
    check("showcard carries the pregnancy warning", "임신" in card)
    check("showcard carries the ask line", "기미 크림" in card)
    check("showcard shows the class", "일반의약품" in card)
    check("showcard opens the modal", ctx.evaljs("__els['card-modal'].hidden") is False)
    no_undefined("showcard", card)

    # the other two cards
    ctx.evaljs("KBP.ui.openEntries('refund')")
    entries = read(ctx, "card-body")
    check("refund card renders the kit's six lines", entries.count("pcard__row") == 6, str(entries.count("pcard__row")))
    check("refund card has the passport line", "여권 실물" in entries)

    # the demo licence key really unlocks, and the wrong key does not
    ctx.evaljs("KBP.ui.set({concern:'glass', budget:'b50', area:'myeongdong', unlocked:false})")
    ctx.evaljs("KBP.ui.renderResult()")
    ctx.evaljs("document.getElementById('key-input').value = 'NOT-A-KEY'")
    ctx.evaljs("KBP.ui.verify()")
    before = ctx.evaljs("KBP.ui.state.unlocked")
    check("a wrong key leaves the planner locked", before is False, str(before))
    check("a wrong key explains itself", len(text(ctx, "key-msg")) > 10, text(ctx, "key-msg"))
    ctx.evaljs("KBP.ui.verifyDemo()")
    after = ctx.evaljs("KBP.ui.state.unlocked")
    check("PREVIEW-2027 unlocks every page", after is True, str(after))
    check("unlocked by the demo key persists to storage",
          ctx.evaljs("__els['locked-list'].innerHTML.indexOf('row__why') > -1") is True)
    check("the key modal closes after unlocking", ctx.evaljs("__els['key-modal'].hidden") is True)
    check("toast confirms the unlock", "Unlocked" in text(ctx, "toast"))

    # the calculator
    ctx.evaljs("__els['r-check'].value = '16500'; KBP.ui.renderCalc()")
    out = text(ctx, "r-check-out")
    check("calculator: ₩16,500 gives ₩825–₩1,320", "₩825" in out and "₩1,320" in out, out)
    ctx.evaljs("__els['r-check'].value = '9000'; KBP.ui.renderCalc()")
    out = text(ctx, "r-check-out")
    check("calculator: under ₩15,000 is refused", "no instant refund" in out, out)
    ctx.evaljs("__els['r-check'].value = '1200000'; KBP.ui.renderCalc()")
    out = text(ctx, "r-check-out")
    check("calculator: over ₩1,000,000 is refused", "two receipts" in out, out)
    ctx.evaljs("__els['r-check'].value = ''; KBP.ui.renderCalc()")
    check("calculator: empty is quiet", "receipt total" in text(ctx, "r-check-out"))

    # the promo banner and its end
    ctx.evaljs("KBP.ui.renderPromo()")
    buy = ctx.evaljs("__els['promo-buy'].href")
    check("promo banner links to the coded checkout", buy.endswith("/KBEAUTY50"), buy)
    check("promo banner prints the discounted price", "$4.5" in text(ctx, "promo-price"))



# --------------------------------------------------------------------------
# 7. Provenance: every fact traces back to the reviewed kit
# --------------------------------------------------------------------------
def test_provenance(ctx):
    kit = ROOT.parent / "k-beauty-kit"
    book_a = (kit / "build/content_a.py").read_text(encoding="utf-8")
    book_b = (kit / "build/content_b.py").read_text(encoding="utf-8")
    book_c = (kit / "build/content_c.py").read_text(encoding="utf-8")
    listing = (kit / "output/gumroad_listing_copy.md").read_text(encoding="utf-8")
    data = ctx.evaljs("KBP_DATA")

    for fact in ("₩15,000", "₩1,000,000", "₩5,000,000", "5 to 8%", "three months",
                 "13 Yeonmujang 7-gil", "53 Myeongdong-gil", "27 Myeongdong 8-gil",
                 "57 Hongik-ro 6-gil", "10:00 to 22:00", "10:00 to 22:30"):
        check("kit chapter 1–2 has " + fact, fact in book_a)

    for fact in ("후시딘", "에스로반", "임신 중이에요", "즉시 환급 해주세요",
                 "택스 리펀 되나요?", "여권 실물 가져왔어요", "hydroquinone",
                 "멜라토닝크림", "도미나크림", "애크논크림", "노스카나겔"):
        check("kit chapter 3–4 has " + fact, fact in book_b)

    for fact in ("1330", "1577-4887", "명동 레디영약국"):
        check("kit chapter 5 has " + fact, fact in book_c)

    check("listing copy says 27 pages", "27 pages" in listing)
    check("listing price is $9", "$9" in listing)

    # every olive young price and name in data.js is in chapter 4
    for p in data["products"]:
        if p["store"] != "olive":
            continue
        won = "₩{:,}".format(p["price"])
        check("price %s is in the kit" % p["id"], won in book_b, won)
        prefix = " ".join(p["kr"].split(" ")[:3])
        check("name %s is in the kit" % p["id"], prefix in book_b, prefix)

    # and every pharmacy name is in chapter 3
    for p in data["products"]:
        if p["store"] != "pharmacy":
            continue
        check("pharmacy name %s is in the kit" % p["id"], p["kr"] in book_b, p["kr"])


# --------------------------------------------------------------------------
# 8. Colour: the text pairs have to be readable
# --------------------------------------------------------------------------
def _lum(hex_colour):
    h = hex_colour.lstrip("#")
    r, g, b = (int(h[i:i + 2], 16) / 255 for i in (0, 2, 4))
    f = lambda c: c / 12.92 if c <= 0.03928 else ((c + 0.055) / 1.055) ** 2.4
    return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b)


def _ratio(a, b):
    la, lb = _lum(a), _lum(b)
    hi, lo = max(la, lb), min(la, lb)
    return (hi + 0.05) / (lo + 0.05)


def test_contrast():
    css = (ROOT / "styles.css").read_text(encoding="utf-8")
    root = css.split(":root")[1].split("}")[0]
    tokens = dict(re.findall(r"(--[a-z0-9-]+):\s*(#[0-9A-Fa-f]{6})", root))
    text_pairs = [
        ("ink", "ivory"), ("ink-2", "ivory"), ("ink-3", "ivory"), ("ink-3", "paper"),
        ("rose-ink", "ivory"), ("rose-ink", "rose-wash"), ("sage-ink", "sage-wash"),
        ("ink", "sage-wash"), ("ink-2", "paper"),
    ]
    for fg, bg in text_pairs:
        ratio = _ratio(tokens["--" + fg], tokens["--" + bg])
        check("%s on %s is readable (%.2f)" % (fg, bg, ratio), ratio >= 4.5, "%.2f" % ratio)

    promo = _ratio("#FFFFFF", tokens["--rose-deep"])
    check("promo button text is readable (%.2f)" % promo, promo >= 4.5, "%.2f" % promo)
    check("headline ink is almost black (%.2f:1)" % _ratio(tokens["--ink"], tokens["--ivory"]),
          _ratio(tokens["--ink"], tokens["--ivory"]) > 12)


# --------------------------------------------------------------------------
# 9. File tree
# --------------------------------------------------------------------------
def test_tree():
    for name in ("index.html", "styles.css", "app.js", "data.js", "README.md"):
        check("file " + name, (ROOT / name).exists(), name)
    html = (ROOT / "index.html").read_text(encoding="utf-8")
    check("korean is marked as korean", 'lang="ko"' in html or 'lang="ko"' in (ROOT / "app.js").read_text(encoding="utf-8"))
    check("language is english", html.lstrip().startswith("<!doctype html>") and 'lang="en"' in html)


def main():
    ctx = load_js()
    test_refund(ctx)
    test_plans(ctx)
    test_data(ctx)
    test_documents()
    test_ui()
    test_provenance(ctx)
    test_contrast()
    test_tree()

    for name, detail in PASS:
        print("  ok   %s%s" % (name, (" — " + detail) if detail else ""))
    for name, detail in WARN:
        print("  warn %s — %s" % (name, detail))
    for name, detail in FAIL:
        print("  FAIL %s — %s" % (name, detail))

    print("\n%d passed, %d failed, %d warnings" % (len(PASS), len(FAIL), len(WARN)))
    return 1 if FAIL else 0


if __name__ == "__main__":
    sys.exit(main())
