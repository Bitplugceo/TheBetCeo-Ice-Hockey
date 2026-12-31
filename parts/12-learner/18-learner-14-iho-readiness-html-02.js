/* PART of index.html. Inside installIHAutonomousLearner, piece 14 of 16. */
  window.ihALGetState = function () { return g_ihAL; };
  window.ihALGetDiagnostics = function () { return { summary: ihALBuildInsights(), dbStatus: g_ihAL.dbStatus, warning: g_ihAL.fallbackWarning, mode: g_ihAL.mode, lastTrainingSummary: g_ihAL.lastTrainingSummary }; };
  window.ihALSettleFromCompetition = ihALSettleFromCompetition;
  window.ihALActiveMultiplier = function (marketKey) { try { if (localStorage.getItem("IH_LEARNER_OWNER_OFF") === "1" || g_ihAL.mode === "LEARN" || g_ihAL.mode === "OFF") return 1; const b = ihALBucket(marketKey); return b ? ihALActiveMultiplier(b) : 1; } catch (_e) { return 1; } };
  window.ihALProjectionCorrection = function (marketKey, league, teamAName, teamBName) {
    try {
      if (localStorage.getItem("IH_LEARNER_OWNER_OFF") === "1" || g_ihAL.mode === "LEARN" || g_ihAL.mode === "OFF") return 0;
      const mk = String(marketKey || "").toLowerCase(), model = g_ihAL.models && g_ihAL.models[mk];
      if (!model || model.enabled !== true || model.formula !== IHFormula.ID) return 0;
      const c = ihALEstimateCorrection(model, { marketKey: mk, league: String(league || "unknown"), teamAName: String(teamAName || ""), teamBName: String(teamBName || ""), roleA: "home" });
      return Number.isFinite(c) ? Math.max(-1, Math.min(1, c)) : 0;
    } catch (_e) { return 0; }
  };
  window.ihALLiveSummary = function () {
    try {
      const off = localStorage.getItem("IH_LEARNER_OWNER_OFF") === "1" || g_ihAL.mode === "OFF" || g_ihAL.mode === "LEARN";
      const proj = Object.keys(g_ihAL.models || {}).filter((k) => g_ihAL.models[k] && g_ihAL.models[k].enabled === true);
      let thr = []; try { const gs = typeof window.ihGodScopeSummary === "function" ? window.ihGodScopeSummary() : null; thr = gs ? gs.live.map((x) => x.scope) : []; } catch (_g) { thr = []; }
      const adv = {}; Object.keys(g_ihAL.advModels || {}).forEach((k) => { const m = g_ihAL.advModels[k]; if (m && m.enabled === true && m.formula === IHFormula.ID) adv[k] = Number(m.w); });
      const tests = (g_ihAL.lastTrainingSummary && g_ihAL.lastTrainingSummary.projectionTests) || {};
      const advN = Math.max(0, ...["ft", "p1", "team_a", "team_b"].map((k) => Number(tests["advanced:" + k] && tests["advanced:" + k].n) || 0));
      return { off, mode: g_ihAL.mode, projections: proj, thresholds: thr, adv, advGames: advN, lastTrainingAt: g_ihAL.lastTrainingAt || null, status: (g_ihAL.lastTrainingSummary && g_ihAL.lastTrainingSummary.status) || null };
    } catch (_e) { return null; }
  };
  window.ihALAdvWeight = function (marketKey) {
    try {
      if (localStorage.getItem("IH_LEARNER_OWNER_OFF") === "1" || g_ihAL.mode === "OFF" || g_ihAL.mode === "LEARN") return 0;
      const m = g_ihAL.advModels && g_ihAL.advModels[String(marketKey || "").toLowerCase()];
      const w = m && m.enabled === true && m.formula === IHFormula.ID ? Number(m.w) : 0; /* a weight belongs to the formula it was proven with */
      return Number.isFinite(w) && w > 0 && w <= 1 ? w : 0;
    } catch (_e) { return 0; }
  };
  window.ihALCapturePredictionBatch = ihALCapturePredictionBatch;
  window.ihALInit = ihALInit;
   
  
  window.__ihALBridge = { purgeUnsettled: ihALPurgeUnsettled, deleteBatches: ihALDeleteBatches, saveBatch: ihALSaveBatch, saveMeta: ihALSaveMeta, invalidate: ihALInvalidateCaches, scoreResult: ihALScoreResult, norm: ihALNormalizeName, buildSample: ihALBuildSampleFromPick, inferSide: ihALInferSide, forceTrain: ihALForceTrain, init: ihALInit };
  if (typeof window.addEventListener === "function") window.addEventListener("pagehide", ihALFlushFallbackBatchWrites);

   
  

  const IHR_KEY = "IH_BRAIN_V2";
  const ihBr = (function () { try { return JSON.parse(localStorage.getItem(IHR_KEY) || "null"); } catch (_e) { return null; } })() ||
    { eras: [], seg: [], cold: [], form: [], diag: [], cfg: [], eraStats: [], run: { running: false }, sig: "", log: [] };
  let ihBrBusy = false, ihBrLastRev = -1, ihBrLastFpAt = 0;
  function ihBrSave() { try { localStorage.setItem(IHR_KEY, JSON.stringify(ihBr)); } catch (_e) {} }
  function ihBrLog(t) { ihBr.log.unshift(new Date().toLocaleString() + " · " + t); ihBr.log.length = Math.min(ihBr.log.length, 25); }
  function ihBrWilson(w, n, z) { if (!n) return [0, 1]; const p = w / n, d = 1 + z * z / n, c = p + z * z / (2 * n), s = z * Math.sqrt(p * (1 - p) / n + z * z / (4 * n * n)); return [(c - s) / d, (c + s) / d]; }
  function ihBrEngineFp() {
    const inv = ihALConfigInventory(), tun = {};
    inv.forEach((t) => { tun[t.key] = JSON.stringify(t.runtime); });
    const gen = (document.querySelector('meta[name="generator"]') || {}).content || "";
    return { fp: ihALHash(gen + JSON.stringify(tun)), gen, tun };
  }
   
  function ihBrCheckEra() {
    const cur = ihBrEngineFp(), last = ihBr.eras[ihBr.eras.length - 1];
    if (last && last.fp === cur.fp) return false;
    /* the first look that also knows the settings is no change of the engine */
    const had = Object.keys((last && last.tun) || {}).length, now = Object.keys(cur.tun).length;
    if (last && last.gen === cur.gen && !had !== !now) { if (now) { last.fp = cur.fp; last.tun = cur.tun; } return false; }
    const diffs = [];
    if (last) { Object.keys(Object.assign({}, last.tun, cur.tun)).forEach((k) => { if ((last.tun || {})[k] !== cur.tun[k]) diffs.push(k + ": " + (last.tun || {})[k] + " → " + cur.tun[k]); }); if (last.gen !== cur.gen) diffs.push("engine build: " + last.gen + " → " + cur.gen); }
    ihBr.eras.push({ fp: cur.fp, gen: cur.gen, tun: cur.tun, at: Date.now(), diffs: diffs.slice(0, 40) });
    ihBr.eras = ihBr.eras.slice(-12);
    ihBrLog(last ? "ENGINE CHANGED (" + diffs.length + " differences). Old results kept as separate era; new era scored on its own." : "First engine fingerprint recorded.");
    return true;
  }

  function ihBrRows(includeShadow) {  
    return ihALLatestByEventMarket(ihALAllMarketRows(), (b, m) => m && m.side && /^(WIN|LOSS)$/i.test(String(m.result || "")) && (includeShadow || String(m.decision || "PLAY").toUpperCase() !== "NO PLAY") && (b.eventDateMs || b.capturedAtMs) != null);
  }
  function ihBrSegKeys(b, m) {
    const mk = m.marketKey, side = String(m.side).toUpperCase(), a = ihALNormalizeName(b.teamAName), c = ihALNormalizeName(b.teamBName), lg = ihALNormalizeName(b.league), pair = ihALPairKey({ teamAName: b.teamAName, teamBName: b.teamBName });
    const ratio = m.baseThreshold ? Math.abs(Number(m.edge) || 0) / m.baseThreshold : null;
    const bin = ratio == null ? "edge?" : ratio < 1.25 ? "edge<1.25x" : ratio < 1.75 ? "edge1.25-1.75x" : ratio < 2.5 ? "edge1.75-2.5x" : "edge2.5x+";
    const k = [];
    const teams = IH_AL_TEAM_MARKETS.has(mk) ? [mk.endsWith("team_b") ? c : a] : [a, c];
    teams.filter(Boolean).forEach((t) => k.push(["Team", t, mk, side]));
    k.push(["League", lg, mk, side], ["Edge size", mk, side, bin], ["Confidence", mk, side, ihNormalizeGradeLabel(m.confidence || "UNRATED")]);
    if (pair) k.push(["Matchup", pair, mk, side]);
    return k.map((x) => x[0] + "|" + x.slice(1).join("|"));
  }
