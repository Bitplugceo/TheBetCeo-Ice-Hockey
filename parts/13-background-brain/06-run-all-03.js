/* PART of index.html. Inside , piece 4 of 4. */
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
        return { rows: rr.length, games: Object.keys(ev).length, observedRows: rr.filter(function (r) { return r.observed; }).length, complete5Rows: rr.filter(function (r) { return r.seriesDepth >= 5; }).length, gamesWithVenueWindows: Object.keys(vg).length, gamesWithFullVenueWindows: Object.keys(vf).length };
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
