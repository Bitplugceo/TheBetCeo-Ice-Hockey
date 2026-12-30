/* PART of index.html. Inside installIHAutonomousLearner, piece 5 of 16. */
  function ihALCapturePredictionBatch(args) {
    if (window.__ihVerifyReplay) return;
    try {
      args = args || {};
      const finalPicks = Array.isArray(args.finalPicks) ? args.finalPicks : [];
       
      const meta = args.fixtureMeta || (typeof getCurrentFixtureMeta === "function" ? getCurrentFixtureMeta() : {}) || {};
      const league = String(args.league || window.__lastRunLeague || document.getElementById("leagueSelect")?.value || "unknown");
      const names = ihALReadInputNames(meta);
      const roleA = (function () {
        try { const r = typeof getFixtureSideRole === "function" ? getFixtureSideRole("A") : ""; if (r === "home" || r === "away") return r; } catch (_e) {}
        if (ihALNormalizeName(names.teamAName) && ihALNormalizeName(names.teamAName) === ihALNormalizeName(meta.homeTeam)) return "home";
        if (ihALNormalizeName(names.teamAName) && ihALNormalizeName(names.teamAName) === ihALNormalizeName(meta.awayTeam)) return "away";
        return "unknown";
      })();
      const capturedAtMs = Date.now();
      const eventDateMs = ihALDateMs(meta.eventDate || meta.startTimestamp || meta.eventTimestamp);
      const rawEventId = String(meta.eventId || "");
      const verifiedEventId = rawEventId && !/^manual-/i.test(rawEventId) ? rawEventId : "";
      const eventKey = verifiedEventId || (ihALNormalizeName(league) + "|" + ihALNormalizeName(names.teamAName) + "|" + ihALNormalizeName(names.teamBName) + "|" + (eventDateMs ? new Date(eventDateMs).toISOString().slice(0, 10) : new Date(capturedAtMs).toISOString().slice(0, 10)));
      const identityWarning = !!meta.homeAwayReversedWarning;
      const runId = "IHAL-" + capturedAtMs.toString(36) + "-" + (++ihALRunCounter).toString(36) + "-" + Math.random().toString(36).slice(2, 7);
      const finalLines = ihALSafeClone(args.finalLines || {}, 0, { nodes: 0, maxNodes: 1800 }) || {};
      const diagnostics = ihALSafeClone(args.diagnostics || {}, 0, { nodes: 0, maxNodes: 2500 }) || {};
      const marketRows = finalPicks.map((p, index) => {
        if (!p || typeof p !== "object") return null;
        const autoPausedPick = p.autoPaused && p.ihALOriginalPick ? String(p.ihALOriginalPick) : "";
        if (autoPausedPick) p = Object.assign({}, p, { pick: autoPausedPick, displayPick: autoPausedPick });
        const rawMarketKey = String(p.marketKey || "unknown").toLowerCase();
        const mk = ihALLegacyMarketKey(rawMarketKey);
        const lineRaw = p.displayLineUsed != null && p.displayLineUsed !== "" ? p.displayLineUsed : p.line != null ? p.line : (finalLines[rawMarketKey] != null ? finalLines[rawMarketKey] : finalLines[mk]);
        const line = ihALNum(lineRaw);
        const projection = ihALNum((mk === "winner" || mk === "handicap") && p.marginProjection != null ? p.marginProjection : p.proj != null ? p.proj : p.projection != null ? p.projection : p.expectedPoints);
        const rawProjection = ihALNum(p.ihALRawProjection != null ? p.ihALRawProjection : projection);
        const edge = ihALNum(p.edge != null ? p.edge : p.rawEdge);
        const pick = String(p.pick || p.displayPick || "NO PLAY").trim() || "NO PLAY";
        const side = ihALInferSide(Object.assign({}, p, { marketKey: mk }), names.teamAName, names.teamBName, roleA);
        const baseThreshold = (function () {
          return ihALNum(p.baseThreshold != null ? p.baseThreshold : p.effectiveThreshold);
        })();
        const multiplier = 1; /* the threshold served to a pick is never multiplied (see getLeagueEdgePointThreshold below) */
        const thresholdUsed = ihALNum(p.effectiveThreshold != null ? p.effectiveThreshold : p.baseThreshold);
        const thresholdAddon = baseThreshold != null && thresholdUsed != null ? thresholdUsed - baseThreshold * multiplier : 0;
        const reason = ihALReason(p);
        const gateClass = autoPausedPick ? "AUTO_PAUSE" : ihALGateClass(p, side, line, edge);
        const keys = ["edge", "rawEdge", "line", "displayLineUsed", "proj", "projection", "marginProjection", "preAdjustmentProj", "winProbability", "pushProbability", "lossProbability", "confidence", "confidenceDisplay", "confidenceGrade", "volatility", "volatilityRatio", "volLimit", "effectiveThreshold", "baseThreshold", "overProbability", "underProbability", "isLock", "lockRestricted", "modelType", "modelScope", "modelVersion", "sampleTier", "settledResults", "requiredResults", "hasH2H", "h2hCount", "trap", "trapEffectMethod", "injuryBucket", "injuryAdjustment", "gamePaceGapRisk", "gameDefensiveFloorFlag", "gameBlowoutGap", "gameVolatilityBlock", "marketIntegrity", "confidenceTrace", "blockedPick", "noPlayReason", "note", "whyPick", "pick", "displayPick", "bufferedPickText", "validationStatus", "validationErrors", "validationWarnings",  "lineSanityWarnings", "configSnapshot", "snapshot", "dataSnapshotId", "featureSchemaHash", "configFingerprint", "underEdgeFactorUsed", "adjustmentDependence", "marginConsistencyBlocked", "marginConsistencyOverridden", "marginConsistencyOverrideRule", "marginCheckMeta", "teamAName", "teamBName", "homeTeam", "awayTeam", "pace", "net", "restDays", "restDaysA", "restDaysB", "injuryCountA", "injuryCountB", "foulRisk", "form", "h2h", "formWindowDiagnostics", "recencyWeights", "featureValues", "diagnostics", "omega", "ihAdvProjection", "ihAdvBase", "ihAdvCorrection", "ihAdvW", "ihAdvWhy", "ihAdvDetail"];
        const features = Object.assign({}, ihRestAndStart());
        keys.forEach((k) => { if (Object.prototype.hasOwnProperty.call(p, k)) features[k] = ihALSafeClone(p[k], 0, { nodes: 0, maxNodes: 300 }); });
        if (p.marketIntegrity) features.marketIntegrity = ihALSafeClone(p.marketIntegrity, 0, { nodes: 0, maxNodes: 300 });
        const marketAllowed = (function () { try { return typeof getAllowedMarketsForLeague === "function" ? getAllowedMarketsForLeague(league).has(mk) : true; } catch (_e) { return true; } })();
        return {
          id: runId + "|" + mk + "|" + index,
          marketKey: mk,
          marketName: String(p.name || p.marketName || mk),
          line,
          projection,
          baseProjection: rawProjection,
          appliedCorrection: ihALNum(p.ihALAppliedCorrection) || 0,
          edge,
          rawEdge: ihALNum(p.rawEdge),
          marginConsistencyBlocked: !!p.marginConsistencyBlocked,
          marginConsistencyOverridden: !!p.marginConsistencyOverridden,
          marginConsistencyOverrideRule: p.marginConsistencyOverrideRule || null,
          marginCheckMeta: p.marginCheckMeta ? ihALSafeClone(p.marginCheckMeta, 0, { nodes: 0, maxNodes: 80 }) : null,
          side,
          pick,
          originalPick: String(p.ihALOriginalPick || p.blockedPick || pick),
          decision: autoPausedPick || pick.toUpperCase() === "NO PLAY" || pick.toUpperCase() === "NAN" || pick.trim() === "—" || pick.trim() === "–" || pick.trim() === "-" ? "NO PLAY" : "PLAY",
          gateClass,
          reason,
          confidence: ihNormalizeGradeLabel(p.confidence || p.confidenceDisplay || "UNRATED"),
          winProbability: ihALNum(p.winProbability),
          winProbabilityRaw: ihALNum(p.winProbabilityRaw), paid: PriceRule.price(p.paid) || undefined,
          pushProbability: ihALNum(p.pushProbability),
          baseThreshold,
          thresholdUsed,
          thresholdAddon: p.thresholdKind === "probability" ? 0 : (Number.isFinite(thresholdAddon) ? thresholdAddon : 0),
          thresholdKind: p.thresholdKind === "probability" ? "probability" : "edge",
          thresholdMultiplierUsed: p.thresholdMultiplierUsed != null ? Number(p.thresholdMultiplierUsed) : multiplier,
          result: null,
          actualValue: null,
          settlementNote: null,
          settledAt: null,
          modelVersion: String(p.modelVersion || ""),
          formula: String(p.formula || ""),
          configFingerprint: String(p.configFingerprint || ""),
          leagueAllowed: marketAllowed,
          features
        };
      }).filter(Boolean);
      const configSnapshot = {
        tunables: ihALConfigInventory(),
        thresholdMultipliers: Object.assign({}, g_ihAL.thresholdMultipliers),
        appliedThresholds: marketRows.reduce((a, m) => { if (m.baseThreshold != null) a[m.marketKey] = { base: m.baseThreshold, used: m.thresholdUsed, multiplier: m.thresholdMultiplierUsed, addon: m.thresholdAddon }; return a; }, {}),
        modelVersions: Object.keys(g_ihAL.models).reduce((a, k) => { a[k] = g_ihAL.models[k] && g_ihAL.models[k].version || null; return a; }, {}),
        diagnostics
      };
      const _appDataForCompetition = window.AppState && window.AppState.context ? (window.AppState.context.data || {}) : {};
      const _autoMetaForCompetition = window.__autoFetchEventMeta || {};
      const _batchCompetitionId = (window.__ihResolvedCompetitionId || (typeof ihModelCompetitionId === "function" ? (ihModelCompetitionId(meta) || ihModelCompetitionId(_appDataForCompetition) || ihModelCompetitionId(_autoMetaForCompetition)) : "")) || null;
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
function ihALCompetitionScores(batch, competition) {
    const comps = Array.isArray(competition && competition.competitors) ? competition.competitors : [];
    const [ home, away ] = ihALSides(comps) || [];
if (!home || !away) return null;
    const n = v => { const raw = v && typeof v === "object" ? (v.value != null ? v.value : v.displayValue) : v; if (raw == null || typeof raw === "boolean" || String(raw).trim() === "") return NaN; const x = Number(raw); return Number.isFinite(x) && x >= 0 ? x : NaN; };
    const homeFinal = n(home.score), awayFinal = n(away.score);
    if (!Number.isFinite(homeFinal) || !Number.isFinite(awayFinal)) return null;
    const lh = (Array.isArray(home.linescores) ? home.linescores : []).map(n);
    const la = (Array.isArray(away.linescores) ? away.linescores : []).map(n);
    const p1Valid = Number.isFinite(lh[0]) && Number.isFinite(la[0]);
    const regulationValid = [0,1,2].every(i => Number.isFinite(lh[i]) && Number.isFinite(la[i]));
    const status = competition.status || {}, type = status.type || {};
    const statusText = [type.name, type.description, type.shortDetail, status.description].filter(Boolean).join(" ");
    const wentOT = /FINAL_(?:OT|SO)|OVERTIME|SHOOTOUT|PENALTY SHOOTOUT/i.test(statusText);
    const regHome = regulationValid ? lh[0] + lh[1] + lh[2] : (!wentOT ? homeFinal : NaN);
    const regAway = regulationValid ? la[0] + la[1] + la[2] : (!wentOT ? awayFinal : NaN);
    const roleA = ihALResolveTeamARole(batch, competition);
    const known = roleA === "home" || roleA === "away";
    const teamAIsHome = roleA === "home";
    const teamAReg = !known ? NaN : teamAIsHome ? regHome : regAway, teamBReg = !known ? NaN : teamAIsHome ? regAway : regHome;
    const officialWinner = home.winner === true ? "home" : away.winner === true ? "away" : (homeFinal > awayFinal ? "home" : awayFinal > homeFinal ? "away" : null);
    const rawFinalMargin = roleA === "home" ? homeFinal - awayFinal : roleA === "away" ? awayFinal - homeFinal : NaN;
    const finalTeamAMargin = Number.isFinite(rawFinalMargin) && rawFinalMargin !== 0
      ? rawFinalMargin
      : !known ? NaN
      : officialWinner === "home" ? (roleA === "home" ? 1 : -1)
      : officialWinner === "away" ? (roleA === "away" ? 1 : -1) : NaN;
    return {
      home: home, away: away, homeScore: homeFinal, awayScore: awayFinal, linesHome: lh, linesAway: la,
      roleA: roleA, teamAScore: teamAReg, teamBScore: teamBReg,
      teamAMargin: Number.isFinite(teamAReg) && Number.isFinite(teamBReg) ? teamAReg - teamBReg : NaN,
      finalTeamAMargin: finalTeamAMargin,
      fullTotal: Number.isFinite(regHome) && Number.isFinite(regAway) ? regHome + regAway : NaN,
      p1Total: p1Valid ? lh[0] + la[0] : NaN,
      p1TeamA: p1Valid && known ? (teamAIsHome ? lh[0] : la[0]) : NaN,
      officialWinner: officialWinner,
      regulationComplete: regulationValid
    };
  }
