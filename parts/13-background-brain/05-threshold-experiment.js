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


  function calibrationLab(rows) {
    var plays = rows.filter(function (r) { return r.settled && r.decision !== "NO PLAY" && r.winProbability !== null && r.winProbability >= 0 && r.winProbability <= 1 && rowWin(r) !== null; });
    var res = { n: plays.length, brier: null, logLoss: null, ece: null, bins: [], grades: [] };
    if (!plays.length) return res;
    var b = 0, ll = 0;
    var bins = [];
    for (var i = 0; i < 10; i++) bins.push({ lo: i / 10, hi: (i + 1) / 10, n: 0, sumP: 0, wins: 0 });
    plays.forEach(function (r) {
      var dec = 1 - (r.pushProbability || 0), q = dec > 0 ? Math.min(1, r.winProbability / dec) : r.winProbability, p = clamp(q, 1e-6, 1 - 1e-6), y = rowWin(r);
      b += (p - y) * (p - y);
      ll += -(y * Math.log(p) + (1 - y) * Math.log(1 - p));
      var k = Math.min(9, Math.floor(q * 10));
      bins[k].n++; bins[k].sumP += q; bins[k].wins += y;
    });
    var ece = 0;
    res.bins = bins.filter(function (x) { return x.n; }).map(function (x) {
      var avgP = x.sumP / x.n, rate = x.wins / x.n, ci = wilson(x.wins, x.n);
      ece += (x.n / plays.length) * Math.abs(avgP - rate);
      return { range: [x.lo, x.hi], n: x.n, predicted: round(avgP, 4), observed: round(rate, 4), ci: [round(ci[0], 4), round(ci[1], 4)] };
    });
    res.brier = round(b / plays.length, 5);
    res.logLoss = round(ll / plays.length, 5);
    res.ece = round(ece, 4);
    var byGrade = {};
    plays.forEach(function (r) { /* the same picks as in the numbers above */
      var g = byGrade[r.confidence] || (byGrade[r.confidence] = { w: 0, n: 0 });
      g.n++; g.w += rowWin(r);
    });
    res.grades = Object.keys(byGrade).sort().map(function (k) {
      var g = byGrade[k], ci = wilson(g.w, g.n);
      return { grade: k, n: g.n, hitRate: round(g.w / g.n, 4), ci: [round(ci[0], 4), round(ci[1], 4)] };
    });
    return res;
  }


  function categorizeReason(reason) {
    var s = String(reason || "");
    for (var i = 0; i < NO_PLAY_CATEGORIES.length; i++) if (NO_PLAY_CATEGORIES[i].re.test(s)) return NO_PLAY_CATEGORIES[i];
    return { id: "OTHER", learnable: false };
  }

  function noPlayLab(rows) {
    var cats = {};
    rows.forEach(function (r) {
      if (r.decision !== "NO PLAY" || !r.settled) return;
      var c = categorizeReason(r.reason);
      var s = cats[c.id] || (cats[c.id] = { category: c.id, learnable: c.learnable, n: 0, gradable: 0, wins: 0, losses: 0, pushes: 0 });
      s.n++;
      var o = sideOutcome(r);
      if (!o) return;
      s.gradable++;
      if (o === "WIN") s.wins++; else if (o === "LOSS") s.losses++; else s.pushes++;
    });
    return Object.keys(cats).sort().map(function (k) {
      var s = cats[k], n = s.wins + s.losses, ci = wilson(s.wins, n);
      var verdict = n < 30 ? "COLLECTING" : ci[1] < MIN_WIN_RATE ? "BLOCK_IS_PROTECTIVE" : ci[0] > MIN_WIN_RATE ? (s.learnable ? "BLOCK_MAY_BE_COSTING_WINS" : "HARD_GATE_KEPT_REGARDLESS") : "INCONCLUSIVE";
      return { category: s.category, learnable: s.learnable, blocked: s.n, gradable: s.gradable, counterfactualWins: s.wins, counterfactualLosses: s.losses, pushes: s.pushes, counterfactualHitRate: n ? round(s.wins / n, 4) : null, ci: [round(ci[0], 4), round(ci[1], 4)], verdict: verdict };
    });
  }



  function residualProfile(rows) {
    var res = rows.filter(function (r) { return r.observed && r.projection !== null && r.actual !== null && TOTAL_MARKETS.indexOf(r.market) >= 0; });
    var perEv = perEvent(res, function (r) { return r.actual - r.projection; });
    var bs = clusteredBootstrap(perEv, { seed: "bias|" + perEv.length });
    var all = res.map(function (r) { return r.actual - r.projection; });
    return { n: res.length, events: perEv.length, bias: round(bs.mean, 3), biasCI: [round(bs.lo, 3), round(bs.hi, 3)], residualSd: round(sd(all), 3), mae: round(mean(all.map(Math.abs)), 3) };
  }


  function teamMarketMemory(rows) {
    var league = {}, team = {};
    rows.forEach(function (r) {
      if (!r.settled || r.decision === "NO PLAY" || rowWin(r) === null) return;
      var lk = r.league + "|" + r.market;
      var l = league[lk] || (league[lk] = { w: 0, n: 0 });
      l.w += rowWin(r); l.n++;
      var teams = r.market === "team_a" || /_team_a$/.test(r.market) ? [r.teamA] : r.market === "team_b" || /_team_b$/.test(r.market) ? [r.teamB] : [r.teamA, r.teamB];
      teams.forEach(function (t) {
        if (!t) return;
        var k = r.league + "|" + t + "|" + r.market + "|" + (r.side || "?");
        var s = team[k] || (team[k] = { league: r.league, team: t, market: r.market, side: r.side || null, w: 0, n: 0, lk: lk });
        s.w += rowWin(r); s.n++;
      });
    });
    return Object.keys(team).sort().map(function (k) {
      var s = team[k], parent = league[s.lk], pr = parent && parent.n ? parent.w / parent.n : 0.5;
      var raw = s.w / s.n, shr = shrink(raw, s.n, pr, 20), ci = wilson(s.w, s.n);
      var p = binomLowerTail(s.w, s.n, Math.max(0.01, Math.min(0.99, pr)));
      return { league: s.league, team: s.team, market: s.market, side: s.side, n: s.n, wins: s.w, rawRate: round(raw, 4), shrunkRate: round(shr, 4), leagueRate: round(pr, 4), ci: [round(ci[0], 4), round(ci[1], 4)], pWorseThanLeague: round(p, 5) };
    }).filter(function (x) { return x.n >= 3; });
  }




  function shadowVetoLab(rows) {
    var w = 0, l = 0, p = 0, n = 0;
    rows.forEach(function (r) {
      if (!r.shadowVeto || r.decision === "NO PLAY") return;
      n++;
      if (!r.settled) return;
      if (r.result === "WIN") w++; else if (r.result === "LOSS") l++; else if (r.result === "PUSH") p++;
    });
    var d = w + l, ci = wilson(w, d);
    var verdict = d < 30 ? "COLLECTING" : ci[1] < MIN_WIN_RATE ? "VETO_WOULD_HAVE_HELPED" : ci[0] > MIN_WIN_RATE ? "VETO_WOULD_HAVE_COST_WINS" : "INCONCLUSIVE";
    return { flagged: n, settledDecisive: d, vetoedWins: w, vetoedLosses: l, pushes: p, hitRate: d ? round(w / d, 4) : null, ci: [round(ci[0], 4), round(ci[1], 4)], verdict: verdict };
  }


  function slimFeatures(f) {
    if (!f || typeof f !== "object") return null;
    var out = {}, any = false;
    ["ihBrShadowVeto"].forEach(function (k) {
      if (f[k] != null && f[k] !== "") { out[k] = typeof f[k] === "object" ? JSON.stringify(f[k]) : f[k]; any = true; }
    });
    return any ? out : null;
  }
  function slimBatch(b) {
    if (!b || typeof b !== "object" || !Array.isArray(b.markets)) return null;
    var keep = {};
    var series = b.omegaCtx && b.omegaCtx.series;
    b.markets.forEach(function (m) {
      var mk = lower(m && m.marketKey);
      if (series && series[mk]) keep[mk] = series[mk];
    });
    return {
      slimV: SLIM_VERSION,
      id: b.id || null, league: b.league || null, eventId: b.eventId || null, eventIdVerified: !!b.eventIdVerified,
      eventKey: b.eventKey || null, eventDateMs: num(b.eventDateMs), capturedAtMs: num(b.capturedAtMs),
      competitionId: competitionOf(b), teamAName: b.teamAName || null, teamBName: b.teamBName || null,
      homeAwayReversedWarning: !!b.homeAwayReversedWarning, eventIdentityVerified: b.eventIdentityVerified === true,
      modelVersion: b.modelVersion || null, shadowSlate: b.shadowSlate === true, reconstructed: b.reconstructed === true,
      reconstructionVersion: b.reconstructionVersion || (b.reconstruction && b.reconstruction.version) || null,
      omegaCtx: Object.keys(keep).length ? (b.omegaCtx && b.omegaCtx.venue ? { series: keep, venue: b.omegaCtx.venue } : { series: keep }) : null,
      markets: b.markets.filter(Boolean).map(function (m) {
        return {
          marketKey: m.marketKey, line: num(m.line), projection: num(m.projection), baseProjection: num(m.baseProjection),
          edge: num(m.edge), baseThreshold: num(m.baseThreshold != null ? m.baseThreshold : m.thresholdUsed), side: m.side || null, pick: m.pick || null, originalPick: m.originalPick || null,
          decision: m.decision || null, reason: m.reason || "", gateClass: m.gateClass || null,
          winProbability: num(m.winProbability) || null, winProbabilityRaw: num(m.winProbabilityRaw), pushProbability: num(m.pushProbability), thresholdKind: m.thresholdKind || null, formula: m.formula || null, confidence: m.confidence || null,
          result: m.result || null, actualValue: num(m.actualValue), leagueAllowed: m.leagueAllowed !== false,
          modelVersion: m.modelVersion || null, configFingerprint: m.configFingerprint || null,
          forecastOnly: m.forecastOnly === true,
          features: slimFeatures(m.features)
        };
      })
    };
  }
