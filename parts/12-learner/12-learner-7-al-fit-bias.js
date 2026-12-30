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
    });
    return model;
  }
  function ihALEstimateCorrection(model, sample) {
    if (!model || !sample) return 0;
    const mk = String(sample.marketKey || "").toLowerCase();
    const [a, b] = ihALTeamKeys(sample);
    let value = Number(model.globalBias) || 0;
    value += Number(model.leagueBiases && model.leagueBiases[String(sample.league || "unknown")]?.value) || 0;
    if (IH_AL_TOTAL_MARKETS.has(mk)) value += (Number(model.teamEffects && model.teamEffects[a]?.value) || 0) + (Number(model.teamEffects && model.teamEffects[b]?.value) || 0);
    else if (IH_AL_TEAM_MARKETS.has(mk)) value += Number(model.teamEffects && model.teamEffects[mk.endsWith("team_a") || mk === "team_a" ? a : b]?.value) || 0;
    else if (mk === "winner" || mk === "handicap") value += (Number(model.teamEffects && model.teamEffects[a]?.value) || 0) - (Number(model.teamEffects && model.teamEffects[b]?.value) || 0);
    const pair = ihALPairKey(sample);
    if (pair && model.matchupEffects && model.matchupEffects[pair]) value += Number(model.matchupEffects[pair].value) || 0;
    return ihALClamp(value, -8, 8);
  }
  function ihALFitBiasWithValidation(marketKey) {
    const rows = ihALAllTrainingRows(marketKey).map((r) => ({
      eventKey: r.batch.eventKey, eventDateMs: r.batch.eventDateMs, capturedAtMs: r.batch.capturedAtMs,
      league: r.batch.league, marketKey: r.market.marketKey, teamAName: r.batch.teamAName, teamBName: r.batch.teamBName,
      roleA: r.batch.roleA, actualValue: Number(r.market.actualValue), baseProjection: Number(r.market.baseProjection),
      result: r.market.result, batchId: r.batch.id
    })).filter((r) => Number.isFinite(r.actualValue) && Number.isFinite(r.baseProjection));
    if (rows.length < 60) return { status: "GATHERING", marketKey, n: rows.length, required: 60, reason: "Need 60 verified pre-game settled projections for this exact market before testing residual correction." };
let cut = Math.max(1, Math.min(rows.length - 18, Math.floor(rows.length * .72)));
const sameStart = i => i > 0 && i < rows.length && Number(rows[i - 1].eventDateMs) === Number(rows[i].eventDateMs);
while (cut < rows.length - 18 && sameStart(cut)) cut++;
while (cut > 0 && sameStart(cut)) cut--;
const train = rows.slice(0, cut), test = rows.slice(cut);
if (test.length < 18 || train.length < 42) return { status: "GATHERING", marketKey, n: rows.length, reason: "Need at least 18 chronological holdout records." };
    const candidate = ihALFitBias(train);
    const diffs = test.map((r) => {
      const residual = r.actualValue - r.baseProjection;
      const correction = ihALEstimateCorrection(candidate, r);
      return Math.abs(residual) - Math.abs(residual - correction);
    });
    const ci = ihALBootCi(diffs, 500);
    const baselineMae = ihALMean(test.map((r) => Math.abs(r.actualValue - r.baseProjection)));
    const correctedMae = ihALMean(test.map((r) => Math.abs((r.actualValue - r.baseProjection) - ihALEstimateCorrection(candidate, r))));
    const valid = test.length >= 18 && ci.mean >= 0.25 && ci.low > 0;
    let fullModel = null;
    if (valid) {
      fullModel = ihALFitBias(rows);
      fullModel.enabled = true;
      fullModel.formula = IHFormula.ID;
      fullModel.marketKey = marketKey;
      fullModel.validation = { trainN: train.length, holdoutN: test.length, baselineMae, correctedMae, meanMaeImprovement: ci.mean, ciLow: ci.low, ciHigh: ci.high, validatedAt: ihALNowIso(), testMethod: "chronological 72/28 split + paired event bootstrap" };
    }
    return { status: valid ? "PROVEN" : "HOLDOUT_FAILED", marketKey, n: rows.length, trainN: train.length, holdoutN: test.length, baselineMae, correctedMae, meanMaeImprovement: ci.mean, ciLow: ci.low, ciHigh: ci.high, reason: valid ? "Residual correction reduced absolute projection error on unseen, later-dated games; full fit ready for Guard." : "Correction did not beat the unadjusted model convincingly on the later holdout. No new correction activated.", model: fullModel };
  }
  /* Design: Special-teams stats move a live projection only once the learner has proved they cut the error for that
     market. */
  const IH_AL_ADV_MARKETS = ["ft", "p1", "team_a", "team_b"];
  const IH_AL_ADV_GRID = [0.25, 0.5, 0.75, 1];
  const IH_AL_ADV_MIN = 150, IH_AL_ADV_COOLDOWN_MS = 7 * 86400000;
  function ihALAdvRows(marketKey) {
    const mk = String(marketKey || "").toLowerCase();
    return ihALLatestByEventMarket(ihALAllMarketRows(), (b, m) => {
      if (!ihALRecordPregameEligible(b, m) || !window.ihOwnFormula(m) || String(m.marketKey).toLowerCase() !== mk) return false;
      const f = m.features || {};
      return m.actualValue != null && !!m.settledAt && ihALNum(m.baseProjection) != null && ihALNum(f.ihAdvProjection) != null && ihALNum(f.ihAdvBase) != null;
    }).map((r) => {
      const f = r.market.features || {};
      return { t: Number(r.batch.eventDateMs || r.batch.capturedAtMs || 0), actual: Number(r.market.actualValue), p0: Number(r.market.baseProjection) - (Number(f.ihAdvCorrection) || 0), gap: Number(f.ihAdvProjection) - Number(f.ihAdvBase) };
    }).filter((r) => Number.isFinite(r.actual) && Number.isFinite(r.p0) && Number.isFinite(r.gap)).sort((a, b) => a.t - b.t);
  }
  function ihALAdvGain(rows, w, cur) { return rows.map((r) => Math.abs(r.p0 + cur * r.gap - r.actual) - Math.abs(r.p0 + w * r.gap - r.actual)); }
  function ihALAdvValidate(marketKey, cur) {
    const rows = ihALAdvRows(marketKey);
    if (rows.length < IH_AL_ADV_MIN) return { status: "GATHERING", marketKey, n: rows.length, required: IH_AL_ADV_MIN, reason: "Needs " + IH_AL_ADV_MIN + " settled games with a special-teams projection (has " + rows.length + ")." };
    const c1 = Math.floor(rows.length * 0.6), c2 = Math.floor(rows.length * 0.8);
    const train = rows.slice(0, c1), val = rows.slice(c1, c2), fwd = rows.slice(c2);
    const scored = IH_AL_ADV_GRID.filter((w) => w !== cur).map((w) => ({ w, gain: ihALMean(ihALAdvGain(train, w, cur)) })).filter((x) => x.gain > 0).sort((a, b) => b.gain - a.gain || a.w - b.w);
    const base = { marketKey, n: rows.length, trainN: train.length, valN: val.length, fwdN: fwd.length, currentW: cur };
    if (!scored.length) return Object.assign(base, { status: "HOLDOUT_FAILED", reason: "Blending in the special-teams projection did not cut the goal error on the training games." });
    const best = scored[0], ci = ihALBootCi(ihALAdvGain(val, best.w, cur), 500), fg = ihALMean(ihALAdvGain(fwd, best.w, cur));
    Object.assign(base, { w: best.w, trainGain: best.gain, valGain: ci.mean, ciLow: ci.low, ciHigh: ci.high, fwdGain: fg });
    if (!(ci.low > 0)) return Object.assign(base, { status: "HOLDOUT_FAILED", reason: "Weight " + best.w + " helped on training games but not clearly on the later validation games (95% interval " + ci.low.toFixed(3) + " to " + ci.high.toFixed(3) + " goals)." });
    if (!(fg > 0)) return Object.assign(base, { status: "HOLDOUT_FAILED", reason: "Weight " + best.w + " passed validation but did not help on the newest games." });
    return Object.assign(base, { status: "PROVEN", reason: "Weight " + best.w + " cut the goal error by " + ci.mean.toFixed(3) + " per game on " + val.length + " unseen games (95% interval " + ci.low.toFixed(3) + " to " + ci.high.toFixed(3) + ") and by " + fg.toFixed(3) + " on the " + fwd.length + " newest." });
  }
  function ihALAdvTrainAll(tests) {
    g_ihAL.advModels = g_ihAL.advModels && typeof g_ihAL.advModels === "object" ? g_ihAL.advModels : {};
    const now = Date.now();
    IH_AL_ADV_MARKETS.forEach((mk) => {
      const kept = g_ihAL.advModels[mk] || null, m = kept && kept.enabled && kept.formula !== IHFormula.ID ? null : kept, cur = m && m.enabled ? Number(m.w) || 0 : 0;
      if (m && m.enabled) {
        const fresh = ihALAdvRows(mk).filter((r) => r.t > Number(m.sinceMs || 0));
        if (fresh.length >= 40) {
          const ci = ihALBootCi(ihALAdvGain(fresh, m.w, 0), 500);
          m.monitor = { n: fresh.length, gain: ci.mean, ciLow: ci.low, ciHigh: ci.high, at: ihALNowIso() };
          if (ci.high < 0) {
            g_ihAL.advModels[mk] = { enabled: false, w: 0, rolledBackAt: now, cooldownUntil: now + IH_AL_ADV_COOLDOWN_MS, previous: m.w, monitor: m.monitor };
            g_ihAL.changes.push({ id: "ADV-RB-" + now.toString(36) + "-" + mk, at: ihALNowIso(), type: "ADVANCED_STATS_ROLLBACK", scope: mk, oldValue: { w: m.w }, newValue: { w: 0 }, evidence: m.monitor, reason: "The special-teams blend made " + mk + " projections worse on " + fresh.length + " games settled since it went live; switched off for 7 days." });
            tests["advanced:" + mk] = { status: "ROLLED_BACK", marketKey: mk, monitor: m.monitor };
            return;
          }
        }
      }
      const r = ihALAdvValidate(mk, cur);
      tests["advanced:" + mk] = r;
      if (r.status !== "PROVEN") return;
      if (m && !m.enabled && Number(m.cooldownUntil) > now) { r.note = "proven again but still in its 7-day cool-down after a rollback"; return; }
      if (m && m.enabled && Number(m.w) === Number(r.w)) return;
      g_ihAL.advModels[mk] = { enabled: true, formula: IHFormula.ID, w: Number(r.w), sinceMs: now, validatedAt: ihALNowIso(), evidence: { n: r.n, valN: r.valN, valGain: r.valGain, ciLow: r.ciLow, ciHigh: r.ciHigh, fwdN: r.fwdN, fwdGain: r.fwdGain } };
      g_ihAL.changes.push({ id: "ADV-" + now.toString(36) + "-" + mk, at: ihALNowIso(), type: "ADVANCED_STATS_VALIDATED", scope: mk, oldValue: { w: cur }, newValue: { w: Number(r.w) }, evidence: g_ihAL.advModels[mk].evidence, reason: "Special-teams stats (power plays, power-play goals, penalties) now blended into " + mk + " projections. " + r.reason, rollbackAvailable: true });
    });
  }
  function ihALBuildSampleFromPick(p, league, meta) {
    const mk = String(p && p.marketKey || "").toLowerCase();
    return {
      marketKey: mk, league: String(p && p.league || league || "unknown"),
      teamAName: String(p && (p.teamAName || p.teamA || p.team_a) || meta?.teamAName || document.getElementById("teamAName")?.value || ""),
      teamBName: String(p && (p.teamBName || p.teamB || p.team_b) || meta?.teamBName || document.getElementById("teamBName")?.value || ""),
      roleA: (function () { try { return typeof getFixtureSideRole === "function" ? getFixtureSideRole("A") : "unknown"; } catch (_e) { return "unknown"; } })()
    };
  }
