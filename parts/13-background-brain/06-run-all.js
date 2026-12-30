/* PART of index.html. Inside , piece 4 of 4. */


  function evaluatePromotion(c) {
    c = c || {};
    var why = [];
    var hardOk = c.hardGatesOk !== false;
    if (!hardOk) return { status: PROMOTION.REJECTED, reasons: ["a hard safety gate failed: " + (c.hardGateFailure || "unspecified")] };
    var from = c.current || PROMOTION.RESEARCH;
    if (from === PROMOTION.REJECTED || from === PROMOTION.ROLLED_BACK) return { status: from, reasons: ["terminal state; a new candidate must start in RESEARCH"] };
    var forecastOk = c.forecast === "VALIDATED" || c.forecast === "NOT_APPLICABLE";
    var calibrationOk = c.calibrationNotWorse !== false;
    var bettingOk = c.betting === "VALIDATED" || c.betting === "NOT_APPLICABLE";
    var operationalOk = c.operationalOk !== false;
    if (from === PROMOTION.RESEARCH || from === PROMOTION.PROMISING) {
      if (c.forecast === "REJECTED" || c.betting === "REJECTED") return { status: PROMOTION.REJECTED, reasons: ["evidence contradicted the candidate"] };
      if (forecastOk && calibrationOk && bettingOk && operationalOk) return { status: PROMOTION.VALIDATED, reasons: ["forecast, calibration, betting and operational checks passed on unseen data"] };
      if (c.forecast === "PROMISING" || c.betting === "PROMISING") return { status: PROMOTION.PROMISING, reasons: ["early improvement; not yet proven on unseen data"] };
      return { status: from, reasons: ["insufficient evidence"] };
    }
    if (from === PROMOTION.VALIDATED) {
      if (c.authorizedForCanary === true) return { status: PROMOTION.CANARY, reasons: ["validated; limited forward canary authorized"] };
      return { status: PROMOTION.VALIDATED, reasons: ["awaiting canary authorization"] };
    }
    if (from === PROMOTION.CANARY) {
      var cm = c.canary || {};
      if (cm.verdict === "ROLLBACK") return { status: PROMOTION.ROLLED_BACK, reasons: ["forward canary deteriorated: " + (cm.reason || "")] };
      if (cm.verdict === "PASS" && c.authorizedForChampion === true) return { status: PROMOTION.CHAMPION, reasons: ["canary passed on fresh forward games"] };
      return { status: PROMOTION.CANARY, reasons: ["canary still collecting forward evidence"] };
    }
    if (from === PROMOTION.CHAMPION) {
      var mon = c.monitor || {};
      if (mon.verdict === "ROLLBACK") return { status: PROMOTION.ROLLED_BACK, reasons: ["champion monitoring deteriorated: " + (mon.reason || "")] };
      return { status: PROMOTION.CHAMPION, reasons: ["monitoring healthy"] };
    }
    return { status: from, reasons: why };
  }

  function canaryMonitor(perEventDiffs, opts) {
    opts = opts || {};
    var minN = opts.minEvents || 40;
    var bs = clusteredBootstrap(perEventDiffs, { seed: opts.seed || "canary" });
    if (bs.n < minN) return { verdict: "COLLECTING", n: bs.n, need: minN };
    if (bs.lo > 0) return { verdict: "ROLLBACK", n: bs.n, mean: round(bs.mean, 3), ci: [round(bs.lo, 3), round(bs.hi, 3)], reason: "candidate significantly worse than the prior champion on fresh games" };
    if (bs.mean <= 0) return { verdict: "PASS", n: bs.n, mean: round(bs.mean, 3), ci: [round(bs.lo, 3), round(bs.hi, 3)] };
    return { verdict: "WATCH", n: bs.n, mean: round(bs.mean, 3), ci: [round(bs.lo, 3), round(bs.hi, 3)] };
  }



  /* Design: A proven setting goes to 20% of games first, then to all of them when it stays better, and is rolled back by
     itself when it does not. */
  var PROMOTION_POLICY = Object.freeze({ canaryShare: 0.2, canaryMinEvents: 40, rollbackCooldownMs: 30 * 86400000, maxHistory: 12 });
  var PROMOTION_AUTHORITY = "owner order 2026-12-14: proven settings may go live (CANARY then CHAMPION, automatic rollback)";

  function hash32(str) {
    var h = 2166136261 >>> 0;
    str = String(str);
    for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
    return h >>> 0;
  }
  function canaryArm(eventKey, share) {
    var s = share == null ? PROMOTION_POLICY.canaryShare : share;
    return (hash32("bb-canary|" + String(eventKey)) % 10000) < Math.round(s * 10000) ? "CANARY" : "CONTROL";
  }
  function rowReturn(r, t) {
    if (!(Math.abs(r.edge) >= t)) return 0;
    var o = sideOutcome(r);
    if (!o || o === "PUSH") return 0;
    return lineScore(o);
  }
  function rowReturnRel(r, m) { return r.thrRef > 0 && r.edge !== null ? rowReturn(Object.assign({}, r, { edge: r.edge / r.thrRef }), m) : 0; }
  function scopeRows(rows, scope) {
    var parts = String(scope).split("|"), lg = parts[0], mk = parts[1];
    return rows.filter(function (r) { return r.market === mk && (lg === "ALL" || r.league === lg); });
  }
  function freshDiffs(rows, entry, sinceMs) {
    var old = entry.previous == null ? 1 : Number(entry.previous);
    return perEvent(scopeRows(rows, entry.scope).filter(function (r) { return r.eventMs > sinceMs && r.capturedAtMs > sinceMs && r.settled && r.thrRef > 0 && sideOutcome(r) !== null; }), function (r) { return -rowReturnRel(r, entry.value) + rowReturnRel(r, old); });
  }
  function promotionExplain(entry) {
    var ev = entry.evidence || {}, share = function (x) { return x != null ? (x * 100).toFixed(1) + "%" : "?"; };
    return "Play minimum of " + String(entry.scope).replace(/^ALL\|/, "every league's ") + " set to " + entry.value + " x its normal distance above 50% (was " + (entry.previous == null ? 1 : entry.previous) + " x): won " + share(ev.validationHitRate) + " of " + (ev.validationN || "?") + " unseen plays, then " + share(ev.forwardHitRate) + " of " + (ev.forwardN || "?") + " later plays.";
  }
  function advancePromotions(prev, experiments, rows, opts) {
    opts = opts || {};
    var now = isMs(opts.nowMs) ? opts.nowMs : Date.now();
    var reg = prev && typeof prev === "object" && prev.entries ? JSON.parse(JSON.stringify(prev)) : { v: 1, entries: {} };
    reg.v = 1; reg.policy = PROMOTION_POLICY; reg.authority = PROMOTION_AUTHORITY;
    var changes = [];
    function log(entry, from, to, why) {
      entry.history = (entry.history || []).concat([{ atMs: now, from: from, to: to, why: why }]).slice(-PROMOTION_POLICY.maxHistory);
      changes.push({ key: entry.key, scope: entry.scope, kind: entry.kind, from: from, to: to, why: why });
    }
    Object.keys(reg.entries).sort().forEach(function (key) {
      var e = reg.entries[key];
      if (e.state === "CANARY") {
        var cm = canaryMonitor(freshDiffs(rows, e, e.sinceMs), { minEvents: PROMOTION_POLICY.canaryMinEvents, seed: key + "|canary" });
        e.monitor = cm;
        var v = evaluatePromotion({ current: "CANARY", canary: cm, authorizedForChampion: true });
        if (v.status !== "CANARY") { var from = e.state; e.state = v.status; e.stateAtMs = now; if (v.status === "CHAMPION") e.championSinceMs = now; log(e, from, v.status, v.reasons.join("; ")); }
      } else if (e.state === "CHAMPION") {
        var mon = canaryMonitor(freshDiffs(rows, e, e.championSinceMs || e.sinceMs), { minEvents: PROMOTION_POLICY.canaryMinEvents, seed: key + "|champion" });
        e.monitor = mon;
        var v2 = evaluatePromotion({ current: "CHAMPION", monitor: mon });
        if (v2.status === "ROLLED_BACK") { e.state = "ROLLED_BACK"; e.stateAtMs = now; log(e, "CHAMPION", "ROLLED_BACK", v2.reasons.join("; ")); }
      }
    });
    (experiments || []).forEach(function (ex) {
      if (!ex || !ex.cutoff || !(ex.events >= TIERS.validation)) return;
      var k = ex.scope + "|" + (ex.currentThreshold == null ? 1 : ex.currentThreshold), was = (reg.splits = reg.splits || {})[k];
      if (!was || ex.events >= 2 * was.events) reg.splits[k] = { frozenAt: now, events: ex.events, trainEndMs: ex.cutoff.trainEndMs, validationEndMs: ex.cutoff.validationEndMs };
    });
    (experiments || []).forEach(function (ex) {
      if (!ex || ex.status !== PROMOTION.VALIDATED) return;
      if (ex.experiment !== "edge_threshold_mult" || ex.chosenThreshold == null) return;
      var key = "thrmult:" + ex.scope, e = reg.entries[key], same = e && Number(e.value) === Number(ex.chosenThreshold);
      if (e && e.state === "CANARY") return;
      if (e && e.state === "CHAMPION" && same) return;
      if (e && e.state === "ROLLED_BACK" && same && now - (e.stateAtMs || 0) < PROMOTION_POLICY.rollbackCooldownMs) return;
      var entry = {
        key: key, kind: "thrmult", scope: ex.scope, state: "CANARY", sinceMs: now, stateAtMs: now, canaryShare: PROMOTION_POLICY.canaryShare,
        authority: PROMOTION_AUTHORITY, history: e && e.history ? e.history.slice() : [],
        evidence: { events: ex.events, validationN: ex.validation && ex.validation.n, validationHitRate: ex.validation && ex.validation.hitRate, scoreStrictLower: ex.validation && ex.validation.scoreStrictLower, forwardN: ex.forward && ex.forward.n, forwardHitRate: ex.forward && ex.forward.hitRate },
        value: Number(ex.chosenThreshold), previous: e && e.state === "CHAMPION" ? Number(e.value) : ex.currentThreshold == null ? 1 : Number(ex.currentThreshold)
      };
      entry.explanation = promotionExplain(entry);
      reg.entries[key] = entry;
      log(entry, e ? e.state : "VALIDATED", "CANARY", entry.explanation);
    });
    reg.updatedAtMs = now;
    return { registry: reg, changes: changes };
  }
  function groupBy(rows, keyFn) {
    var g = Object.create(null);
    rows.forEach(function (r) { var k = keyFn(r); (g[k] || (g[k] = [])).push(r); });
    return g;
  }

  function runAll(batches, opts) {
    opts = opts || {};
    var t0 = Date.now();
    /* Design: The coverage counts every saved pick. Everything that is judged or learned looks only at the picks of the formula that plays now. */
    var all = flatten(batches, opts), coverage = coverageMatrix(all), rows = all.filter(function (r) { return r.own; });
    var experiments = [], byLeagueMarket = groupBy(rows, function (r) { return r.league + "|" + r.market; }), byMarket = groupBy(rows, function (r) { return "ALL|" + r.market; });
    var prevReg = opts.promotions && opts.promotions.entries ? opts.promotions : null;
    rows.forEach(function (r) { r.thrRef = r.baseThreshold > 0 ? r.baseThreshold : null; });
    [byMarket, byLeagueMarket].forEach(function (group) {
      Object.keys(group).sort().forEach(function (scope) {
        if (TOTAL_MARKETS.indexOf(scope.split("|")[1]) < 0) return;
        var now = prevReg && prevReg.entries["thrmult:" + scope];
        experiments.push(thresholdMultExperiment(group[scope], scope, { currentMultiplier: now && now.state === "CHAMPION" ? now.value : 1, frozen: prevReg && prevReg.splits && prevReg.splits[scope + "|" + (now && now.state === "CHAMPION" ? now.value : 1)] || null }));
      });
    });
    var residuals = {};
    Object.keys(byLeagueMarket).sort().forEach(function (k) {
      var p = residualProfile(byLeagueMarket[k]);
      if (p.n) residuals[k] = p;
    });
    var promo = opts.advancePromotions === false ? null : advancePromotions(prevReg, experiments, rows, { nowMs: opts.nowMs });
    var report = {
      engine: VERSION,
      generatedAtMs: opts.nowMs || Date.now(),
      runtimeMs: null,
      hardGates: HARD_GATES,
      tiers: TIERS,
      split: SPLIT,
      formula: opts.formula || null,
      ownRows: rows.length,
      olderRows: all.length - rows.length,
      coverage: coverage,
      experiments: experiments,
      summary: {
        experiments: experiments.length,
        byStatus: experiments.reduce(function (a, e) { a[e.status] = (a[e.status] || 0) + 1; return a; }, {})
      },
      calibration: calibrationLab(rows),
      noPlay: noPlayLab(rows),
      shadowVeto: shadowVetoLab(rows),
      residuals: residuals,
      teamMarketMemory: teamMarketMemory(rows).sort(function (a, b) { return a.pWorseThanLeague - b.pWorseThanLeague; }).slice(0, opts.teamLimit || 80),
      reconstructedInputs: (function () {
        var rr = rows.filter(function (r) { return r.reconstructed; }), ev = {};
        rr.forEach(function (r) { ev[r.eventKey] = 1; });
        var vg = {}, vf = {};
        rr.forEach(function (r) { if (r.venue) { vg[r.eventKey] = 1; if (r.venue.used && r.venue.used.full) vf[r.eventKey] = 1; } });
        return { rows: rr.length, games: Object.keys(ev).length, observedRows: rr.filter(function (r) { return r.observed; }).length, complete10Rows: rr.filter(function (r) { return r.seriesDepth >= 10; }).length, gamesWithVenueWindows: Object.keys(vg).length, gamesWithFullVenueWindows: Object.keys(vf).length };
      })(),
      shadowSlate: (function () {
        var sr = rows.filter(function (r) { return r.shadowSlate; }), ev = {}, lg = {};
        sr.forEach(function (r) { ev[r.eventKey] = 1; lg[r.league] = 1; });
        return { rows: sr.length, games: Object.keys(ev).length, leagues: Object.keys(lg).length, observedRows: sr.filter(function (r) { return r.observed; }).length, noPlayRows: sr.filter(function (r) { return r.decision === "NO PLAY"; }).length };
      })(),
      promotions: promo ? promo.registry : null,
      promotionChanges: promo ? promo.changes : [],
      liveEffect: "Live settings change only through the supervisor's proven settings (applied to all games, watched on the next 40, rolled back automatically if worse). Everything else in this report is research."
    };
    report.runtimeMs = Date.now() - t0;
    return report;
  }

  return {
    VERSION: VERSION,
    COMPLETION_BOUND_MS: COMPLETION_BOUND_MS,
    WINDOW: WINDOW,
    SPLIT: SPLIT,
    TIERS: TIERS,
    STATUS: STATUS,
    PROMOTION: PROMOTION,
    HARD_GATES: HARD_GATES,
    TOTAL_MARKETS: TOTAL_MARKETS,
    MARGIN_MARKETS: MARGIN_MARKETS,
    NO_PLAY_CATEGORIES: NO_PLAY_CATEGORIES,
    mean: mean, sd: sd, wilson: wilson, shrink: shrink, holm: holm, benjaminiHochberg: benjaminiHochberg,
    binomLowerTail: binomLowerTail, binomUpperTail: binomUpperTail, normCdf: normCdf, pNotBetter: pNotBetter, clusteredBootstrap: clusteredBootstrap, rng: rng, seedOf: seedOf,
    finalAvailableAt: finalAvailableAt, pointInTimeWindow: pointInTimeWindow,
    classifyRecord: classifyRecord, flatten: flatten, coverageMatrix: coverageMatrix, eventKeyOf: eventKeyOf,
    chronoSplit: chronoSplit, tCdf: tCdf,
    sideOutcome: sideOutcome, policyStats: policyStats, thresholdExperiment: thresholdExperiment, thresholdMultExperiment: thresholdMultExperiment, MULT_GRID: MULT_GRID, SLIM_VERSION: SLIM_VERSION, MIN_WIN_RATE: MIN_WIN_RATE, lineScore: lineScore,
    calibrationLab: calibrationLab,
    categorizeReason: categorizeReason, noPlayLab: noPlayLab,
    residualProfile: residualProfile,
    teamMarketMemory: teamMarketMemory,
    shadowVetoLab: shadowVetoLab, slimBatch: slimBatch,
    evaluatePromotion: evaluatePromotion, canaryMonitor: canaryMonitor,
    PROMOTION_POLICY: PROMOTION_POLICY, canaryArm: canaryArm, advancePromotions: advancePromotions, promotionExplain: promotionExplain,
    runAll: runAll
  };
});
