/* PART of index.html. Inside , piece 3 of 4. */

  function sideOutcome(r) {
    if (r.line === null || r.actual === null || r.edge === null || r.edge === 0) return null;
    if (TOTAL_MARKETS.indexOf(r.market) < 0) return null;
    if (r.actual === r.line) return "PUSH";
    var sd = String(r.side || "").toUpperCase();
    var over = sd === "OVER" ? true : sd === "UNDER" ? false : r.edge > 0;
    return (over === (r.actual > r.line)) ? "WIN" : "LOSS";
  }

  /* Design: results are judged on the line alone. A win counts (1 - m) / m, a loss -1 and a push 0, where m is the
     minimum win rate. Summed over the plays this is plays x (win rate - m) / m, so a threshold is best when it keeps
     many plays winning above the minimum: neither a few lucky picks nor volume at a losing rate. */
  var MIN_WIN_RATE = 0.55;
  var WIN_SCORE = (1 - MIN_WIN_RATE) / MIN_WIN_RATE;
  function lineScore(o) { return o === "WIN" ? WIN_SCORE : o === "LOSS" ? -1 : 0; }

  function policyStats(rows, t) {
    var w = 0, l = 0, p = 0, total = 0, perEv = {};
    rows.forEach(function (r) {
      if (Math.abs(r.edge) < t) return;
      var o = sideOutcome(r);
      if (!o) return;
      if (o === "PUSH") { p++; return; }
      if (o === "WIN") w++; else l++;
      var ret = lineScore(o), e = perEv[r.eventKey] || (perEv[r.eventKey] = { s: 0, n: 0 });
      total += ret; e.s += ret; e.n++;
    });
    var n = w + l;
    return { t: t, n: n, wins: w, losses: l, pushes: p, hitRate: n ? w / n : NaN, score: n ? total / n : NaN, perEventReturns: Object.keys(perEv).sort().map(function (k) { return perEv[k].s / perEv[k].n; }) };
  }

  function thresholdExperiment(rows, scopeLabel, opts) {
    opts = opts || {};
    var usable = rows.filter(function (r) { return r.settled && r.quality !== STATUS.QUARANTINED && r.quality !== STATUS.UNREPAIRABLE && sideOutcome(r) !== null; });
    var nEvents = Object.keys(usable.reduce(function (a, r) { a[r.eventKey] = 1; return a; }, {})).length;
    var res = { scope: scopeLabel, experiment: "edge_threshold", events: nEvents, currentThreshold: opts.currentThreshold == null ? null : opts.currentThreshold, status: PROMOTION.INSUFFICIENT_EVIDENCE, reasons: [] };
    if (nEvents < TIERS.research) { res.reasons.push("needs >= " + TIERS.research + " settled events with line, edge and actual (has " + nEvents + ")"); return res; }
    var split = chronoSplit(usable, opts.frozen);
    res.cutoff = split.boundaries;
    var minPlays = Math.max(25, Math.floor(split.train.length * 0.05));
    var GRID = opts.grid || MULT_GRID;
    if (opts.experiment) res.experiment = opts.experiment;
    var trainCurve = GRID.map(function (t) { var s = policyStats(split.train, t); return { t: t, n: s.n, hitRate: round(s.hitRate, 4), score: round(s.score, 4) }; });
    res.trainCurve = trainCurve;
    var feasible = trainCurve.filter(function (c) { return c.n >= minPlays && isFinite(c.score); });
    if (!feasible.length) { res.status = PROMOTION.REJECTED; res.reasons.push("no threshold produced enough training plays"); return res; }
    /* Design: the choice is the total line score per available game, so a threshold that wins 65% on one pick a month
       does not beat one that wins steadily on many. */
    var total = split.train.length || 1;
    feasible.forEach(function (c) { c.utility = c.score * c.n / total; });
    feasible.sort(function (a, b) { return b.utility - a.utility || a.t - b.t; });
    var chosen = feasible[0].t;
    var v = policyStats(split.validation, chosen), f = policyStats(split.forward, chosen);
    var vb = clusteredBootstrap(v.perEventReturns, { seed: scopeLabel + "|thr|val|" + chosen });
    var fb = clusteredBootstrap(f.perEventReturns, { seed: scopeLabel + "|thr|fwd|" + chosen });
    res.chosenThreshold = chosen;
    res.validation = { n: v.n, hitRate: round(v.hitRate, 4), score: round(v.score, 4), scoreCI: [round(vb.lo, 4), round(vb.hi, 4)] };
    res.forward = { n: f.n, hitRate: round(f.hitRate, 4), score: round(f.score, 4), scoreCI: [round(fb.lo, 4), round(fb.hi, 4)] };
    res.minWinRate = MIN_WIN_RATE;
    var family = feasible.length;
    var vbStrict = clusteredBootstrap(v.perEventReturns, { seed: scopeLabel + "|thr|val|strict|" + chosen, alpha: ALPHA / family });
    res.validation.scoreStrictLower = round(vbStrict.lo, 4);
    if (v.n < 20) { res.status = PROMOTION.PROMISING; res.reasons.push("too few validation plays (" + v.n + ")"); }
    else if (!(vbStrict.lo > 0)) { res.status = res.validation.score > 0 ? PROMOTION.PROMISING : PROMOTION.REJECTED; res.reasons.push("the validation win rate is not clearly above " + round(MIN_WIN_RATE * 100, 1) + "% after correcting for " + family + " thresholds tried"); }
    else if (!(f.n >= 15 && f.score > 0)) { res.status = PROMOTION.PROMISING; res.reasons.push("forward period not yet confirming"); }
    else if (nEvents < TIERS.validation) { res.status = PROMOTION.PROMISING; res.reasons.push("passed every statistical test but the scope has " + nEvents + " settled events; VALIDATED needs >= " + TIERS.validation); }
    else { res.status = PROMOTION.VALIDATED; res.reasons.push("won more than " + round(MIN_WIN_RATE * 100, 1) + "% on the unseen validation and forward games (" + round(v.hitRate * 100, 1) + "% of " + v.n + ", then " + round(f.hitRate * 100, 1) + "% of " + f.n + ")"); }
    return res;
  }

  var SLIM_VERSION = 3;
  var MULT_GRID = [0.6, 0.7, 0.8, 0.9, 1, 1.1, 1.2, 1.3, 1.4, 1.5, 1.75, 2, 2.5];
  function relRows(rows) {
    return rows.filter(function (r) { return r.thrRef > 0 && r.edge !== null; }).map(function (r) { return Object.assign({}, r, { edge: r.edge / r.thrRef }); });
  }
  function thresholdMultExperiment(rows, scopeLabel, opts) {
    opts = opts || {};
    return thresholdExperiment(relRows(rows), scopeLabel, { currentThreshold: opts.currentMultiplier == null ? 1 : opts.currentMultiplier, frozen: opts.frozen, grid: MULT_GRID, experiment: "edge_threshold_mult" });
  }

