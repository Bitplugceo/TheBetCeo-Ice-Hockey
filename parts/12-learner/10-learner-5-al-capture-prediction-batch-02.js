/* PART of index.html. Inside installIHAutonomousLearner, piece 5 of 16. */
      const _batchCompetitionName = String(meta.competitionName || meta.tournamentName || meta.competition?.name || meta.comp?.name || _appDataForCompetition.competitionName || "").trim() || null;
      const batch = {
        id: runId,
        schemaVersion: IH_AL_SCHEMA_VERSION,
        competitionId: _batchCompetitionId,
        competitionName: _batchCompetitionName,
        eventId: verifiedEventId || null,
        rawEventId,
        eventKey,
        eventDate: eventDateMs ? new Date(eventDateMs).toISOString() : null,
        eventDateMs,
        eventDateVerified: !!eventDateMs,
        eventIdVerified: !!verifiedEventId,
        eventIdentityVerified: !!verifiedEventId && !identityWarning && !!names.teamAName && !!names.teamBName && ihALNormalizeName(names.teamAName) !== ihALNormalizeName(names.teamBName),
        homeAwayReversedWarning: identityWarning,
        teamAId: String(roleA === "away" ? (meta.awayId || meta.awayTeamId || "") : roleA === "home" ? (meta.homeId || meta.homeTeamId || "") : (meta.teamAId || "")),
        teamBId: String(roleA === "away" ? (meta.homeId || meta.homeTeamId || "") : roleA === "home" ? (meta.awayId || meta.awayTeamId || "") : (meta.teamBId || "")),
        eventDateSourceField: meta.eventDateSourceField || null,
        capturedAt: new Date(capturedAtMs).toISOString(),
        capturedAtMs,
        league,
homeTeam: String(meta.homeTeam || (roleA === "home" ? names.teamAName : roleA === "away" ? names.teamBName : "") || ""),
awayTeam: String(meta.awayTeam || (roleA === "home" ? names.teamBName : roleA === "away" ? names.teamAName : "") || ""),
teamAName: names.teamAName,
        teamBName: names.teamBName,
        roleA,
        seasonType: meta.seasonType || null,
        fixtureMeta: ihALSafeClone(meta, 0, { nodes: 0, maxNodes: 700 }),
        predictionIntegrity: ihALSafeClone(window.__lastPredictionIntegrity || null, 0, { nodes: 0, maxNodes: 250 }),
        sourceSnapshots: {
          appContext: ihALSafeClone(window.AppState && window.AppState.context ? window.AppState.context.data || null : null, 0, { nodes: 0, maxNodes: 1000 }),
          visibleModelInputs: ihALSafeClone(ihALCaptureVisibleInputs(), 0, { nodes: 0, maxNodes: 900 }),
          autoFetchEventMeta: ihALSafeClone(window.__autoFetchEventMeta || null, 0, { nodes: 0, maxNodes: 500 }),
          sportBookLineSummary: ihALSafeClone(window.__ihSportyVerifiedEvent || null, 0, { nodes: 0, maxNodes: 350 }),
          lastPredictionIntegrity: ihALSafeClone(window.__lastPredictionIntegrity || null, 0, { nodes: 0, maxNodes: 350 })
        },
        modelInputs: {
          finalLines,
          diagnostics,
          appliedConfig: diagnostics.appliedConfig || null,
          recencyWeightsByMarket: diagnostics.recencyWeightsByMarket || null,
          ftHasH2H: diagnostics.ftHasH2H ?? null,
          h1HasH2H: diagnostics.h1HasH2H ?? null,
          ftFullModel: diagnostics.ftFullModel ?? null,
          h1FullModel: diagnostics.h1FullModel ?? null,
          netA: diagnostics.netA ?? null,
          netB: diagnostics.netB ?? null,
          injuryAdjustment: diagnostics.injuryAdjustment || null,
          injMultA: diagnostics.injMultA ?? null,
          injMultB: diagnostics.injMultB ?? null
        },
        configSnapshot,
        marketCount: marketRows.length,
        markets: marketRows,
        status: "PENDING",
        origin: window.__ihAutoParlayRun ? "auto_parlay" : "manual",
        settledMarketCount: 0,
        trainingEligibleCount: 0
      };
      batch.contentHash = ihALHash(ihALCanonicalJson({ eventKey, league, capturedAtMs, markets: marketRows.map((m) => [m.marketKey, m.line, m.pick, m.edge]) }));
       
      try { if (window.ihOmega && window.ihOmega.onCapture) batch.omegaCtx = window.ihOmega.onCapture(batch, args); } catch (_omE) {}
      if (!ihALAddBatch(batch)) {
g_ihAL.lastNotice = "Run not saved: the game has no date.";
return null;
}
g_ihAL.lastNotice = "Saved " + marketRows.length + " markets from " + (names.teamAName || "Team A") + " vs " + (names.teamBName || "Team B") + ", including NO PLAY decisions.";
      ihALSaveMeta();
      return batch;
    } catch (e) {
      g_ihAL.lastNotice = "Prediction capture warning: " + String(e && e.message || e);
      try { if (typeof engineDebug === "function") engineDebug("IHAL: prediction capture failed", { error: String(e && e.message || e) }); } catch (_e) {}
      return null;
    }
  }
  function ihALResolveTeamARole(batch, competition) {
    if (batch && (batch.roleA === "home" || batch.roleA === "away")) return batch.roleA;
    const comps = competition && Array.isArray(competition.competitors) ? competition.competitors : [];
    const [ home, away ] = ihTwoSides(comps);
    if (!home || !away) return "unknown";
    const name = (c) => c && (c.team?.displayName || c.team?.name || c.displayName || c.name || "");
    const aid = String(batch && (batch.metaTeamAId || batch.teamAId) || "");
    if (aid && [String(home.id || ""), String(home.team?.id || "")].includes(aid)) return "home";
    if (aid && [String(away.id || ""), String(away.team?.id || "")].includes(aid)) return "away";
    const a = ihALNormalizeName(batch && (batch.teamAName || batch.homeTeam));
    const hn = ihALNormalizeName(name(home)), an = ihALNormalizeName(name(away));
    if (a && (a === hn || (typeof ihScNameMatch === "function" && ihScNameMatch(a, home)))) return "home";
    if (a && (a === an || (typeof ihScNameMatch === "function" && ihScNameMatch(a, away)))) return "away";
    return "unknown";
  }
  /* home and away of a game: the named ones first, the place in the list only for one without a name; null = not clear */
function ihALSides(comps) {
const list = (Array.isArray(comps) ? comps : []).filter(Boolean), h = list.filter(c => c.homeAway === "home"), a = list.filter(c => c.homeAway === "away");
if (h.length > 1 || a.length > 1) return null;
const home = h[0] || list.find(c => c !== a[0]), away = a[0] || list.find(c => c !== home);
return home && away && home !== away ? [ home, away ] : null;
}
