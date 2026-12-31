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
