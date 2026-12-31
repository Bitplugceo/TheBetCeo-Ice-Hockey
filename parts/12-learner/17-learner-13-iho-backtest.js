/* PART of index.html. Inside installIHAutonomousLearner, piece 13 of 16. */

  
  async function ihALForceTrain(options) {
    const quiet = !!(options && options.quiet);
    try {
      const trainingSkipped = g_ihAL.mode === "OFF";
      const training = trainingSkipped ? null : await ihALTrainAll(true);
      g_ihAL.lastNotice = trainingSkipped
        ? "Learning was skipped because learner mode is OFF. No mode was changed."
        : "Manual validation pass finished.";
      ihALSaveMeta(); ihALNotify();
      return { ok: true, training: training || g_ihAL.lastTrainingSummary || null, trainingSkipped, learnerMode: g_ihAL.mode };
    } catch (e) {
      const message = String(e && e.message || e); g_ihAL.lastNotice = "Validation pass failed: " + message; ihALSaveMeta(); ihALNotify();
      if (!quiet) alert("Validation pass failed: " + message);
      return { ok: false, error: message };
    }
  }
  
  function ihRenderLearnerPage() { return ihALRenderPage(); }
  function ihRenderLearnerSection() {
    const s = ihALBuildInsights();
    return '<div class="ihal"><div class="ihal-card"><div class="ihal-card-head"><div><div class="ihal-card-title">Autonomous Learning Core</div><div class="ihal-card-sub">' + ihALEscape(g_ihAL.mode) + ' · ' + s.markets + ' markets archived · ' + s.settled + ' graded/observed · ' + s.changes + ' changes logged</div></div>' + ihALRenderStatusPill() + '</div><div class="ihal-card-body"><button class="primary" onclick="ihALOpenConfigPage()">Open learning dashboard</button> <button onclick="ihALExport()">Export brain</button></div></div></div>';
  }
  function ihALOpenConfigPage() {
    try { if (typeof setTrackerModalView === "function") setTrackerModalView("configs"); else if (typeof renderConfigsPanel === "function") renderConfigsPanel(); } catch (_e) {}
  }

  


   
  const ihALOriginalBuildResultRows = typeof window.buildResultRows === "function" ? window.buildResultRows : null;
  if (ihALOriginalBuildResultRows) {
    window.buildResultRows = function (args) {
      try { ihALCapturePredictionBatch(args); } catch (_e) {}
      return ihALOriginalBuildResultRows.apply(this, arguments);
    };
  }

   
  const ihALOriginalSettlePending = typeof window.settlePendingPicksFromCompetition === "function" ? window.settlePendingPicksFromCompetition : null;
  if (ihALOriginalSettlePending) {
    window.settlePendingPicksFromCompetition = function (eventId, competition, gameFinal) {
      try { ihALSettleFromCompetition(eventId, competition, !!gameFinal); } catch (_e) {}
      return ihALOriginalSettlePending.apply(this, arguments);
    };
  }

  function ihALSetMode(mode) {
    const next = String(mode || "").trim().toUpperCase();
    if (!["GUARD", "LEARN", "OFF"].includes(next)) return false;
    if (g_ihAL.mode === next) return true;
    const previous = g_ihAL.mode;
    g_ihAL.mode = next;
    g_ihAL.lastNotice = "Autonomous learner mode changed from " + previous + " to " + next + ".";
    try { ihALSaveMeta(); } catch (_e) {}
    try { ihALNotify(); } catch (_e) {}
    if (next !== "OFF") {
      try { ihALScheduleTraining(); } catch (_e) {}
    }
    return true;
  }

  window.ihRenderLearnerPage = ihRenderLearnerPage;
  window.ihRenderLearnerSection = ihRenderLearnerSection;
  window.ihLrCompute = function () {
    const s = ihALBuildInsights();
    return { disabled: false, version: "IHAL-1.0", state: { active: g_ihAL.mode === "GUARD", mode: g_ihAL.mode, disabled: false, nObs: s.settled, epochs: g_ihAL.lastTrainingAt ? 1 : 0, params: { thresholdMultipliers: g_ihAL.thresholdMultipliers }, proven: g_ihAL.models, history: g_ihAL.changes }, perPick: [] };
  };
  window.ihLrGetState = function () { return window.ihLrCompute().state; };
  window.ihALSetMode = ihALSetMode;
  window.ihALExport = ihALExport;
  window.ihALImportFile = ihALImportFile;
  window.ihALForceTrain = ihALForceTrain;
  
  window.ihALForceLegacyMigration = ihALForceLegacyMigration;
  window.ihALMigrateLegacyNow = ihALForceLegacyMigration;
  
  
  window.ihALOpenConfigPage = ihALOpenConfigPage;
   
  const IHO = { PRIOR_K: 12, HALF_LIFE_DAYS: 75, DOWN_MIN_N: 20, DOWN_P: 0.90, UP_MIN_N: 40, UP_P: 0.97, FDR_Q: 0.05, MIN_CELL: 8, MAX_ROWS: 40 };
  function ihoCdf(z) { const t = 1 / (1 + 0.2316419 * Math.abs(z)); const d = 0.3989423 * Math.exp(-z * z / 2); const p = d * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274)))); return z > 0 ? 1 - p : p; }
  function ihoGroup(l) { try {
return typeof IH_LEAGUE_GROUP === "object" && Object.prototype.hasOwnProperty.call(IH_LEAGUE_GROUP, l) && IH_LEAGUE_GROUP[l] || "G?"; } catch (_e) { return "G?"; } }
   
  function ihoRows() {
    const by = new Map();
    g_ihAL.batches.forEach((b) => (b.markets || []).forEach((m) => {
      const r = String(m.result || "").toUpperCase();
      if ((r !== "WIN" && r !== "LOSS") || !m.side) return;
      if (m.gateClass !== "PLAY" && m.gateClass !== "THRESHOLD_BLOCK") return;
      if (!ihALRecordPregameEligible(b, m) || !window.ihOwnFormula(m)) return;
      const mk = String(m.marketKey).toLowerCase(), k = b.eventKey + "|" + mk + "|" + m.side, p = by.get(k);
      if (!p || b.capturedAtMs > p.ts) by.set(k, { league: ihoNorm(b.league) || "unknown", mk, fam: ihALBucket(mk), grp: ihoGroup(b.league), win: r === "WIN", play: m.gateClass === "PLAY", band: ihoBandOf(b, m, mk, 1), wp: ihoBandOf(b, m, mk, 0), t: b.eventDateMs, ts: b.capturedAtMs });
    }));
    return Array.from(by.values()).sort((a, b) => a.t - b.t);
  }
   
