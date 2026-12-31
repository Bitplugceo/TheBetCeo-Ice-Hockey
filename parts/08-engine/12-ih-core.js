/* PART of index.html. */
(function () {
  "use strict";
  /* Batch 4 core + learner honesty (owner approved all 22, live-immediately).
     Ratings and last-5 blend by evidence with no age cliff; corrections are
     applied once on (total, margin) so every market reads one coherent grid;
     total overdispersion and an empty-net state term are placeholder
     coefficients, labelled, until settled evidence fits them. The proof bar
     governs demotion/correction, never first serving. 55% is a judging
     score only, not a play floor. No price is shown here. */
  /* the formula stands further down in the page than this part: it is looked up when a game is counted, never while the page loads */
  var F = null;
  function formula() { return F || (F = (typeof window !== "undefined" && window.IHFormula) || (typeof IHFormula !== "undefined" ? IHFormula : null)); }
  var PLACEHOLDER = true;
  var AGE_TAU_DAYS = 14;        /* placeholder: rating weight half-life scale */
  var AGE_VAR_PER_DAY = 0.004;  /* placeholder: variance added per day of age */
  var LEVEL_OFFSET = -0.18;     /* placeholder goals of margin per level step */
  var TOTAL_SIZE = 24;          /* placeholder NegBin size for total spread */
  var EMPTY_NET = 0.06;         /* placeholder empty-net margin lift */
  var CORR_CAP = 0.6;
  function fin(x) { return Number.isFinite(Number(x)); }
  function clamp(x, lo, hi) { return Math.max(lo, Math.min(hi, x)); }

  /* --- ratings blend by evidence, age widens variance, no cliff --- */
  function agedSigma(sig, ageDays) {
    var s = fin(sig) && Number(sig) > 0 ? Number(sig) : 0.35;
    var age = Math.max(0, fin(ageDays) ? Number(ageDays) : 0);
    return Math.sqrt(s * s + AGE_VAR_PER_DAY * age);
  }
  function ratedWeight(o) {
    o = o || {};
    var n = Math.max(0, fin(o.n) ? Number(o.n) : 0);
    var age = Math.max(0, fin(o.ageDays) ? Number(o.ageDays) : 0);
    var fb = Math.max(0.5, fin(o.fallbackNEff) ? Number(o.fallbackNEff) : 5);
    var evidence = n / (n + 12);                    /* placeholder shrinkage */
    var fresh = Math.exp(-age / AGE_TAU_DAYS);      /* continuous decay */
    var w = evidence * fresh;
    return clamp(w / (w + fb / (fb + 12) * (1 - w) + 1e-9), 0.02, 0.98);
  }
  function blend(rated, fallback, meta) {
    meta = meta || {};
    var fbT = fallback ? fallback.lamH + fallback.lamA : 5.6;
    var fbD = fallback ? fallback.lamH - fallback.lamA : 0;
    if (!rated) return { t: fbT, d: fbD, share: fallback ? fallback.share : [0.31, 0.35, 0.34],
      sigT: 0.55, sigD: 0.65, nEff: meta.fallbackNEff || 5, wRated: 0, placeholder: PLACEHOLDER };
    var w = ratedWeight(meta);
    var t = w * rated.t + (1 - w) * fbT;
    var d = w * rated.d + (1 - w) * fbD;
    var sigRt = agedSigma(fin(meta.vt) && Number(meta.vt) > 0 ? Math.sqrt(Number(meta.vt)) : 0.35, meta.ageDays);
    var sigRd = agedSigma(fin(meta.vd) && Number(meta.vd) > 0 ? Math.sqrt(Number(meta.vd)) : 0.45, meta.ageDays);
    var disagreeT = Math.abs(rated.t - fbT), disagreeD = Math.abs(rated.d - fbD);
    var sigT = Math.sqrt(w * w * sigRt * sigRt + (1 - w) * (1 - w) * 0.55 * 0.55 + w * (1 - w) * disagreeT * disagreeT);
    var sigD = Math.sqrt(w * w * sigRd * sigRd + (1 - w) * (1 - w) * 0.65 * 0.65 + w * (1 - w) * disagreeD * disagreeD);
    return { t: t, d: d, share: rated.share || (fallback && fallback.share) || [0.31, 0.35, 0.34],
      sigT: sigT, sigD: sigD, nEff: Math.round(((meta.n || 0) * w + (meta.fallbackNEff || 5)) * 10) / 10,
      wRated: w, ageDays: meta.ageDays || 0, placeholder: PLACEHOLDER };
  }
  /* unknown / promoted team: league average moved by a level offset, wide sigma */
  function bridge(o) {
    o = o || {};
    var steps = fin(o.levelSteps) ? Number(o.levelSteps) : 1;
    return { t: fin(o.leagueT) ? Number(o.leagueT) : 5.6, d: LEVEL_OFFSET * steps,
      sigT: 0.8, sigD: 0.9, nEff: 0, placeholder: PLACEHOLDER,
      why: "unknown team bridged at league average, level offset placeholder" };
  }

  /* --- one coherent grid: overdispersed total, empty-net state term --- */
  function grid(t, d, share, opts) {
    opts = opts || {}; formula();
    var size = fin(opts.size) && Number(opts.size) > 0 ? Number(opts.size) : TOTAL_SIZE;
    var en = fin(opts.emptyNet) ? Number(opts.emptyNet) : EMPTY_NET;
    /* mix the shaped grid over a spread of totals (NegBin-like): five
       points with variance t + t*t/size around t */
    var sd = Math.sqrt(Math.max(0.01, t + t * t / size) - t);
    var pts = [[-1.4, 0.12], [-0.7, 0.24], [0, 0.28], [0.7, 0.24], [1.4, 0.12]];
    var cells = new Map(), M = F.MAX_GOALS;
    pts.forEach(function (pt) {
      var list = [];
      F.scores(Math.max(0.6, t + pt[0] * sd), d, share, list);
      var all = list.reduce(function (s, c) { return s + c[2]; }, 0) || 1;
      list.forEach(function (c) {
        var margin = Math.abs(c[0] - c[1]);
        /* empty net: a side one or two behind late pulls the goalie;
           two-goal finals get likelier, level/one-goal slightly less */
        var lift = 1 + en * (margin >= 2 ? 1 : margin === 1 ? -0.4 : -0.2);
        var key = c[0] + "," + c[1];
        cells.set(key, (cells.get(key) || 0) + pt[1] * (c[2] / all) * lift);
      });
    });
    var pH = new Array(M + 1).fill(0), pA = new Array(M + 1).fill(0),
      tot = new Array(2 * M + 1).fill(0), reg = new Array(2 * M + 1).fill(0),
      all = 0, mh = 0, ma = 0;
    cells.forEach(function (p, key) {
      var xy = key.split(","), h = Number(xy[0]), a = Number(xy[1]);
      all += p; pH[h] += p; pA[a] += p; tot[h + a] += p; reg[M + h - a] += p; mh += p * h; ma += p * a;
    });
    var part = function (v) { return v.map(function (y) { return y / all; }); };
    reg = part(reg);
    var home = 0, away = 0;
    for (var i = 1; i <= M; i++) { home += reg[M + i]; away += reg[M - i]; }
    var w = clamp(0.5 + F.SHAPE.ot + F.SHAPE.tilt * d / (2 * Math.max(0.6, t)), 0.02, 0.98);
    return { t: t, d: d, lamH: mh / all, lamA: ma / all, pH: part(pH), pA: part(pA),
      totalDist: part(tot), reg: reg, size: size, M: M, pHomeReg: home, pDraw: reg[M],
      pAwayReg: away, pHomeWin: home + reg[M] * w, pAwayWin: away + reg[M] * (1 - w),
      tieHomeWinProbability: w, share: share,
      p1: F.SHAPE.first * t / F.SHAPE.level * share[0],
      emptyNet: en, placeholder: PLACEHOLDER };
  }
  /* per-market corrections collapse to one (dt, dd), applied once */
  function corrections(c) {
    c = c || {};
    var g = function (k) { return fin(c[k]) ? clamp(Number(c[k]), -CORR_CAP, CORR_CAP) : 0; };
    var dt = clamp(0.5 * g("ft") + 0.5 * (g("team_a") + g("team_b")) + 0.5 * g("p1"), -CORR_CAP, CORR_CAP);
    var dd = clamp(g("team_a") - g("team_b"), -CORR_CAP, CORR_CAP);
    return { dt: dt, dd: dd, placeholder: PLACEHOLDER };
  }
  function applyCorrections(model, c) {
    var k = corrections(c);
    if (!k.dt && !k.dd) return model;
    var out = grid(model.t + k.dt, model.d + k.dd, model.share, {});
    ["sigT", "sigD", "nEff", "intervalSource", "formula", "wRated", "ageDays"].forEach(function (key) {
      if (model[key] !== undefined) out[key] = model[key];
    });
    out.correction = k;
    return out;
  }

  /* --- 55% judging only, no hard floor --- */
  function judge55(rows) {
    var score = 0, n = 0;
    (rows || []).forEach(function (r) {
      var s = String(r && r.r || r && r.result || "").toUpperCase();
      if (s === "WIN") { score += 0.818; n++; } else if (s === "LOSS") { score -= 1; n++; }
      else if (s === "PUSH") { n++; }
    });
    return { score: score, n: n, judgingOnly: true };
  }
  function playMin(mult) {
    var m = fin(mult) ? Number(mult) : 1;
    return clamp(0.5 + 0.05 * (m - 1), 0.5, 0.58);
  }

  /* --- learner honesty: one registry, one kill switch, LEARN applies nil --- */
  function killed(o) { o = o || {}; return o.ownerOff === true || String(o.mode || "").toUpperCase() === "OFF"; }
  function applies(o) { o = o || {}; return !killed(o) && String(o.mode || "GUARD").toUpperCase() !== "LEARN"; }
  function liveRegistry(o) {
    o = o || {};
    var num = function (v) { return fin(v) ? Math.max(0, Number(v)) : 0; };
    var parts = [
      ["AL corrections", num(o.al)], ["GOD thresholds", num(o.god)],
      ["Advanced stats", num(o.adv)], ["Honest win chance", o.honest ? 1 : 0],
      ["Omega calibration", o.omega ? 1 : 0], ["EdgeLab pauses", num(o.edgeLabPaused)],
      ["Brain", o.brain === "LIVE" ? 1 : 0]
    ];
    var count = parts.reduce(function (s, p) { return s + p[1]; }, 0);
    return { count: count, parts: parts.map(function (p) {
      return [p[0], p[0] === "Brain" ? String(o.brain || "not read yet") + (p[1] ? " (serving)" : " (not serving)") : String(p[1]) + " live"];
    }) };
  }
  /* live-immediately: serving needs no proof; demotion does */
  function serving() { return { serves: true, proofGoverns: "demotion" }; }
  function demoteJudge(rows, opts) {
    opts = opts || {};
    var minN = opts.minN || 100, diffs = [];
    (rows || []).forEach(function (r) {
      if (!r || !fin(r.pNew) || !fin(r.pOld) || !(r.w === 0 || r.w === 1)) return;
      var ll = function (p) { var q = clamp(Number(p), 0.01, 0.99); return r.w ? Math.log(q) : Math.log(1 - q); };
      diffs.push(ll(r.pOld) - ll(r.pNew)); /* positive: new is worse */
    });
    var n = diffs.length;
    if (n < minN) return { demote: false, n: n, why: "thin evidence, keeps serving" };
    var mean = diffs.reduce(function (a, b) { return a + b; }, 0) / n;
    var sd = Math.sqrt(diffs.reduce(function (s, x) { return s + (x - mean) * (x - mean); }, 0) / Math.max(1, n - 1));
    var se = sd / Math.sqrt(n);
    return { demote: mean > 2 * se && mean > 0.002, n: n, mean: mean, se: se,
      why: mean > 2 * se ? "proven harm beyond 2SE, auto-demote" : "no proven harm" };
  }

  var api = { PLACEHOLDER: PLACEHOLDER, agedSigma: agedSigma, ratedWeight: ratedWeight,
    blend: blend, bridge: bridge, grid: grid, corrections: corrections,
    applyCorrections: applyCorrections, judge55: judge55, playMin: playMin,
    killed: killed, applies: applies, liveRegistry: liveRegistry,
    serving: serving, demoteJudge: demoteJudge };
  if (typeof window !== "undefined") window.IHBatch4 = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})();
