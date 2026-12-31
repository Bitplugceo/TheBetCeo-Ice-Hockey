/* PART of index.html. Inside installIHAutonomousLearner, piece 8 of 16. */
  async function ihALTrainAll(force) {
    if (g_ihAL.mode === "OFF") return null;
    if (ihALTrainingBusy) { ihALTrainingRerunRequested = true; ihALTrainingRerunForce = ihALTrainingRerunForce || !!force; return null; }
    await ihALInit();
    if (ihALTrainingBusy) { ihALTrainingRerunRequested = true; ihALTrainingRerunForce = ihALTrainingRerunForce || !!force; return null; }
    const settledRows = ihALAllMarketRows().filter((r) => ihALRecordPregameEligible(r.batch, r.market) && r.market.actualValue != null && !!r.market.settledAt && /^(WIN|LOSS|PUSH)$/i.test(String(r.market.result || "")));
const uniqueKeys = new Set(settledRows.map(r => [ ihALBatchCompetitionId(r.batch), r.batch.seasonId || "", r.batch.eventKey, String(r.market.marketKey || "").toLowerCase() ].join("|")));
    if (g_ihAL.lastTrainingSettledKeys > uniqueKeys.size) g_ihAL.lastTrainingSettledKeys = uniqueKeys.size;
    if (!force && uniqueKeys.size < g_ihAL.lastTrainingSettledKeys + IH_AL_MIN_NEW_SETTLED) return null;
    if (uniqueKeys.size < 60) {
      g_ihAL.lastTrainingSummary = { status: "GATHERING", eligibleRows: uniqueKeys.size, nextTrainingAt: Math.max(60, g_ihAL.lastTrainingSettledKeys + IH_AL_MIN_NEW_SETTLED), note: "Recording all predictions; automatic promotion waits for enough verified pre-game settlements." };
      g_ihAL.lastNotice = "Learning: gathering verified pre-game settlements (" + uniqueKeys.size + "). No configuration changed.";
      g_ihAL.lastTrainingBatchCount = g_ihAL.batches.length;
      g_ihAL.lastTrainingSettledKeys = uniqueKeys.size;
      g_ihAL.lastTrainingAt = ihALNowIso();
      ihALSaveMeta(); ihALNotify();
      return g_ihAL.lastTrainingSummary;
    }
    if (!window.ihHeavy.acquire("al-train")) { if (force) setTimeout(function () { ihALTrainAll(true).catch(function () {}); }, 8000); else ihALScheduleTraining(); return null; }
    ihALTrainingBusy = true;
    try {
      const tests = {};
      const marketKeys = Array.from(new Set(settledRows.map((r) => String(r.market.marketKey || "").toLowerCase()))).filter((mk) => IH_AL_MARKETS.has(mk));
      for (let i = 0; i < marketKeys.length; i++) {
        if (i > 0) await ihALYieldToBrowser();
        const mk = marketKeys[i];
        const result = ihALFitBiasWithValidation(mk);
        tests["projection:" + mk] = Object.assign({}, result, { model: undefined });
        if (result.status === "PROVEN" && result.model) {
          const previous = g_ihAL.models[mk];
          g_ihAL.models[mk] = result.model;
{
g_ihAL.changes.forEach(c => { if (c && c.type === "PROJECTION_CORRECTION_VALIDATED" && c.scope === mk && c.oldModel) { delete c.oldModel; c.rollbackAvailable = false; } });
g_ihAL.changes.push({
oldModel: previous ? JSON.parse(JSON.stringify(previous)) : null, id: "PROJ-" + Date.now().toString(36) + "-" + mk, at: ihALNowIso(), type: "PROJECTION_CORRECTION_VALIDATED", scope: mk, oldValue: previous ? { enabled: !!previous.enabled, globalBias: previous.globalBias } : { enabled: false }, newValue: { enabled: true, globalBias: result.model.globalBias, n: result.model.n }, evidence: { holdoutN: result.holdoutN, baselineMae: result.baselineMae, correctedMae: result.correctedMae, meanMaeImprovement: result.meanMaeImprovement, ciLow: result.ciLow, ciHigh: result.ciHigh
},
rollbackAvailable: !!previous,
codeHint: "hard-code this market model via IH_AL_HARDCODED_DEFAULTS.projectionModels." });
          }
        }
      }
      try { ihALAdvTrainAll(tests); } catch (_advErr) { tests.advancedError = String(_advErr && _advErr.message || _advErr).slice(0, 160); }
      let thresholdAnalyses = [];
      const thresholdBuckets = ["ft", "p1", "team_a", "team_b", "handicap"];
      for (let i = 0; i < thresholdBuckets.length; i++) {
        await ihALYieldToBrowser();
        thresholdAnalyses.push(ihALAnalyzeThresholdBucket(thresholdBuckets[i]));
      }
      tests.thresholdBuckets = thresholdAnalyses.map((x) => Object.assign({}, x));
      if (g_ihAL.mode === "GUARD") {
        const provenProjection = Object.keys(g_ihAL.models).filter((k) => g_ihAL.models[k] && g_ihAL.models[k].enabled).length;
        g_ihAL.lastNotice = "Guard pass complete. Threshold minimums are learned per league + market (120 games each) by the supervisor; the all-leagues market view is a report only. Active validated projection corrections: " + provenProjection + ".";
      } else {
        g_ihAL.lastNotice = "LEARN mode: test reports updated; no runtime changes applied.";
      }
      g_ihAL.lastTrainingSummary = { status: "COMPLETE", at: ihALNowIso(), eligibleUniqueMarketEvents: uniqueKeys.size, projectionTests: tests, thresholdAnalyses };
      g_ihAL.lastTrainingAt = ihALNowIso();
      g_ihAL.lastTrainingBatchCount = g_ihAL.batches.length;
      g_ihAL.lastTrainingSettledKeys = uniqueKeys.size;
      g_ihAL.changes = g_ihAL.changes.slice(-IH_AL_MAX_CHANGE_LOG);
      ihALCheckCanaries();
      ihALInvalidateCaches(false);
      try { ihoLedgerCycle(); } catch (_eO) {}
      ihALSaveMeta();
      ihALNotify();
      return g_ihAL.lastTrainingSummary;
    } finally {
      ihALTrainingBusy = false; window.ihHeavy.release("al-train");
      if (ihALTrainingRerunRequested && g_ihAL.mode !== "OFF") {
        const again = ihALTrainingRerunForce; ihALTrainingRerunRequested = ihALTrainingRerunForce = false;
        ihALScheduleTraining(again);
      }
    }
  }
