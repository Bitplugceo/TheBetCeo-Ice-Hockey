/* PART of index.html. Inside installIHAutonomousLearner, piece 6 of 16. */
function ihALSettleFromCompetition(eventId, competition, gameFinal) {
    try {
      const final = !!(gameFinal || (typeof ihIsCompetitionFinalStatus === "function" && ihIsCompetitionFinalStatus(competition)));
      if (!eventId || !competition) return false;
      const eid = String(eventId), kind = ihNotPlayedKind(competition.status);
      if (kind || ihCompetitionNotPlayed(competition.status)) {
        /* a match that was never played closes its open markets without a grade; one that may still be played waits 48 hours */
        const voided = g_ihAL.batches.filter((b) => String(b.eventId || "") === eid && b.markets && b.markets.some((m) => m && !m.result) && (kind === "now" || kind === "wait" && Number(b.eventDateMs) > 0 && Date.now() - Number(b.eventDateMs) > IH_SETTLE_POSTPONE_VOID_MS));
        voided.forEach((batch) => {
          batch.markets.forEach((m) => { if (m && !m.result) { m.result = "VOID"; m.actualValue = null; m.settledAt = ihALNowIso(); m.settlementNote = "Match cancelled, abandoned, forfeited or postponed past 48h; market voided, not graded."; } });
          batch.settledMarketCount = batch.markets.filter((m) => !!m.result).length;
          batch.trainingEligibleCount = batch.markets.filter((m) => ihALRecordPregameEligible(batch, m) && m.actualValue != null).length;
          batch.status = "SETTLED";
        });
        if (!voided.length) return false;
        ihALInvalidateCaches(true);
        voided.forEach((b) => ihALSaveBatch(b));
        g_ihAL.lastNotice = "Voided " + voided.length + " saved prediction run(s) for event " + eid + " (match not played).";
        ihALSaveMeta(); ihALNotify();
        return true;
      }
      /* Design: a first-period result may have been saved while the game was running, so the final looks at it again. */
      const wrongEarly = (m, batch) => {
        if (!final || !m || !/^(WIN|LOSS|PUSH)$/.test(String(m.result || "")) || m.manualSettlement === true) return false;
        if (ihInRecheck(m.settledAt) && !(m.corrections >= 3)) {
          const sc = ihALCompetitionScores(batch, competition), now2 = sc ? ihALActualForMarket(m, sc, competition) : null;
          if (now2 != null && Number.isFinite(Number(now2))) return Number(now2) !== Number(m.actualValue);
        }
        if (!/^[pq]1$/.test(String(m.marketKey || "").toLowerCase())) return false;
        const real = ihALEarlyActual(m, batch, competition, true);
        return real != null && Number.isFinite(Number(real)) && Number(real) !== Number(m.actualValue);
      };
      const matching = g_ihAL.batches.filter((b) => String(b.eventId || "") === eid && b.markets && b.markets.some((m) => !m.result || wrongEarly(m, b)));
      if (!matching.length) return false;
      const changed = [];
      matching.forEach((batch) => {
        const scores = ihALCompetitionScores(batch, competition);
        if (!scores) return;
        const before = JSON.stringify(batch.markets.map((m) => [m.result || null, m.actualValue == null ? null : m.actualValue, m.settlementNote || null]));
        batch.markets.forEach((m) => {
          if (m.result && !wrongEarly(m, batch)) return;
          if (String(m.marketKey || "").toLowerCase() === "winner_total") {
            if (final) { m.result = "VOID"; m.settledAt = ihALNowIso(); m.settlementNote = "Winner & Over/Under is no longer predicted; row closed without a grade."; }
            return;
          }
          if (m.settlementNote) m.settlementNote = null;
          let actual = final ? ihALActualForMarket(m, scores, competition) : ihALEarlyActual(m, batch, competition, false);
          if (final && (actual == null || !Number.isFinite(Number(actual)))) actual = ihALEarlyActual(m, batch, competition, true);
          if (!final && (actual == null || !Number.isFinite(Number(actual)))) return;  
          if (actual == null || !Number.isFinite(Number(actual))) {
            m.settlementNote = "Final event found; this market needs unsupported period/player data or a manual market value.";
            return;
          }
          if (m.result) { m.correctedFrom = { result: m.result, actualValue: m.actualValue, at: ihALNowIso() }; m.corrections = (Number(m.corrections) || 0) + 1; }
          m.actualValue = Number(actual);
          m.settledAt = ihALNowIso();
          const res = ihALScoreResult(m, actual);
          if (!res && String(m.decision || "PLAY").toUpperCase() !== "NO PLAY" && !m.forecastOnly) { m.actualValue = null; m.settledAt = null; m.settlementNote = "The score is known, but this pick has no side or line to judge it by. It stays open."; return; }
          m.result = res || "OBSERVED";
          if (!res) m.settlementNote = "Actual market value recorded; no directional side/line was available to grade.";
          else m.settlementNote = null;
        });
        batch.settledMarketCount = batch.markets.filter((m) => !!m.result).length;
        batch.trainingEligibleCount = batch.markets.filter((m) => ihALRecordPregameEligible(batch, m) && m.actualValue != null).length;
        batch.status = batch.markets.every((m) => !!m.result) ? "SETTLED" : (batch.settledMarketCount ? "PARTLY SETTLED / NEEDS DATA" : "PENDING / NEEDS DATA");
        const after = JSON.stringify(batch.markets.map((m) => [m.result || null, m.actualValue == null ? null : m.actualValue, m.settlementNote || null]));
        if (after !== before) changed.push(batch);
      });
      if (changed.length) ihALInvalidateCaches(true);
      changed.forEach((b) => ihALSaveBatch(b));
      if (changed.length) {
        g_ihAL.lastNotice = "Auto-settled " + changed.length + " saved prediction run(s) for event " + eid + ". NO PLAY markets were graded too.";
        ihALSaveMeta();
        ihALScheduleTraining();
        ihALNotify();
      }
      return changed.length > 0;
    } catch (e) {
      try { if (typeof engineDebug === "function") engineDebug("IHAL: settlement failed", { error: String(e && e.message || e), eventId }); } catch (_e) {}
      return false;
    }
  }
  function ihALRecordPregameEligible(batch, market) {
    if (!batch || !market || batch.eventDateMs == null || batch.capturedAtMs == null) return false;
    if (batch.capturedAtMs >= batch.eventDateMs) return false;
    if (!batch.eventDateVerified || !batch.eventIdVerified || batch.eventIdentityVerified === false || batch.homeAwayReversedWarning) return false;
    if (typeof ihALBatchCompetitionId === "function" && !ihALBatchCompetitionId(batch)) return false;
    if (!market.marketKey || !IH_AL_MARKETS.has(String(market.marketKey).toLowerCase())) return false;
    if (["team_a", "team_b", "h1_team_a", "h1_team_b", "winner", "handicap"].includes(String(market.marketKey).toLowerCase()) && !["home", "away"].includes(batch.roleA)) return false;
    return true;
  }
  function ihALHasLine(m) { const v = m && m.line; return v !== null && v !== undefined && v !== "" && Number.isFinite(Number(v)); }
  window.ihALHasLine = ihALHasLine;
