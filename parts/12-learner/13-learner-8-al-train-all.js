/* PART of index.html. Inside installIHAutonomousLearner, piece 8 of 16. */
  function ihALBuildInsights() {
    if (ihALInsightsCache) return ihALInsightsCache;
    const out = { batches: g_ihAL.batches.length, markets: 0, settled: 0, pending: 0, unsettleable: 0, plays: 0, noPlays: 0, wins: 0, losses: 0, pushes: 0, observed: 0, uniqueEvents: new Set(), leagueCounts: Object.create(null), marketCounts: Object.create(null), noIdCount: 0, pregameEligible: 0, trainingRows: 0, changes: g_ihAL.changes.length, activeCorrectionMarkets: 0, activeThresholdBuckets: 0 };
    g_ihAL.batches.forEach((b) => {
      out.uniqueEvents.add(b.eventKey);
      if (!b.eventIdVerified) out.noIdCount++;
      (b.markets || []).forEach((m) => {
        out.markets++;
        if (m.decision === "PLAY") out.plays++; else out.noPlays++;
        if (m.result) out.settled++;
        else if (m.settlementNote) out.unsettleable++;
        else out.pending++;
        if (m.result === "WIN") out.wins++;
        if (m.result === "LOSS") out.losses++;
        if (m.result === "PUSH") out.pushes++;
        if (m.result === "OBSERVED") out.observed++;
        
        out.leagueCounts[b.league] = (out.leagueCounts[b.league] || 0) + 1;
        out.marketCounts[m.marketKey] = out.marketCounts[m.marketKey] || { logged: 0, settled: 0, wins: 0, losses: 0, noPlay: 0 };
        out.marketCounts[m.marketKey].logged++;
        if (m.result) out.marketCounts[m.marketKey].settled++;
        if (m.result === "WIN") out.marketCounts[m.marketKey].wins++;
        if (m.result === "LOSS") out.marketCounts[m.marketKey].losses++;
        if (m.decision !== "PLAY") out.marketCounts[m.marketKey].noPlay++;
      });
    });
    out.uniqueEvents = out.uniqueEvents.size;
out.trainingRows = out.pregameEligible = ihALAllTrainingRows().length;
    out.activeCorrectionMarkets = Object.keys(g_ihAL.models).filter((k) => g_ihAL.models[k] && g_ihAL.models[k].enabled).length;
    out.activeThresholdBuckets = Object.keys(g_ihAL.thresholdMultipliers).filter((k) => Math.abs((Number(g_ihAL.thresholdMultipliers[k]) || 1) - 1) > 0.001).length;
    ihALInsightsCache = out;
    return out;
  }
  

  

  function ihALBatchCompetitionId(batch) {
    const b = batch || {}, f = b.fixtureMeta || b.fixture || b.matchMeta || b.eventMeta || {}, c = f.competition || f.comp || f.tournament || f.uniqueTournament || {};
    const v = b.competitionId || b.competitionID || b.competition_id || f.competitionId || f.competitionID || f.competition_id || f.tournamentId || f.uniqueTournamentId || c.id || c.uid || c.competitionId;
    return v == null || String(v).trim() === "" ? "" : String(v).trim();
  }
  window.ihALScheduleTraining = function () { return ihALScheduleTraining(); };
  function ihALScheduleTraining(force) {
    if (force === true) ihALTrainingNextForce = true; /* a pass asked for by hand is not lost when it is planned again */
    if (ihALLastTrainingTimer) clearTimeout(ihALLastTrainingTimer);
    ihALLastTrainingTimer = setTimeout(function () { const f = ihALTrainingNextForce; ihALTrainingNextForce = false; ihALTrainAll(f).catch(function (e) { g_ihAL.lastNotice = "Learning pass warning: " + String(e && e.message || e); ihALSaveMeta(); }); }, 20000);
  }
