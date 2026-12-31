/* PART of index.html. Inside installIHAutonomousLearner, piece 3 of 16. */
  function ihALMergeMeta(meta) {
    if (!meta || typeof meta !== "object") return;
    if (["GUARD", "LEARN", "OFF"].includes(String(meta.mode || "").toUpperCase())) g_ihAL.mode = String(meta.mode).toUpperCase();
    g_ihAL.thresholdMultipliers = Object.assign({}, IH_AL_HARDCODED_DEFAULTS.thresholdMultipliers || {}, meta.thresholdMultipliers || {});
    g_ihAL.models = Object.assign({}, IH_AL_HARDCODED_DEFAULTS.projectionModels || {}, meta.models || {});
    if (meta.advModels && typeof meta.advModels === "object") g_ihAL.advModels = Object.assign({}, meta.advModels);
    if (Array.isArray(meta.changes)) g_ihAL.changes = meta.changes.slice(-IH_AL_MAX_CHANGE_LOG);
    if (Array.isArray(meta.canaries)) g_ihAL.canaries = meta.canaries.slice(-200);
    g_ihAL.lastTrainingAt = meta.lastTrainingAt || null;
    g_ihAL.lastTrainingBatchCount = Number(meta.lastTrainingBatchCount) || 0;
    g_ihAL.lastTrainingSettledKeys = Number(meta.lastTrainingSettledKeys) || 0;
    g_ihAL.lastTrainingSummary = meta.lastTrainingSummary || {};
    g_ihAL.lastNotice = meta.lastNotice || g_ihAL.lastNotice;
    g_ihAL.purgedUnsettled = Math.max(Number(g_ihAL.purgedUnsettled) || 0, Number(meta.purgedUnsettled) || 0);
    g_ihAL.legacyTrackerImported = Number(meta.legacyTrackerImported) || 0;
    g_ihAL.legacyShadowImported = Number(meta.legacyShadowImported) || 0;
    g_ihAL.legacyMigrationStatus = meta.legacyMigrationStatus || "NOT STARTED";
    g_ihAL.legacyTrackerScanned = !!meta.legacyTrackerScanned;
    g_ihAL.legacyShadowScanned = !!meta.legacyShadowScanned;
  }
function ihALAddBatch(batch) {
if (!batch || !batch.id) return false;
    const ix = g_ihAL.batches.findIndex((b) => b && b.id === batch.id);
    if (ix >= 0) g_ihAL.batches[ix] = batch; else g_ihAL.batches.push(batch);
    ihALInvalidateCaches(true);
    ihALUpdateBatchSizeEstimate(batch);
    if (!ihALDB && g_ihAL.dbStatus === "opening") ihALPendingWrites.push(batch);
    else { const p = ihALSaveBatch(batch); if (ihALImports) ihALImports.push(p.then((ok) => ok === false ? batch : null, () => batch)); }
    return true;
  }
  /* the saves of a take-over of old records: it counts as done only when each of them stands in the storage */
  let ihALImports = null, ihALImportLeft = [];
  async function ihALImportsSaved() {
    const asked = (ihALImports || []).concat(ihALImportLeft.map((b) => ihALPutBatch(b).then((ok) => ok === false ? b : null, () => b))); ihALImports = null;
    ihALImportLeft = (await Promise.all(asked)).filter(Boolean); return !ihALImportLeft.length;
  }
  function ihALGetLegacyTrackerState() {
    try {
      if (typeof AppState !== "undefined" && AppState && AppState.tracker && AppState.tracker.state) return AppState.tracker.state;
    } catch (_e) {}
    try { if (window.AppState && window.AppState.tracker && window.AppState.tracker.state) return window.AppState.tracker.state; } catch (_e) {}
    try { if (typeof g_trackerState !== "undefined" && g_trackerState) return g_trackerState; } catch (_e) {}
    try { if (window.g_trackerState) return window.g_trackerState; } catch (_e) {}
    return null;
  }
  function ihALLegacyMarketKey(raw) {
    const k = String(raw || "other").toLowerCase().trim().replace(/[\s-]+/g, "_");
    const aliases = {
      full_game_total: "ft", game_total: "ft", full_total: "ft", total: "ft",
      first_half: "h1", first_half_total: "h1", firsthalf: "h1", h1_total: "h1", "1h": "h1", "1h_total": "h1",
      second_half: "h2", second_half_total: "h2", h2_total: "h2", "2h": "h2",
      team_total_a: "team_a", team_a_total: "team_a", team_total_b: "team_b", team_b_total: "team_b",
      winner_ml: "winner", moneyline: "winner", money_line: "winner", spread: "handicap", point_spread: "handicap",
      highest_quarter: "hq", lowest_quarter: "lq", q1_total: "q1", q2_total: "q2", q3_total: "q3", q4_total: "q4",
      highest_period: "hq", lowest_period: "lq", p1_total: "q1", p2_total: "q2", p3_total: "q3", ot_total: "q4"
    };
    return aliases[k] || k;
  }
  function ihALLegacyRoleA(p, teamAName, homeTeam, awayTeam) {
    const declared = String(p && (p.roleA || p.teamARole || p.snapshot && (p.snapshot.roleA || p.snapshot.teamARole)) || "").toLowerCase();
    if (declared === "home" || declared === "away") return declared;
    const aName = ihALNormalizeName(teamAName || p && (p.teamAName || p.teamA) || "");
    if (aName && aName === ihALNormalizeName(homeTeam)) return "home";
    if (aName && aName === ihALNormalizeName(awayTeam)) return "away";
    if (p && (p.teamAIsHome === true || p.snapshot && p.snapshot.teamAIsHome === true)) return "home";
    if (p && (p.teamAIsHome === false || p.snapshot && p.snapshot.teamAIsHome === false)) return "away";
    return "unknown";
  }
  /* Design: Every settled game counts toward the learner, with or without a price. */
  function ihALLegacyTeamARole(p, teamAName, teamBName, homeTeam, awayTeam) {
    const r = ihALLegacyRoleA(p, teamAName, homeTeam, awayTeam);
    if (r !== "unknown") return r;
    return !teamAName && !teamBName && homeTeam && awayTeam && ihALNormalizeName(homeTeam) !== ihALNormalizeName(awayTeam) ? "home" : "unknown";
  }
  function ihALLeagueTournament(league) { const m = /^ih_(\d{1,9})$/.exec(String(league || "").trim()); return m ? m[1] : ""; }
  function ihALRepairLegacyIdentity() {
    let fixed = 0;
    (g_ihAL.batches || []).forEach((b) => {
      if (!b || b.source !== "legacy-tracker-import" || !Array.isArray(b.markets) || !b.markets[0]) return;
      const p = b.sourceSnapshots && b.sourceSnapshots.legacyTrackedPick; let changed = false;
      if (b.roleA !== "home" && b.roleA !== "away" && p) {
        const tA = String(p.teamAName || p.teamA || "").trim(), tB = String(p.teamBName || p.teamB || "").trim();
        const r = ihALLegacyTeamARole(p, tA, tB, String(b.homeTeam || "").trim(), String(b.awayTeam || "").trim());
        if (r !== "unknown") { b.roleA = r; changed = true; }
      }
      if (!ihALBatchCompetitionId(b) && ihALLeagueTournament(b.league)) { b.fixtureMeta = Object.assign({}, b.fixtureMeta || {}, { tournamentId: ihALLeagueTournament(b.league) }); changed = true; }
      if (!changed) return;
      const m = b.markets[0];
      if (m.actualValue == null && m.result && p) { try { const v = ihALLegacyActualValue(p, String(m.marketKey || "").toLowerCase(), b.roleA); if (v != null) m.actualValue = v; } catch (_v) {} }
      b.trainingEligibleCount = ihALRecordPregameEligible(b, m) && m.actualValue != null ? 1 : 0;
      try { ihALRecomputeBatch(b); } catch (_rc) {}
      ihALSaveBatch(b); fixed++;
    });
    if (fixed) { ihALInvalidateCaches(true); g_ihAL.lastNotice = "Learner: " + fixed + " imported tracker picks now count for training (home side and league filled in)."; ihALSaveMeta(); }
    return fixed;
  }
