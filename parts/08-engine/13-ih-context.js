/* PART of index.html. */
/* Batch 5 context live (owner approved all 22, live-immediately, free
   only): small capped terms for starting goalie/save%, shots/xG, PP/PK
   (continuous, never exactly-5-or-nothing), rest/travel, absences and
   venue/format from the Batch 1 keep-fields. Unknown is no term and a
   wider interval, never a guess. Every coefficient is a placeholder,
   labelled, until settled evidence fits it; a family proven harmful
   auto-demotes (flag persisted) and then applies nothing. Sources:
   NHL api-web is free/no-key but terms-risk (personal non-commercial
   only, anti-scraping terms; refusal degrades wider/NO PLAY);
   MoneyPuck CSV is free non-commercial with credit, nightly, never
   scraped; HockeyTech and European league feeds are free-to-call with
   terms UNVERIFIED. No new scraping of official/reference sites.
   Caps below are self-imposed busy-day design budgets, never a promise
   a cap will not be hit. No price is shown here, ever. */
(function () {
  "use strict";
  var PLACEHOLDER = true;
  var CAPS = { goalie: 0.22, xg: 0.20, pp: 0.16, rest: 0.16,
    absences: 0.22, venue: 0.12, total: 0.45 }; /* placeholder goals */
  var UNKNOWN_WIDEN = 0.012; /* placeholder interval widen per unknown family */
  var SOURCES = {
    nhl: { name: "NHL api-web", terms: "free, no key; terms-risk: personal non-commercial only, anti-scraping terms; refusal degrades wider/NO PLAY",
      dailyBudget: 240, spacingMs: 1000, cacheMin: 15 },
    moneypuck: { name: "MoneyPuck CSV", terms: "free non-commercial, nightly CSV only, never scrape site pages",
      credit: "Data: MoneyPuck.com", dailyBudget: 1, spacingMs: 86400000, cacheMin: 1440 },
    hockeytech: { name: "HockeyTech/LeagueStat feed", terms: "free-to-call public client keys; terms UNVERIFIED; cache hard, refusal degrades",
      dailyBudget: 200, spacingMs: 1000, cacheMin: 720 },
    european: { name: "European league feeds (SHL/Liiga/DEL/KHL/Czech/ICEHL)", terms: "free-to-call wrappers; terms UNVERIFIED; refusal degrades wider/NO PLAY",
      dailyBudget: 200, spacingMs: 1000, cacheMin: 720 }
  };
  var fin = function (v) { return v !== null && v !== undefined && v !== "" && Number.isFinite(Number(v)); };
  var clamp = function (x, lo, hi) { return Math.max(lo, Math.min(hi, x)); };
  var shrink = function (n, k) { n = Math.max(0, fin(n) ? Number(n) : 0); return n / (n + k); };

  /* each family returns {known, dt, dd} or {known:false}; dt moves the
     expected total, dd the margin (home minus away), both in goals */
  function goalieTerm(g) {
    if (!g || !fin(g.homeSave) || !fin(g.awaySave)) return { known: false };
    var hs = Number(g.homeSave), as = Number(g.awaySave);
    if (hs < 0.80 || hs > 0.97 || as < 0.80 || as > 0.97) return { known: false };
    var wH = shrink(g.homeShots, 400) * clamp(fin(g.homeStartP) ? Number(g.homeStartP) : 0.7, 0, 1);
    var wA = shrink(g.awayShots, 400) * clamp(fin(g.awayStartP) ? Number(g.awayStartP) : 0.7, 0, 1);
    var league = 0.905; /* placeholder league save% */
    /* a better home goalie cuts away goals: dd up, dt down (and mirror) */
    var cutA = clamp((hs - league) * 30, -1, 1) * 0.18 * wH; /* placeholder */
    var cutH = clamp((as - league) * 30, -1, 1) * 0.18 * wA;
    return { known: true, dt: clamp(-(cutA + cutH), -CAPS.goalie, CAPS.goalie),
      dd: clamp(cutA - cutH, -CAPS.goalie, CAPS.goalie) };
  }
  function xgTerm(x) {
    if (!x || !fin(x.homeFor) || !fin(x.homeAgainst) || !fin(x.awayFor) || !fin(x.awayAgainst)) return { known: false };
    var w = shrink(x.games, 15); /* placeholder shrinkage by games */
    var lamH = 0.5 * (Number(x.homeFor) + Number(x.awayAgainst));
    var lamA = 0.5 * (Number(x.awayFor) + Number(x.homeAgainst));
    if (!(lamH > 0.2 && lamH < 6 && lamA > 0.2 && lamA < 6)) return { known: false };
    /* only the deviation from a league-average game speaks, capped */
    var dt = clamp(((lamH + lamA) - 5.6) * 0.10 * w, -CAPS.xg, CAPS.xg);
    var dd = clamp((lamH - lamA) * 0.12 * w, -CAPS.xg, CAPS.xg);
    return { known: true, dt: dt, dd: dd };
  }
  function ppTerm(p) {
    if (!p || !fin(p.homePP) || !fin(p.homePK) || !fin(p.awayPP) || !fin(p.awayPK)) return { known: false };
    var vals = [p.homePP, p.homePK, p.awayPP, p.awayPK].map(Number);
    if (vals.some(function (v) { return v < 0 || v > 0.6 && v < 0.6 || v > 1; })) return { known: false };
    if (vals[0] > 0.6 || vals[2] > 0.6 || vals[1] < 0.5 || vals[3] < 0.5) return { known: false };
    /* continuous: opportunities shrink the term, partial data still speaks */
    var w = shrink(Math.min(fin(p.homeOpp) ? Number(p.homeOpp) : 20, fin(p.awayOpp) ? Number(p.awayOpp) : 20), 25);
    var homeEdge = (vals[0] - (1 - vals[3])) + ((1 - vals[2]) - (1 - vals[1])); /* placeholder */
    var dd = clamp(homeEdge * 0.55 * w, -CAPS.pp, CAPS.pp);
    var dt = clamp(((vals[0] + vals[2]) - 0.40) * 0.25 * w, -CAPS.pp, CAPS.pp);
    return { known: true, dt: dt, dd: dd };
  }
  function restTerm(r) {
    if (!r || !fin(r.homeDays) || !fin(r.awayDays)) return { known: false };
    var restEdge = clamp(Number(r.homeDays), 0, 5) - clamp(Number(r.awayDays), 0, 5);
    var trav = (fin(r.awayTravelKm) ? Number(r.awayTravelKm) : 0) - (fin(r.homeTravelKm) ? Number(r.homeTravelKm) : 0);
    var dd = clamp(restEdge * 0.045 + clamp(trav, -3000, 3000) / 3000 * 0.05, -CAPS.rest, CAPS.rest);
    var b2b = (Number(r.homeDays) === 0 ? 1 : 0) + (Number(r.awayDays) === 0 ? 1 : 0);
    return { known: true, dt: clamp(b2b * 0.03, 0, CAPS.rest), dd: dd }; /* placeholder */
  }
  function absencesTerm(a) {
    if (!a || !fin(a.homeValue) || !fin(a.awayValue)) return { known: false };
    var dd = clamp((Number(a.awayValue) - Number(a.homeValue)) * 0.35, -CAPS.absences, CAPS.absences);
    var dt = clamp(-(Number(a.homeValue) + Number(a.awayValue)) * 0.08, -CAPS.absences, 0);
    return { known: true, dt: dt, dd: dd }; /* placeholder values in goals */
  }
  function venueTerm(v) {
    if (!v || (v.neutral === undefined && !v.format && !fin(v.periods))) return { known: false };
    /* neutral ice removes part of the home edge; known format/periods
       from keep-fields stops the unknown widening for this family */
    var dd = v.neutral ? -CAPS.venue : 0;
    var dt = fin(v.periods) && Number(v.periods) !== 3 ? clamp((Number(v.periods) - 3) * 0.1, -CAPS.venue, CAPS.venue) : 0;
    return { known: true, dt: dt, dd: dd };
  }
  var FAMILIES = { goalie: goalieTerm, xg: xgTerm, pp: ppTerm,
    rest: restTerm, absences: absencesTerm, venue: venueTerm };

  function terms(ctx, opts) {
    ctx = ctx || {}; opts = opts || {};
    var flags = opts.flags || {};
    var dt = 0, dd = 0, unknown = [], families = {}, known = [];
    Object.keys(FAMILIES).forEach(function (name) {
      if (flags[name] === "demoted") {
        families[name] = { known: false, demoted: true, dt: 0, dd: 0 };
        return;
      }
      var t = FAMILIES[name](ctx[name]);
      if (!t.known) { unknown.push(name); families[name] = { known: false, dt: 0, dd: 0 }; return; }
      families[name] = { known: true, dt: t.dt, dd: t.dd };
      known.push(name); dt += t.dt; dd += t.dd;
    });
    dt = clamp(dt, -CAPS.total, CAPS.total);
    dd = clamp(dd, -CAPS.total, CAPS.total);
    var widen = unknown.length * UNKNOWN_WIDEN;
    return { dt: dt, dd: dd, widen: widen, unknown: unknown, known: known,
      families: families, placeholder: PLACEHOLDER,
      why: "Context live (placeholder caps): " +
        (known.length ? known.join(", ") + " applied" : "nothing known") +
        (unknown.length ? "; unknown " + unknown.join(", ") + " = no term, wider range" : "") + "." };
  }

  /* shift the coherent grid by (dt, dd) once; widen sigma for unknowns.
     Uses Batch 4 grid when present so every market stays coherent. */
  function apply(model, ctx, opts) {
    opts = opts || {};
    var flags = opts.flags || loadFlags(opts.storage);
    var t = terms(ctx, { flags: flags });
    if (!model) return { model: model, terms: t };
    var out = model;
    var t0 = fin(model.t) ? Number(model.t) : model.lamH + model.lamA;
    var d0 = fin(model.d) ? Number(model.d) : model.lamH - model.lamA;
    var B4 = (typeof window !== "undefined" && window.IHBatch4) || null;
    if (B4 && (t.dt || t.dd)) {
      out = B4.grid(t0 + t.dt, d0 + t.dd, model.share || [0.31, 0.35, 0.34], {});
      ["sigT", "sigD", "nEff", "intervalSource", "formula", "wRated", "ageDays", "correction"]
        .forEach(function (k) { if (model[k] !== undefined) out[k] = model[k]; });
    } else if (t.dt || t.dd) {
      out = Object.assign({}, model, { t: t0 + t.dt, d: d0 + t.dd,
        lamH: model.lamH + (t.dt + t.dd) / 2, lamA: model.lamA + (t.dt - t.dd) / 2 });
    } else out = Object.assign({}, model);
    var sigW = Math.sqrt(1 + t.widen * 8); /* placeholder sigma widening */
    if (fin(out.sigT)) out.sigT = Number(out.sigT) * sigW;
    if (fin(out.sigD)) out.sigD = Number(out.sigD) * sigW;
    out.context = t; out.contextWhy = t.why; out.contextWiden = t.widen;
    return { model: out, terms: t };
  }

  /* --- adapters: pure parsers of already-fetched payloads. Fetching is
     budget-guarded below; a refusal or garbage payload is unknown. --- */
  function parseNhlGoalies(j) {
    try {
      var hg = j && j.homeTeam && j.homeTeam.goalies && j.homeTeam.goalies[0];
      var ag = j && j.awayTeam && j.awayTeam.goalies && j.awayTeam.goalies[0];
      if (!hg || !ag || !fin(hg.savePctg) || !fin(ag.savePctg)) return null;
      return { homeSave: Number(hg.savePctg), awaySave: Number(ag.savePctg),
        homeShots: fin(hg.shotsAgainst) ? Number(hg.shotsAgainst) : (Number(hg.gamesStarted) || 0) * 30,
        awayShots: fin(ag.shotsAgainst) ? Number(ag.shotsAgainst) : (Number(ag.gamesStarted) || 0) * 30,
        homeStartP: 0.8, awayStartP: 0.8, /* placeholder until lineup known */
        source: "nhl-api-web", terms: SOURCES.nhl.terms };
    } catch (_e) { return null; }
  }
  function parseMoneyPuckCsv(csv, home, away) {
    try {
      var lines = String(csv || "").trim().split(/\r?\n/);
      if (lines.length < 3) return null;
      var head = lines[0].split(",").map(function (s) { return s.trim(); });
      var ix = function (n) { return head.indexOf(n); };
      if (ix("team") < 0 || ix("xGoalsFor") < 0 || ix("xGoalsAgainst") < 0 || ix("games") < 0) return null;
      var rows = {};
      lines.slice(1).forEach(function (ln) {
        var c = ln.split(",");
        rows[String(c[ix("team")]).trim()] = { f: Number(c[ix("xGoalsFor")]), a: Number(c[ix("xGoalsAgainst")]), g: Number(c[ix("games")]) };
      });
      var h = rows[home], a = rows[away];
      if (!h || !a || !(h.g > 0) || !(a.g > 0)) return null;
      return { homeFor: h.f / h.g, homeAgainst: h.a / h.g, awayFor: a.f / a.g,
        awayAgainst: a.a / a.g, games: Math.min(h.g, a.g),
        source: "moneypuck", credit: SOURCES.moneypuck.credit, terms: SOURCES.moneypuck.terms };
    } catch (_e) { return null; }
  }
  function parseHockeyTech(j) {
    try {
      if (!j || !j.home || !j.away || !fin(j.home.ppPct) || !fin(j.away.ppPct)) return null;
      var pc = function (v) { v = Number(v); return v > 1 ? v / 100 : v; };
      return { homePP: pc(j.home.ppPct), homePK: pc(j.home.pkPct),
        awayPP: pc(j.away.ppPct), awayPK: pc(j.away.pkPct),
        homeOpp: fin(j.home.ppOpp) ? Number(j.home.ppOpp) : 20,
        awayOpp: fin(j.away.ppOpp) ? Number(j.away.ppOpp) : 20,
        source: "hockeytech", terms: SOURCES.hockeytech.terms };
    } catch (_e) { return null; }
  }
  function parseEuropean(j) {
    try {
      if (!j || !j.home || !j.away || !fin(j.home.shotsFor) || !fin(j.away.shotsFor)) return null;
      var per = function (v) { return Number(v) / 10; }; /* placeholder shots->xG scale */
      return { homeFor: per(j.home.shotsFor), homeAgainst: per(j.home.shotsAgainst),
        awayFor: per(j.away.shotsFor), awayAgainst: per(j.away.shotsAgainst),
        games: Math.min(Number(j.home.games) || 0, Number(j.away.games) || 0),
        source: "european", terms: SOURCES.european.terms };
    } catch (_e) { return null; }
  }
  /* busy-day budget guard: self-imposed design caps, refusal degrades */
  function budget(source, state) {
    var s = SOURCES[source];
    if (!s) return { allowed: false, degrade: "unknown source: wider interval, NO PLAY if thin" };
    var used = state && fin(state.usedToday) ? Number(state.usedToday) : 0;
    var refused = !!(state && state.refused);
    var allowed = !refused && used < s.dailyBudget;
    return { allowed: allowed, budget: s.dailyBudget, usedToday: used,
      spacingMs: s.spacingMs, cacheMin: s.cacheMin, terms: s.terms,
      degrade: allowed ? "" : "cap/refusal: wider interval, NO PLAY if evidence thin; cap never promised" };
  }

  /* --- auto-demote flags, persisted --- */
  var FLAGS_KEY = "IH_CONTEXT_FLAGS_V1";
  function storageOf(s) {
    if (s) return s;
    try { return typeof localStorage !== "undefined" ? localStorage : null; } catch (_e) { return null; }
  }
  function loadFlags(s) {
    var st = storageOf(s); if (!st) return {};
    try { var v = JSON.parse(st.getItem(FLAGS_KEY) || "{}"); return v && typeof v === "object" ? v : {}; }
    catch (_e) { return {}; }
  }
  function saveFlags(flags, s) {
    var st = storageOf(s); if (!st) return false;
    try { st.setItem(FLAGS_KEY, JSON.stringify(flags || {})); return true; } catch (_e) { return false; }
  }
  /* proof bar governs demotion, not first serving (Batch 4 judge) */
  function judgeFamily(name, rows, s) {
    var B4 = (typeof window !== "undefined" && window.IHBatch4) || null;
    var verdict;
    if (B4) verdict = B4.demoteJudge(rows);
    else { /* same proof bar, self-contained */
      var diffs = [];
      (rows || []).forEach(function (r) {
        if (!r || !fin(r.pNew) || !fin(r.pOld) || !(r.w === 0 || r.w === 1)) return;
        var ll = function (p) { var q = clamp(Number(p), 0.01, 0.99); return r.w ? Math.log(q) : Math.log(1 - q); };
        diffs.push(ll(r.pOld) - ll(r.pNew));
      });
      var n = diffs.length;
      if (n < 100) verdict = { demote: false, n: n, why: "thin evidence, keeps serving" };
      else {
        var mean = diffs.reduce(function (a, b) { return a + b; }, 0) / n;
        var sd = Math.sqrt(diffs.reduce(function (s, x) { return s + (x - mean) * (x - mean); }, 0) / Math.max(1, n - 1));
        var se = sd / Math.sqrt(n);
        verdict = { demote: mean > 2 * se && mean > 0.002, n: n, mean: mean, se: se,
          why: mean > 2 * se ? "proven harm beyond 2SE, auto-demote" : "no proven harm" };
      }
    }
    if (verdict.demote) { var f = loadFlags(s); f[name] = "demoted"; saveFlags(f, s); }
    return verdict;
  }

  var api = { PLACEHOLDER: PLACEHOLDER, CAPS: CAPS, SOURCES: SOURCES,
    terms: terms, apply: apply, budget: budget,
    parseNhlGoalies: parseNhlGoalies, parseMoneyPuckCsv: parseMoneyPuckCsv,
    parseHockeyTech: parseHockeyTech, parseEuropean: parseEuropean,
    loadFlags: loadFlags, saveFlags: saveFlags, judgeFamily: judgeFamily };
  if (typeof window !== "undefined") window.IHBatch5 = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})();
