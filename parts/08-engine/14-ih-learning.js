/* PART of index.html. */
/* Batch 6 final learning (owner approved all 22, live-immediately,
   free only): ONE calibration stack replaces stacked shrink-only
   refits. Hierarchical logit calibration
   logit(q) = a + b*logit(p) + g*logit(pMarket), pooled -> market ->
   league x market, each level shrunk by n/(n+200) / n/(n+300)
   (placeholder shrinkage). pMarket is the power-de-vigged book
   chance: a prior only, bounded, NEVER displayed, and calibration
   NEVER resurrects a NO PLAY. Identity until settled evidence
   exists; proven harm auto-demotes (Batch 4 judge), thin evidence
   keeps serving. EV margin starts at zero and moves only on a
   proven losing band. League monitor pauses/probations/cell-pauses;
   permanent kill is owner-only. Parlay joint chance is internal
   ranking only (Gaussian copula, placeholder rhos): joint chance,
   joint price and return are never shown. Drift alarms, rollback
   drill and the storage budget are labelled estimates. The Odds
   API free closing check is budget-labelled and stays disabled
   until the owner supplies a key; no key is invented here. The
   private brain serves only past the proof bar, otherwise it is
   honestly OFF. No price is shown here, ever. */
(function () {
  "use strict";
  var PLACEHOLDER = true;
  var CAPS = { move: 0.08, gamma: 0.35, a: 0.6, bLo: 0.6, bHi: 1.4,
    evMarginMax: 0.05, rhoSame: 0.18, rhoLeague: 0.08, rhoBase: 0.02 };
  var fin = function (v) { return v !== null && v !== undefined && v !== "" && Number.isFinite(Number(v)); };
  var clamp = function (x, lo, hi) { return Math.max(lo, Math.min(hi, x)); };
  var logit = function (p) { p = clamp(Number(p), 1e-6, 1 - 1e-6); return Math.log(p / (1 - p)); };
  var sigmoid = function (x) { return 1 / (1 + Math.exp(-clamp(x, -30, 30))); };

  /* Power de-vig: find exponent k with sum(price^-k) = 1, so the
     favourite is shortened less than under proportional de-vig. */
  function powerDevig(prices) {
    if (!Array.isArray(prices) || prices.length < 2) return null;
    var ps = prices.map(Number);
    if (ps.some(function (p) { return !(p > 1 && p < 1000); })) return null;
    var lo = 0.01, hi = 5, k = 1;
    for (var i = 0; i < 80; i++) {
      k = (lo + hi) / 2;
      var s = ps.reduce(function (t, p) { return t + Math.pow(p, -k); }, 0);
      if (s > 1) lo = k; else hi = k;
    }
    var out = ps.map(function (p) { return Math.pow(p, -k); });
    var tot = out.reduce(function (t, x) { return t + x; }, 0);
    return out.map(function (x) { return x / tot; });
  }

  /* One calibration stack. coeffs {a,b,g} with evidence count n;
     shrinkage n/(n+200) keeps thin evidence near identity. The move
     from p is bounded; the market prior term is bounded by gamma. */
  function calibrate(p, o) {
    o = o || {};
    p = Number(p);
    if (!(p > 0 && p < 1)) return p;
    var n = Math.max(0, fin(o.n) ? Number(o.n) : 0);
    if (!o.coeffs || n <= 0 || o.demoted) return p;
    var w = n / (n + 200); /* placeholder shrinkage */
    var a = clamp(fin(o.coeffs.a) ? Number(o.coeffs.a) : 0, -CAPS.a, CAPS.a) * w;
    var b = 1 + (clamp(fin(o.coeffs.b) ? Number(o.coeffs.b) : 1, CAPS.bLo, CAPS.bHi) - 1) * w;
    var g = clamp(fin(o.coeffs.g) ? Number(o.coeffs.g) : 0, 0, CAPS.gamma) * w;
    var x = a + b * logit(p);
    if (g > 0 && fin(o.marketP) && Number(o.marketP) > 0 && Number(o.marketP) < 1)
      x += g * logit(Number(o.marketP));
    return clamp(sigmoid(x), Math.max(0.001, p - CAPS.move), Math.min(0.999, p + CAPS.move));
  }

  /* Apply to a live pick only. A NO PLAY stays NO PLAY whatever the
     market says; the market prior itself is never stored on the
     pick, so nothing downstream can display it. */
  function applyPick(pick, o) {
    if (!pick || pick.pick === "NO PLAY" || pick.noPlay === true) return pick;
    var push = clamp(fin(pick.pushProbability) ? Number(pick.pushProbability) : 0, 0, 0.99);
    var cond = Number(pick.winProbability) / Math.max(1e-9, 1 - push);
    if (!(cond > 0 && cond < 1)) return pick;
    var q = calibrate(cond, o || {});
    pick.winProbability = q * (1 - push);
    if (fin(pick.lossProbability)) pick.lossProbability = (1 - q) * (1 - push);
    pick.calibration = { applied: Math.abs(q - cond) > 1e-12,
      n: Math.max(0, fin(o && o.n) ? Number(o.n) : 0), placeholder: true };
    return pick;
  }

  /* Hierarchical fit on settled rows {p, y, market, league, marketP}.
     Pooled intercept/slope by simple IRLS on logit(p); market and
     league x market cells are intercept offsets shrunk toward the
     pooled fit. Gamma (market prior weight) fitted on pooled rows
     that carry a market chance, bounded. */
  function fitLevel(rows) {
    var n = rows.length;
    if (!n) return { a: 0, b: 1, g: 0, n: 0 };
    var a = 0, b = 1, g = 0;
    for (var it = 0; it < 25; it++) {
      var ga = 0, gb = 0, gg = 0, haa = 1e-6, hab = 0, hag = 0, hbb = 1e-6, hbg = 0, hgg = 1e-6;
      rows.forEach(function (r) {
        var lp = logit(r.p), lm = fin(r.marketP) ? logit(r.marketP) : 0;
        var q = sigmoid(a + b * lp + g * lm), d = Number(r.y) - q, v = Math.max(1e-6, q * (1 - q));
        ga += d; gb += d * lp; gg += d * lm;
        haa += v; hab += v * lp; hag += v * lm; hbb += v * lp * lp; hbg += v * lp * lm; hgg += v * lm * lm;
      });
      /* ridge toward identity keeps thin fits honest */
      ga -= a * 2; gb -= (b - 1) * 2; gg -= g * 8; haa += 2; hbb += 2; hgg += 8;
      var step = solve3([[haa, hab, hag], [hab, hbb, hbg], [hag, hbg, hgg]], [ga, gb, gg]);
      if (!step) break;
      a += clamp(step[0], -0.5, 0.5); b += clamp(step[1], -0.3, 0.3); g += clamp(step[2], -0.2, 0.2);
      a = clamp(a, -CAPS.a, CAPS.a); b = clamp(b, CAPS.bLo, CAPS.bHi); g = clamp(g, 0, CAPS.gamma);
    }
    return { a: a, b: b, g: g, n: n };
  }
  function solve3(m, v) {
    var d = m[0][0] * (m[1][1] * m[2][2] - m[1][2] * m[2][1])
          - m[0][1] * (m[1][0] * m[2][2] - m[1][2] * m[2][0])
          + m[0][2] * (m[1][0] * m[2][1] - m[1][1] * m[2][0]);
    if (!Number.isFinite(d) || Math.abs(d) < 1e-12) return null;
    var rep = function (col) {
      var mm = m.map(function (row, i) { return row.map(function (x, j) { return j === col ? v[i] : x; }); });
      return (mm[0][0] * (mm[1][1] * mm[2][2] - mm[1][2] * mm[2][1])
            - mm[0][1] * (mm[1][0] * mm[2][2] - mm[1][2] * mm[2][0])
            + mm[0][2] * (mm[1][0] * mm[2][1] - mm[1][1] * mm[2][0])) / d;
    };
    return [rep(0), rep(1), rep(2)];
  }
  function fitCalibration(rows) {
    rows = (Array.isArray(rows) ? rows : []).filter(function (r) {
      return r && Number(r.p) > 0 && Number(r.p) < 1 && (Number(r.y) === 0 || Number(r.y) === 1);
    });
    var pooled = fitLevel(rows);
    var byMarket = {}, byCell = {};
    rows.forEach(function (r) {
      var mk = String(r.market || "?"), ck = String(r.league || "?") + "|" + mk;
      (byMarket[mk] = byMarket[mk] || []).push(r);
      (byCell[ck] = byCell[ck] || []).push(r);
    });
    var shrinkTo = function (fit, parent, k) {
      var w = fit.n / (fit.n + k);
      return { a: parent.a + (fit.a - parent.a) * w, b: parent.b + (fit.b - parent.b) * w,
        g: parent.g + (fit.g - parent.g) * w, n: fit.n };
    };
    var markets = {}, cells = {};
    Object.keys(byMarket).forEach(function (mk) { markets[mk] = shrinkTo(fitLevel(byMarket[mk]), pooled, 200); });
    Object.keys(byCell).forEach(function (ck) {
      var mk = ck.split("|")[1];
      cells[ck] = shrinkTo(fitLevel(byCell[ck]), markets[mk] || pooled, 300);
    });
    return { pooled: pooled, markets: markets, cells: cells, placeholder: true,
      cell: function (league, market) {
        return cells[String(league || "?") + "|" + String(market || "?")]
          || markets[String(market || "?")] || pooled;
      } };
  }

  /* EV margin: zero start. Moves only when the thin-edge band
     (0 < EV <= 0.05) is proven losing: n >= 300 settled, mean
     return negative with its upper 95% bound below zero. */
  function evMargin(rows) {
    var band = (Array.isArray(rows) ? rows : []).filter(function (r) {
      return r && fin(r.ev) && fin(r.ret) && Number(r.ev) > 0 && Number(r.ev) <= 0.05;
    });
    if (band.length < 300) return { margin: 0, n: band.length, placeholder: true };
    var mean = band.reduce(function (t, r) { return t + Number(r.ret); }, 0) / band.length;
    var sd = Math.sqrt(band.reduce(function (t, r) { return t + Math.pow(Number(r.ret) - mean, 2); }, 0) / band.length);
    var upper = mean + 1.96 * sd / Math.sqrt(band.length);
    if (!(mean < 0 && upper < 0)) return { margin: 0, n: band.length, placeholder: true };
    return { margin: clamp(-mean, 0.01, CAPS.evMarginMax), n: band.length, placeholder: true };
  }

  /* League monitor: settled rows {league, market, p, y, ret}.
     Pause on proven harm, probation on warning, cell-pause scopes
     to league x market. Permanent kill needs the owner's word. */
  function monitorState(rows) {
    var n = rows.length;
    if (n < 60) return "live";
    var meanRet = rows.reduce(function (t, r) { return t + (fin(r.ret) ? Number(r.ret) : 0); }, 0) / n;
    var brier = rows.reduce(function (t, r) { return t + Math.pow(Number(r.p) - Number(r.y), 2); }, 0) / n;
    var base = rows.reduce(function (t, r) { var p = Number(r.p); return t + p * (1 - p); }, 0) / n;
    if (n >= 150 && meanRet < -0.08 && brier > base + 0.02) return "paused";
    if (meanRet < -0.03 || brier > base + 0.03) return "probation";
    return "live";
  }
  function leagueMonitor(rows, o) {
    o = o || {};
    var ownerKill = Array.isArray(o.ownerKill) ? o.ownerKill.map(String) : [];
    var byLeague = {};
    (Array.isArray(rows) ? rows : []).forEach(function (r) {
      if (!r || !fin(r.p) || !(Number(r.y) === 0 || Number(r.y) === 1)) return;
      var lg = String(r.league || "?");
      (byLeague[lg] = byLeague[lg] || []).push(r);
    });
    var out = {};
    Object.keys(byLeague).forEach(function (lg) {
      var cells = {}, byCell = {};
      byLeague[lg].forEach(function (r) {
        var mk = String(r.market || "?");
        (byCell[mk] = byCell[mk] || []).push(r);
      });
      Object.keys(byCell).forEach(function (mk) { cells[mk] = monitorState(byCell[mk]); });
      out[lg] = { state: monitorState(byLeague[lg]), cells: cells,
        n: byLeague[lg].length, permanentKill: ownerKill.indexOf(lg) >= 0, placeholder: true };
    });
    return out;
  }

  /* Parlay joint chance, INTERNAL ranking only: one-factor Gaussian
     copula with placeholder rhos (same league+direction strongest).
     Ranking uses lower-bound (qLo) joint EV. Joint chance, joint
     price and return are never shown to the owner. */
  function normCdf(x) {
    var t = 1 / (1 + 0.2316419 * Math.abs(x));
    var d = 0.3989422804014327 * Math.exp(-x * x / 2);
    var p = d * t * (0.319381530 + t * (-0.356563782 + t * (1.781477937 + t * (-1.821255978 + t * 1.330274429))));
    return x >= 0 ? 1 - p : p;
  }
  function normInv(p) {
    p = clamp(p, 1e-9, 1 - 1e-9);
    var a = [-3.969683028665376e1, 2.209460984245205e2, -2.759285104469687e2, 1.383577518672690e2, -3.066479806614716e1, 2.506628277459239];
    var b = [-5.447609879822406e1, 1.615858368580409e2, -1.556989798598866e2, 6.680131188771972e1, -1.328068155288572e1];
    var c = [-7.784894002430293e-3, -3.223964580411365e-1, -2.400758277161838, -2.549732539343734, 4.374664141464968, 2.938163982698783];
    var d = [7.784695709041462e-3, 3.224671290700398e-1, 2.445134137142996, 3.754408661907416];
    var plow = 0.02425, q, r;
    if (p < plow) { q = Math.sqrt(-2 * Math.log(p));
      return (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) /
             ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1); }
    if (p > 1 - plow) { q = Math.sqrt(-2 * Math.log(1 - p));
      return -(((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) /
              ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1); }
    q = p - 0.5; r = q * q;
    return (((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q /
           (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1);
  }
  function pairRho(a, b) {
    if (a.league && a.league === b.league && a.dir && a.dir === b.dir) return CAPS.rhoSame;
    if (a.league && a.league === b.league) return CAPS.rhoLeague;
    return CAPS.rhoBase;
  }
  function jointOf(qs, rho) {
    if (!qs.length) return 1;
    if (qs.length === 1) return qs[0];
    var z = qs.map(normInv), sr = Math.sqrt(rho), si = Math.sqrt(1 - rho), total = 0;
    /* Gauss-Hermite-ish fixed grid over the shared factor */
    for (var i = -40; i <= 40; i++) {
      var f = i / 10, w = Math.exp(-f * f / 2) / Math.sqrt(2 * Math.PI) * 0.1, prod = 1;
      for (var j = 0; j < z.length; j++) prod *= normCdf((z[j] - sr * f) / si);
      total += w * prod;
    }
    return clamp(total, 0, 1);
  }
  function parlayJoint(legs) {
    legs = (Array.isArray(legs) ? legs : []).filter(function (l) { return l && Number(l.q) > 0 && Number(l.q) < 1; });
    if (!legs.length) return { joint: 0, jointLo: 0, rho: 0, rankScore: -1, placeholder: true };
    var rho = 0, pairs = 0;
    for (var i = 0; i < legs.length; i++) for (var j = i + 1; j < legs.length; j++) { rho += pairRho(legs[i], legs[j]); pairs++; }
    rho = pairs ? rho / pairs : 0;
    var joint = jointOf(legs.map(function (l) { return Number(l.q); }), rho);
    var jointLo = jointOf(legs.map(function (l) {
      return clamp(fin(l.qLo) ? Number(l.qLo) : Number(l.q), 0.001, 0.999);
    }), rho);
    var priceProd = legs.reduce(function (t, l) { return t * (fin(l.price) && Number(l.price) > 1 ? Number(l.price) : 1); }, 1);
    return { joint: joint, jointLo: jointLo, rho: rho,
      rankScore: jointLo * priceProd - 1, placeholder: true };
  }
  function parlayDisplay() {
    /* Deliberately number-free: joint chance/price/return not shown. */
    return "Legs ranked by honest lower-bound value; combined chance is not shown.";
  }

  /* Drift alarms on daily Brier/coverage rows; placeholder bars. */
  function driftAlarms(days) {
    days = (Array.isArray(days) ? days : []).filter(function (d) { return d && fin(d.brier); });
    var alarms = [];
    if (days.length >= 2) {
      var first = Number(days[0].brier), last = Number(days[days.length - 1].brier);
      if (last - first > 0.03) alarms.push({ kind: "brier_drift", from: first, to: last, placeholder: true });
    }
    days.forEach(function (d) {
      if (fin(d.coverage) && Number(d.coverage) < 0.5)
        alarms.push({ kind: "coverage_low", day: d.day || null, placeholder: true });
    });
    return { alarms: alarms, placeholder: true };
  }
  /* Rollback drill: demote every live family, prove picks fall back
     to identity, restore. Deletes nothing, ever. */
  function rollbackDrill(flags) {
    var before = Object.assign({}, flags || {});
    var demoted = {};
    Object.keys(before).forEach(function (k) { demoted[k] = "demoted"; });
    var identity = Math.abs(calibrate(0.62, { coeffs: { a: 1, b: 1, g: 1 }, n: 5000,
      marketP: 0.9, demoted: demoted.calibration === "demoted" }) - 0.62) < 1e-12;
    return { ok: identity, deleted: 0, restored: true,
      families: Object.keys(before), placeholder: true };
  }
  /* Storage budget: labelled estimate against R2 free caps
     (10 GB storage; overage behaviour unverified). Alarm at 70%. */
  function storageBudget(o) {
    o = o || {};
    var bytes = ["predictionsBytes", "closingBytes", "coverageBytes"].reduce(function (t, k) {
      return t + Math.max(0, fin(o[k]) ? Number(o[k]) : 0);
    }, 0);
    var cap = 10e9, frac = bytes / cap;
    return { estimate: true, bytes: bytes, fractionOfCap: frac,
      alarm: frac >= 0.7, label: "Estimate vs R2 free 10GB cap; overage unverified" };
  }

  /* Odds API free closing check (NHL/AHL/SHL/Liiga only on free
     tier): 500 credits/month, cost markets x regions. Disabled
     until the owner supplies a key; no key is invented or stored. */
  var ODDS_BUDGET = { creditsPerMonth: 500, designPerDay: 16,
    leagues: ["NHL", "AHL", "SHL", "Liiga"], placeholder: true };
  function oddsApiBudget(o) {
    o = o || {};
    var used = Math.max(0, fin(o.used) ? Number(o.used) : 0);
    return { allowed: used < ODDS_BUDGET.creditsPerMonth,
      remaining: Math.max(0, ODDS_BUDGET.creditsPerMonth - used),
      budget: ODDS_BUDGET };
  }
  function oddsApiClosing(o) {
    o = o || {};
    if (!o.key) return { enabled: false, why: "no_key", budget: ODDS_BUDGET, rows: [] };
    var rows = [];
    (Array.isArray(o.payload) ? o.payload : []).forEach(function (ev) {
      (ev && ev.bookmakers || []).forEach(function (bk) {
        (bk && bk.markets || []).forEach(function (mk) {
          if (mk.key !== "totals") return;
          var over = (mk.outcomes || []).find(function (x) { return x.name === "Over"; });
          if (over && fin(over.point)) rows.push({ home: ev.home_team || null,
            away: ev.away_team || null, book: bk.key || null,
            line: Number(over.point), played: false, closingCheck: true });
        });
      });
    });
    return { enabled: true, why: "", budget: ODDS_BUDGET, rows: rows };
  }

  /* Private brain: proof-gated or honestly OFF. Serves only past
     the proof bar (n >= 300, gain > max(2.77*SE, 0.002), two
     windows); otherwise it never touches a shown pick. */
  function brainGate(o) {
    o = o || {};
    var n = Math.max(0, fin(o.n) ? Number(o.n) : 0);
    var gain = fin(o.gain) ? Number(o.gain) : 0, se = fin(o.se) ? Number(o.se) : Infinity;
    var windows = Math.max(0, fin(o.windows) ? Number(o.windows) : 0);
    var serving = n >= 300 && windows >= 2 && gain > Math.max(2.77 * se, 0.002);
    return { serving: serving, placeholder: true,
      label: serving ? "Brain LIVE (proof bar passed)" : "Brain OFF (proof bar not passed)" };
  }

  var api = { PLACEHOLDER: PLACEHOLDER, CAPS: CAPS, powerDevig: powerDevig,
    calibrate: calibrate, applyPick: applyPick, fitCalibration: fitCalibration,
    evMargin: evMargin, leagueMonitor: leagueMonitor, parlayJoint: parlayJoint,
    parlayDisplay: parlayDisplay, driftAlarms: driftAlarms,
    rollbackDrill: rollbackDrill, storageBudget: storageBudget,
    oddsApiClosing: oddsApiClosing, oddsApiBudget: oddsApiBudget,
    brainGate: brainGate };
  if (typeof window !== "undefined") window.IHBatch6 = api;
  if (typeof globalThis !== "undefined") globalThis.IHBatch6 = api;
})();
