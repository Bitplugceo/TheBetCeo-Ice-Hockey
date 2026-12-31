/* PART of index.html. Inside installIHAutonomousLearner, piece 7 of 16. */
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
    /* Batch 4 live-immediately: correction serves at once; the proof bar
       governs auto-demotion on proven forward harm, not first serving. */
    const valid = !(test.length >= 100 && ci.high < 0);
    let fullModel = null;
    if (valid) {
      fullModel = ihALFitBias(rows);
      fullModel.enabled = true;
      fullModel.formula = IHFormula.ID;
      fullModel.marketKey = marketKey;
      fullModel.validation = { trainN: train.length, holdoutN: test.length, baselineMae, correctedMae, meanMaeImprovement: ci.mean, ciLow: ci.low, ciHigh: ci.high, validatedAt: ihALNowIso(), testMethod: "chronological 72/28 split + paired event bootstrap" };
    }
    return { status: valid ? "LIVE" : "AUTO_DEMOTED", marketKey, n: rows.length, trainN: train.length, holdoutN: test.length, baselineMae, correctedMae, meanMaeImprovement: ci.mean, ciLow: ci.low, ciHigh: ci.high, reason: valid ? "Residual correction reduced absolute projection error on unseen, later-dated games; full fit ready for Guard." : "Correction did not beat the unadjusted model convincingly on the later holdout. No new correction activated.", model: fullModel };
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
