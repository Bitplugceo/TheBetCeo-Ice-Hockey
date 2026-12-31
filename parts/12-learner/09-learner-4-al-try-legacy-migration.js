/* PART of index.html. Inside installIHAutonomousLearner, piece 4 of 16. */
  function ihALImportLegacyShadow(e) {
    if (!e || typeof e !== "object") return false;
    const said = (x) => [x.eventId || "no-event", x.marketKey || "unknown", x.side || "", x.line == null ? "" : x.line, x.ts || ""].join("|"), stableKey = said(e);
    const id = "IHAL-LEGACY-SHADOW-" + ihALHash(stableKey);
    if (g_ihAL.batches.some((b) => { if (!b) return false; const had = b.source === "legacy-shadow-import" && b.sourceSnapshots && b.sourceSnapshots.legacyShadowEntry; return b.id === id || had && typeof had === "object" && said(had) === stableKey; })) return false;
    const mk = ihALLegacyMarketKey(e.marketKey || "other");
    const sideRaw = String(e.side || "").toUpperCase();
    const side = ["OVER", "UNDER", "TEAM_A", "TEAM_B"].includes(sideRaw) ? sideRaw : sideRaw === "HOME" || sideRaw === "AWAY" ? null : sideRaw || null;
    const oldResult = String(e.result || "").toUpperCase();
    const result = oldResult === "WOULD_WIN" ? "WIN" : oldResult === "WOULD_LOSE" ? "LOSS" : oldResult === "PUSH" ? "PUSH" : null;
    const ts = ihALDateMs(e.ts);
    const idVerified = !!(e.eventId && !/^manual-/i.test(String(e.eventId)));
    const batch = {
      id, schemaVersion: IH_AL_SCHEMA_VERSION, source: "legacy-shadow-import", eventId: idVerified ? String(e.eventId) : null, rawEventId: String(e.eventId || ""),
      eventKey: (idVerified ? String(e.eventId) : "legacy-shadow") + "|" + mk + "|" + sideRaw + "|" + String(e.line == null ? "" : e.line),
      eventDate: null, eventDateMs: null, eventDateVerified: false, eventIdVerified: false, eventIdentityVerified: false,
      homeAwayReversedWarning: false, homeTeam: "", awayTeam: "", teamAName: "", teamBName: "", roleA: e.roleA === "home" || e.roleA === "away" ? e.roleA : "unknown",
      capturedAt: ts ? new Date(ts).toISOString() : null, capturedAtMs: ts, league: String(e.league || "legacy/unknown"),
      fixtureMeta: { importedLegacy: true, historyOnly: true, reason: "Legacy shadow entries do not retain a verified kickoff time and full pre-game feature snapshot." },
      sourceSnapshots: { legacyShadowEntry: ihALSafeClone(e, 0, { nodes: 0, maxNodes: 500 }) }, modelInputs: {},
      configSnapshot: { note: "Historical shadow result preserved as recorded; not a training example without verified pre-game context." },
      markets: [{
        id: id + "|" + mk, marketKey: mk, marketName: "Legacy shadow: " + mk, line: ihALNum(e.line), projection: ihALNum(e.proj), baseProjection: ihALNum(e.proj),
        appliedCorrection: 0, edge: null, rawEdge: null, side: side || sideRaw || null, pick: sideRaw || "BLOCKED", originalPick: sideRaw || "BLOCKED",
        decision: "BLOCKED", gateClass: "LEGACY_SHADOW", reason: String(e.reason || e.noPlayReason || "Legacy blocked pick"), confidence: "UNRATED",
        winProbability: null, pushProbability: null, baseThreshold: null, thresholdUsed: null, thresholdAddon: 0, thresholdMultiplierUsed: 1,
        result, actualValue: ihALNum(e.actual), settlementNote: result ? "Imported recorded shadow outcome; history only until the original event time, identity and model inputs can be verified." : "Unsettled legacy shadow entry imported; kickoff context unavailable.",
        settledAt: result ? ihALNowIso() : null, modelVersion: "legacy-shadow", configFingerprint: "", leagueAllowed: true,
        features: { legacyShadowEntry: ihALSafeClone(e, 0, { nodes: 0, maxNodes: 500 }) }
      }], settledMarketCount: result ? 1 : 0, trainingEligibleCount: 0
    };
    ihALAddBatch(batch);
    return true;
  }
  async function ihALTryLegacyMigration(finalAttempt) {
    await ihALInit();
    try {
      if (localStorage.getItem("IH_PURGE_BB_SHADOW_V1") === "1") {
        const ids = g_ihAL.batches.filter((b) => b && b.source === "legacy-shadow-import").map((b) => b.id);
        if ((!ids.length || await ihALDeleteBatches(ids)) && !ihALGone.size) {
          g_ihAL.legacyShadowImported = 0; ihALSaveMeta();
          localStorage.removeItem("IH_PURGE_BB_SHADOW_V1");
        }
      }
    } catch (_pz) {}
    let importedTracker = 0, importedShadow = 0, foundTrackerState = false, sawTracker = false, sawShadow = false; ihALImports = [];
    try { ihALRepairLegacyIdentity(); } catch (_lr) {}
    const tracker = ihALGetLegacyTrackerState();
    try {
      if (localStorage.getItem("IH_AL_REG_REPAIR_V1") !== "1") {
        const byKey = new Map();
        if (tracker && Array.isArray(tracker.activePicks) && Array.isArray(tracker.archivedPicks)) {
          [...tracker.activePicks, ...tracker.archivedPicks].forEach((p) => { if (p && typeof p === "object") { const k = String(p.pickId || p.signature || p.id || p.trackerKey || ""); if (k) byKey.set(k, p); } });
        }
        const fixed = [];
        g_ihAL.batches.forEach((b) => {
          if (!b || b.source !== "legacy-tracker-import" || !Array.isArray(b.markets)) return;
          const m = b.markets[0];
          if (!m || !["ft", "team_a", "team_b"].includes(m.marketKey) || m.actualValue == null) return;
          const src = byKey.get(String(b.fixtureMeta && b.fixtureMeta.originalPickId || "")) || (b.sourceSnapshots && b.sourceSnapshots.legacyTrackedPick) || null;
          const gs = src && src.gameScore;
          const ra = gs ? ihALNum(gs.regA) : null, rb = gs ? ihALNum(gs.regB) : null;
          let next = m.actualValue, note = m.settlementNote;
          if (ra != null && rb != null) next = m.marketKey === "ft" ? ra + rb : m.marketKey === "team_a" ? ra : rb;
          else if (["WIN", "LOSS", "PUSH"].includes(String(m.result || "").toUpperCase())) {
            const implied = ihALScoreResult(m, Number(m.actualValue));
            if (implied && String(implied).toUpperCase() !== String(m.result).toUpperCase()) { next = null; note = "Regulation score unknown for this imported pick (the game went past 60 minutes); kept as an outcome only, not used for numeric training."; }
          }
          if (next !== m.actualValue) { m.actualValue = next; m.settlementNote = note; fixed.push(b); }
        });
        fixed.forEach((b) => { try { ihALRecomputeBatch(b); } catch (_rc) {} ihALSaveBatch(b); });
        if (fixed.length) ihALInvalidateCaches(true);
        localStorage.setItem("IH_AL_REG_REPAIR_V1", "1");
      }
    } catch (_rr) {}
    if (!window.IH_SHADOW && !g_ihAL.legacyTrackerScanned && tracker && Array.isArray(tracker.activePicks) && Array.isArray(tracker.archivedPicks)) {
      const active = tracker.activePicks, archived = tracker.archivedPicks;
      if (active.length + archived.length > 0 || finalAttempt) {
        foundTrackerState = true;
        const seen = new Set();
        const legacyPicks = [...active, ...archived];
        for (let i = 0; i < legacyPicks.length; i++) {
          const pick = legacyPicks[i];
          if (pick && typeof pick === "object") {
            const key = String(pick.pickId || pick.signature || pick.id || [pick.eventId, pick.marketKey, pick.side, pick.lineAtPick ?? pick.line, pick.createdAt, pick.actualScore].join("|"));
            if (!seen.has(key)) {
              seen.add(key);
              try { if (ihALImportLegacyTrackerPick(pick)) importedTracker++; } catch (_e) {}
            }
          }
          if ((i + 1) % 100 === 0) await ihALYieldToBrowser();
        }
        g_ihAL.legacyTrackerImported += importedTracker;
        sawTracker = true;
      }
    }
    {
      let oldShadow = [];
      try { const raw = localStorage.getItem("IH_SHADOW_BLOCKED"); const parsed = raw ? JSON.parse(raw) : []; if (Array.isArray(parsed)) oldShadow = parsed; } catch (_e) {}
