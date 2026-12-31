/* PART of index.html. Inside installIHAutonomousLearner, piece 7 of 16. */
  function ihALAnalyzeThresholdBucket(bucket) {
    const events = ihALGetThresholdEvents(bucket);
    const current = ihALActiveMultiplier(bucket);
    if (events.length < IH_AL_MIN_THRESHOLD_EVENTS) return { bucket, status: "GATHERING", eventCount: events.length, required: IH_AL_MIN_THRESHOLD_EVENTS, currentMultiplier: current, reason: "Guard needs " + IH_AL_MIN_THRESHOLD_EVENTS + " distinct, pre-game settled events in this market family." };
    const cut = Math.max(1, Math.min(events.length - 1, Math.floor(events.length * 0.70)));
    const train = events.slice(0, cut), test = events.slice(cut);
    if (test.length < 25) return { bucket, status: "GATHERING", eventCount: events.length, required: IH_AL_MIN_THRESHOLD_EVENTS, currentMultiplier: current, reason: "The later-games holdout has " + test.length + " games (needs 25)." };
    const grid = Array.from(new Set([current - 0.10, current - 0.05, current, current + 0.05, current + 0.10].map((v) => Math.round(Math.max(IH_AL_THRESHOLD_MULT_MIN, Math.min(IH_AL_THRESHOLD_MULT_MAX, v)) * 100) / 100))).sort((a, b) => a - b);
    const baselineTrain = ihALEvaluateMultiplier(train, current);
    let best = { multiplier: current, ...baselineTrain };
    grid.forEach((mult) => {
      const ev = ihALEvaluateMultiplier(train, mult);
      if (ev.utility > best.utility + 1e-9) best = { multiplier: mult, ...ev };
    });
    if (Math.abs(best.multiplier - current) < 0.001) return { bucket, status: "NO_CHANGE", eventCount: events.length, trainCount: train.length, testCount: test.length, currentMultiplier: current, candidateMultiplier: current, reason: "Current multiplier performed best on the training period." };
    const baseTest = ihALEvaluateMultiplier(test, current);
    const candTest = ihALEvaluateMultiplier(test, best.multiplier);
    const diffs = candTest.eventScores.map((x, i) => x.score - baseTest.eventScores[i].score);
    const ci = ihALBootCi(diffs, 500);
    const enoughSelections = baseTest.selectedEvents >= 18 && candTest.selectedEvents >= 18;
    const promote = enoughSelections && (ci.mean >= 0.035) && (ci.low > 0);
    return {
      bucket, status: promote ? "PROVEN" : "HOLDOUT_FAILED", eventCount: events.length, trainCount: train.length, testCount: test.length,
      currentMultiplier: current, candidateMultiplier: best.multiplier,
      trainUtilityCurrent: baselineTrain.utility, trainUtilityCandidate: best.utility,
      testUtilityCurrent: baseTest.utility, testUtilityCandidate: candTest.utility,
      testDelta: ci.mean, ciLow: ci.low, ciHigh: ci.high,
      baselineSelectedEvents: baseTest.selectedEvents, candidateSelectedEvents: candTest.selectedEvents,
      baselineHitRate: baseTest.hitRate, candidateHitRate: candTest.hitRate,
      reason: promote ? "Candidate improved chronological holdout performance; paired event bootstrap lower bound is above zero." : "Not proven: Guard requires ≥18 selected holdout events on each strategy, mean event-utility lift ≥0.035, and a positive 95% paired-bootstrap lower bound."
    };
  }
  function ihALTeamKeys(sample) {
    return [ihALNormalizeName(sample.teamAName), ihALNormalizeName(sample.teamBName)];
  }
  function ihALPairKey(sample) {
    const [a, b] = ihALTeamKeys(sample);
    if (!a || !b) return null;
    if (/^(winner|handicap)$|(^|_)team_[ab]$/.test(String(sample.marketKey || ""))) return a + "::" + b;
    return [a, b].sort().join("::");
  }
  function ihALClamp(v, min, max) { return Math.max(min, Math.min(max, v)); }
  function ihALMean(values) { return values.length ? values.reduce((a, b) => a + b, 0) / values.length : 0; }
  function ihALFitBias(rows) {
    const residuals = rows.map((r) => Number(r.actualValue) - Number(r.baseProjection)).filter(Number.isFinite);
    const rawGlobal = ihALMean(residuals);
    const model = { version: "bias-1", enabled: false, n: rows.length, trainedAt: ihALNowIso(), globalBias: ihALClamp(rawGlobal * rows.length / (rows.length + 30), -6, 6), leagueBiases: {}, teamEffects: {}, matchupEffects: {}, validation: null };
    const byLeague = new Map();
    rows.forEach((r) => {
      const lk = String(r.league || "unknown");
      if (!byLeague.has(lk)) byLeague.set(lk, []);
      byLeague.get(lk).push(r);
    });
    byLeague.forEach((list, lk) => {
      if (list.length < 8) return;
      const residual = ihALMean(list.map((r) => Number(r.actualValue) - Number(r.baseProjection) - model.globalBias));
      model.leagueBiases[lk] = { value: ihALClamp(residual * list.length / (list.length + 18), -4, 4), n: list.length };
    });
    const teamAgg = new Map();
    rows.forEach((r) => {
      const a = ihALNormalizeName(r.teamAName), b = ihALNormalizeName(r.teamBName);
      const mk = String(r.marketKey || "").toLowerCase();
      const leagueBias = model.leagueBiases[String(r.league || "unknown")]?.value || 0;
      const baseResidual = Number(r.actualValue) - Number(r.baseProjection) - model.globalBias - leagueBias;
      if (!Number.isFinite(baseResidual)) return;
      const add = (name, value) => {
        if (!name) return;
        if (!teamAgg.has(name)) teamAgg.set(name, []);
        teamAgg.get(name).push(value);
      };
      if (IH_AL_TOTAL_MARKETS.has(mk)) { add(a, baseResidual / 2); add(b, baseResidual / 2); }
      else if (IH_AL_TEAM_MARKETS.has(mk)) {
        const isA = mk.endsWith("team_a") || mk === "team_a";
        add(isA ? a : b, baseResidual);
      } else if (mk === "winner" || mk === "handicap") { add(a, baseResidual / 2); add(b, -baseResidual / 2); }
    });
    teamAgg.forEach((list, name) => {
      if (list.length < 6) return;
      const mean = ihALMean(list);
      model.teamEffects[name] = { value: ihALClamp(mean * list.length / (list.length + 18), -3, 3), n: list.length };
    });
    const pairAgg = new Map();
    rows.forEach((r) => {
      const pair = ihALPairKey(r);
      if (!pair) return;
      const mk = String(r.marketKey || "").toLowerCase();
      const [a, b] = ihALTeamKeys(r);
      const lb = model.leagueBiases[String(r.league || "unknown")]?.value || 0;
      let predicted = model.globalBias + lb;
      if (IH_AL_TOTAL_MARKETS.has(mk)) predicted += (model.teamEffects[a]?.value || 0) + (model.teamEffects[b]?.value || 0);
      else if (IH_AL_TEAM_MARKETS.has(mk)) predicted += model.teamEffects[mk.endsWith("team_a") || mk === "team_a" ? a : b]?.value || 0;
      else if (mk === "winner" || mk === "handicap") predicted += (model.teamEffects[a]?.value || 0) - (model.teamEffects[b]?.value || 0);
      const remainder = Number(r.actualValue) - Number(r.baseProjection) - predicted;
      if (!Number.isFinite(remainder)) return;
      if (!pairAgg.has(pair)) pairAgg.set(pair, []);
      pairAgg.get(pair).push(remainder);
    });
    pairAgg.forEach((list, pair) => {
      if (list.length < 4) return;
      model.matchupEffects[pair] = { value: ihALClamp(ihALMean(list) * list.length / (list.length + 8), -3, 3), n: list.length };
