/* PART of index.html. Inside installIHAutonomousLearner, piece 3 of 16. */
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
