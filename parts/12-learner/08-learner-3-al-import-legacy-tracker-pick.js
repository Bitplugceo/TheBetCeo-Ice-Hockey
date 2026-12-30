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
  function ihALLegacyActualValue(p, mk, roleA) {
    const direct = [p && p.actualValue, p && p.marketActual, p && p.settledActualValue, p && p.numericActual, p && p.actualMarketValue];
    for (const v of direct) { const n = ihALNum(v); if (n != null) return n; }
    if (["ft", "team_a", "team_b"].includes(mk) && p && p.gameScore) {
      const ra = ihALNum(p.gameScore.regA), rb = ihALNum(p.gameScore.regB);
      if (ra != null && rb != null) return mk === "ft" ? ra + rb : mk === "team_a" ? ra : rb;
    }
    if (["ft", "team_a", "team_b"].includes(mk) && p && p.actualScoreBasis === "final") return null;
    const raw = p && (p.actualScore != null ? p.actualScore : p.settlementScore != null ? p.settlementScore : p.finalScore);
    if (raw == null || raw === "") return null;
if ((mk === "hq" || mk === "lq") && /^\s*\d{1,3}\s*[-\u2013:]\s*\d{1,3}(?:\s*points?)?\s*$/i.test(String(raw))) return null;
if ([ "q1", "q2", "q3", "q4", "h2" ].includes(mk)) {
      const pr = String(raw).trim().match(/^(\d{1,3})\s*[-\u2013:]\s*(\d{1,3})$/);
      if (pr) return Number(pr[1]) + Number(pr[2]);
    }
    if (["hq", "lq", "q1", "q2", "q3", "q4"].includes(mk)) {
      const q = String(raw).match(/(?:^|\b)(\d{1,3})(?:\s*points?)?$/i);
      if (q) return ihALNum(q[1]);
      return null;
    }
    const n = ihALNum(raw);
    if (n != null && !["winner", "handicap"].includes(mk)) return n;
    const pair = String(raw).match(/^(\d{1,3})\s*[-–:]\s*(\d{1,3})$/);
    if (pair) {
      const first = Number(pair[1]), second = Number(pair[2]);
      if (mk === "ft") return first + second;
      if (mk === "h1" && p && (p.actualScoreIsHalf === true || p.period === "h1")) return first + second;
      if (mk === "team_a" || mk === "h1_team_a") return roleA === "away" ? second : roleA === "home" ? first : null;
      if (mk === "team_b" || mk === "h1_team_b") return roleA === "away" ? first : roleA === "home" ? second : null;
      if (mk === "winner" || mk === "handicap") {
        const homeMargin = first - second;
        return roleA === "home" ? homeMargin : roleA === "away" ? -homeMargin : null;
      }
    }
    if (mk === "winner" || mk === "handicap") {
      const m = String(raw).match(/team\s*a\s*margin\s*(-?\d+(?:\.\d+)?)/i);
return m ? Number(m[1]) : null;
}
    try {
      if (typeof actualForMarket === "function" && !["winner", "handicap"].includes(mk)) {
        const v = actualForMarket(Object.assign({}, p, { marketKey: mk, actualScore: raw }));
        if (Number.isFinite(v)) return Number(v);
      }
    } catch (_e) {}
    return null;
  }
  function ihALLegacyResult(p) {
    const raw = String(p && (p.resultStatus || p.engineResultStatus || p.result || p.outcome) || "").toLowerCase();
    if (["win", "won", "would_win", "correct"].includes(raw)) return "WIN";
    if (["loss", "lost", "would_lose", "incorrect"].includes(raw)) return "LOSS";
    if (["push", "tie", "void_push"].includes(raw)) return "PUSH";
    if (["void", "cancelled", "canceled", "cancel"].includes(raw)) return "VOID";
    return null;
  }
  function ihALImportLegacyTrackerPick(p) {
    const rawMk = String(p && p.marketKey || "other").toLowerCase();
    const mk = ihALLegacyMarketKey(rawMk);
    const snapshot = p && (p.snapshot || p.predictionSnapshot || p.modelSnapshot) || {};
    const homeTeam = String(p && (p.homeTeam || p.homeName) || snapshot.homeTeam || "").trim();
    const awayTeam = String(p && (p.awayTeam || p.awayName) || snapshot.awayTeam || "").trim();
    const teamAName = String(p && (p.teamAName || p.teamA) || snapshot.teamAName || "").trim();
    const teamBName = String(p && (p.teamBName || p.teamB) || snapshot.teamBName || "").trim();
    const roleA = ihALLegacyTeamARole(p, teamAName, teamBName, homeTeam, awayTeam);
    const eventId = String(p && (p.eventId || p.competitionId || p.gameId) || "").trim();
    const eventDateRaw = p && (p.eventDate || p.startTimestamp || p.eventTimestamp || p.kickoff || p.gameDate || p.scheduledAt) || snapshot.eventDate || snapshot.startTimestamp || snapshot.kickoff || null;
    const eventDateMs = ihALDateMs(eventDateRaw);
    const capturedAtRaw = p && (p.createdAt || p.predictedAt || p.createdAtMs || p.timestamp || p.predictionTimestamp) || null;
    const capturedAtMs = ihALDateMs(capturedAtRaw);
    const pickText = String(p && (p.predictionText || p.pick || p.side || p.prediction) || "NO PLAY").trim();
    const isNoPlay = /^NO\s*PLAY$|^NAN$|^—$|^-$/.test(pickText.toUpperCase()) || !!(p && (p.isNoPlay || p.noPlay));
    const line = ihALNum(p && (p.lineAtPick != null ? p.lineAtPick : p.line != null ? p.line : snapshot.line));
    const projection = ihALNum(p && (p.projection != null ? p.projection : p.proj != null ? p.proj : snapshot.projection != null ? snapshot.projection : snapshot.proj));
    const edge = ihALNum(p && (p.edge != null ? p.edge : snapshot.edge));
    let side = null;
    try { side = ihALInferSide({ marketKey: mk, pick: pickText, displayPick: pickText, side: p && p.side, edge }, teamAName || homeTeam, teamBName || awayTeam, roleA); } catch (_e) {}
    if (!side && p && p.side) {
      const ss = String(p.side).toUpperCase();
      if (["OVER", "UNDER", "TEAM_A", "TEAM_B"].includes(ss)) side = ss;
      else if (ss === "HOME") side = roleA === "home" ? "TEAM_A" : roleA === "away" ? "TEAM_B" : null;
      else if (ss === "AWAY") side = roleA === "away" ? "TEAM_A" : roleA === "home" ? "TEAM_B" : null;
    }
    const result = ihALLegacyResult(p);
    const actualValue = ihALLegacyActualValue(p, mk, roleA);
    const stableKey = String(p && (p.pickId || p.signature || p.id || p.trackerKey) || [eventId, mk, p && p.side, line, pickText, capturedAtMs || "no-time"].join("|"));
    const id = "IHAL-LEGACY-TRACKER-" + ihALHash(stableKey);
    if (g_ihAL.batches.some((b) => b && b.id === id)) return false;
    const league = String(p && (p.league || p.competition || p.leagueName) || snapshot.league || "legacy/unknown");
    const eventIdVerified = !!eventId && !/^manual-/i.test(eventId);
    const eventDateVerified = !!eventDateMs;
    const identityVerified = eventIdVerified && eventDateVerified && !!homeTeam && !!awayTeam && ihALNormalizeName(homeTeam) !== ihALNormalizeName(awayTeam) && !(p && (p.homeAwayReversedWarning || p.identityWarning));
    const evtKey = eventIdVerified ? eventId : (ihALNormalizeName(league) + "|" + ihALNormalizeName(homeTeam || teamAName) + "|" + ihALNormalizeName(awayTeam || teamBName) + "|" + (eventDateMs ? new Date(eventDateMs).toISOString().slice(0, 10) : "legacy-unknown-date"));
    const settledAtRaw = p && (p.settledAt || p.manualSettledAt || p.updatedAt) || null;
    const resultStatus = result === "VOID" ? "VOID" : result;
    const batch = {
      id, schemaVersion: IH_AL_SCHEMA_VERSION, source: "legacy-tracker-import", eventId: eventIdVerified ? eventId : null, rawEventId: eventId,
      eventKey: evtKey, eventDate: eventDateMs ? new Date(eventDateMs).toISOString() : null, eventDateMs, eventDateVerified,
      eventIdVerified, eventIdentityVerified: identityVerified, homeAwayReversedWarning: !!(p && (p.homeAwayReversedWarning || p.identityWarning)),
      homeTeam, awayTeam, teamAName: teamAName || homeTeam, teamBName: teamBName || awayTeam, roleA,
      capturedAt: capturedAtMs ? new Date(capturedAtMs).toISOString() : null, capturedAtMs,
      league, fixtureMeta: Object.assign({ importedLegacy: true, identitySource: "tracked-pick fields/snapshot", originalPickId: stableKey }, ihALLeagueTournament(league) ? { tournamentId: ihALLeagueTournament(league) } : {}),
      sourceSnapshots: { legacyTrackedPick: ihALSafeClone(p, 0, { nodes: 0, maxNodes: 1800 }) },
      modelInputs: { legacySnapshot: ihALSafeClone(snapshot, 0, { nodes: 0, maxNodes: 1400 }) },
      configSnapshot: { legacyModelVersion: p && p.modelVersion || null, note: "Imported historical tracker record; missing fields are not invented." },
      markets: [{
        id: id + "|" + mk, marketKey: mk, marketName: String(p && (p.marketName || p.name) || mk), line,
        projection, baseProjection: projection, appliedCorrection: 0, edge, rawEdge: edge, side, pick: pickText || "NO PLAY", originalPick: pickText || "NO PLAY",
        decision: isNoPlay ? "NO PLAY" : "PLAY", gateClass: isNoPlay ? "OTHER_NO_PLAY" : "PLAY",
        reason: String(p && (p.noPlayReason || p.reason || p.blockReason || p.note) || (isNoPlay ? "Legacy no-play/blocked record" : "Imported tracker pick")),
        confidence: ihNormalizeGradeLabel(p && (p.confidence || p.confidenceGrade) || "UNRATED"), winProbability: ihALNum(p && p.winProbability), pushProbability: ihALNum(p && p.pushProbability),
        baseThreshold: ihALNum(p && (p.baseThreshold || snapshot.baseThreshold)), thresholdUsed: ihALNum(p && (p.effectiveThreshold || p.baseThreshold || snapshot.effectiveThreshold)),
        thresholdAddon: 0, thresholdMultiplierUsed: 1, result: resultStatus, actualValue, settlementNote: (result && actualValue != null) ? "Imported from existing tracker; verify history if score formatting or team orientation was unusual." : result ? "Outcome imported, but numeric market result unavailable; archived, not eligible for numeric-error training." : null,
        settledAt: result ? (ihALDateMs(settledAtRaw) ? new Date(ihALDateMs(settledAtRaw)).toISOString() : ihALNowIso()) : null,
        modelVersion: String(p && p.modelVersion || "legacy"), configFingerprint: String(p && p.configFingerprint || ""), leagueAllowed: true,
        features: { legacyTrackedPick: ihALSafeClone(p, 0, { nodes: 0, maxNodes: 1400 }), snapshot: ihALSafeClone(snapshot, 0, { nodes: 0, maxNodes: 1000 }) }
      }],
      settledMarketCount: result ? 1 : 0, trainingEligibleCount: 0
    };
    batch.trainingEligibleCount = ihALRecordPregameEligible(batch, batch.markets[0]) && actualValue != null ? 1 : 0;
    ihALAddBatch(batch);
    return true;
  }
