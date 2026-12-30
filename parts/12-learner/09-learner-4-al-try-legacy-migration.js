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
      if (!g_ihAL.legacyShadowScanned && (oldShadow.length > 0 || finalAttempt)) {
        for (let i = 0; i < oldShadow.length; i++) {
          try { if (ihALImportLegacyShadow(oldShadow[i])) importedShadow++; } catch (_e) {}
          if ((i + 1) % 100 === 0) await ihALYieldToBrowser();
        }
        g_ihAL.legacyShadowImported += importedShadow;
        sawShadow = true;
      }
    }
    if (await ihALImportsSaved()) { if (sawTracker) g_ihAL.legacyTrackerScanned = true; if (sawShadow) g_ihAL.legacyShadowScanned = true; }
    const hasTracker = g_ihAL.legacyTrackerScanned;
    const hasShadow = g_ihAL.legacyShadowScanned;
    if (hasTracker && hasShadow) {
      g_ihAL.legacyMigrationStatus = "COMPLETE · " + g_ihAL.legacyTrackerImported + " tracker records, " + g_ihAL.legacyShadowImported + " shadow records imported";
      g_ihAL.lastNotice = "Legacy migration completed before tracker cleanup. Old settled picks and shadow-blocked history are now in the independent learner ledger.";
      ihALSaveMeta(); ihALNotify();
      if (importedTracker + importedShadow > 0) { ihALScheduleTraining(); setTimeout(function () { try { if (window.ihOmegaRefreshFacts) window.ihOmegaRefreshFacts(); } catch (_e) {} }, 1200); }
      return true;
    }
    g_ihAL.legacyMigrationStatus = "WAITING FOR ORIGINAL TRACKER HYDRATION · " + (foundTrackerState ? "tracker scanned" : "tracker not ready");
    ihALSaveMeta(); ihALNotify();
    return false;
  }
  async function ihALForceLegacyMigration() {
     
    g_ihAL.legacyTrackerScanned = false;
    g_ihAL.legacyShadowScanned = false;
    const ok = await ihALTryLegacyMigration(true);
    g_ihAL.lastNotice = "Legacy import check finished. Imported tracker: " + g_ihAL.legacyTrackerImported + "; old shadow log: " + g_ihAL.legacyShadowImported + ". Records without pre-game identity/time remain history-only.";
    ihALSaveMeta(); ihALNotify();
    return ok;
  }
  function ihALScheduleLegacyMigration() {
     
    [1800, 5500, 12000, 25000].forEach((delay, idx) => setTimeout(() => {
      ihALTryLegacyMigration(idx === 3).catch((e) => {
        g_ihAL.legacyMigrationStatus = "IMPORT WARNING · " + String(e && e.message || e).slice(0, 180);
        ihALSaveMeta(); ihALNotify();
      });
    }, delay));
  }

  function ihALReadInputNames(meta) {
    const a = document.getElementById("teamAName")?.value || meta?.teamAName || meta?.homeTeam || "";
    const b = document.getElementById("teamBName")?.value || meta?.teamBName || meta?.awayTeam || "";
    return { teamAName: String(a).trim(), teamBName: String(b).trim() };
  }
  function ihALInferSide(p, teamAName, teamBName, roleA) {
    const mk = String(p && p.marketKey || "").toLowerCase();
    const currentPick = String(p && (p.pick || p.displayPick || p.bufferedPickText) || "").trim();
    const currentIsPlay = currentPick && !/^NO PLAY$|^NAN$|^—$/.test(currentPick.toUpperCase());
    const sourceText = currentIsPlay ? currentPick : (p && (p.blockedPick || currentPick) || "");
    const text = String(sourceText).trim().toUpperCase().replace(/^LEAN\s+/, "");
    if (/\bOVER\b/.test(text) || text.startsWith("OVER")) return "OVER";
    if (/\bUNDER\b/.test(text) || text.startsWith("UNDER")) return "UNDER";
    if (mk === "winner" || mk === "handicap") {
       
      if (text.startsWith("TEAM A")) return "TEAM_A";
      if (text.startsWith("TEAM B")) return "TEAM_B";
      if (text.startsWith("HOME")) return roleA === "home" ? "TEAM_A" : roleA === "away" ? "TEAM_B" : null;
      if (text.startsWith("AWAY")) return roleA === "away" ? "TEAM_A" : roleA === "home" ? "TEAM_B" : null;
      const na = ihALNormalizeName(teamAName), nb = ihALNormalizeName(teamBName), pt = ihALNormalizeName(text);
      if (na && (pt === na || pt.startsWith(na + " ") || na.startsWith(pt + " "))) return "TEAM_A";
      if (nb && (pt === nb || pt.startsWith(nb + " ") || nb.startsWith(pt + " "))) return "TEAM_B";
      const e = ihALNum(p && p.edge);
      if (roleA && roleA !== "unknown" && e != null && e !== 0) return e > 0 ? "TEAM_A" : "TEAM_B";
      return null;
    }
    const side = typeof getPickSideFromText === "function" ? getPickSideFromText(text) : "";
    if (side === "over") return "OVER";
    if (side === "under") return "UNDER";
    const edge = ihALNum(p && (p.edge != null ? p.edge : p.rawEdge));
    if (edge != null && edge !== 0 && (IH_AL_TOTAL_MARKETS.has(mk) || IH_AL_TEAM_MARKETS.has(mk))) return edge > 0 ? "OVER" : "UNDER";
    return null;
  }
  function ihALReason(p) {
    return String(p && (p.noPlayReason || p.note || p.whyPick || p.reason || p.gateReason || p.blockReason) || "").slice(0, 500);
  }
  function ihALGateClass(p, side, line, edge) {
    const pick = String(p && (p.pick || p.displayPick || "") || "").trim().toUpperCase();
    const reason = ihALReason(p).toLowerCase();
    const dataSuspect = !!(p && (p.dataErrorSuspect || p.marketIntegrity?.dataErrorSuspect));
    const hasLine = line != null || String(p && p.marketKey || "").toLowerCase() === "winner";
    const hardFlag = dataSuspect || /implausible|data error|missing\/invalid|invalid market|no projection|probability unavailable|integrity|contradiction|feed failed|period format|not eligible|not supported|insufficient data|injur(?:y|ies)|volatility|blowout|line unavailable|unverified|market disabled|not allowed|safety|lock restricted|stale|unsupported|price gate/.test(reason);
    if (!hasLine || edge == null || !side) return "INPUT_OR_SIDE_MISSING";
    if (/margin\s*check/i.test(reason) || !!(p && p.marginConsistencyBlocked)) return "MARGIN_BLOCK";
    if (pick && pick !== "NO PLAY" && pick !== "NAN" && pick !== "—") return "PLAY";
    if (/^probability unavailable/.test(reason)) return "SAFETY_OR_DATA_BLOCK";
    if (/grade|confidence/.test(reason)) return "GRADE_BLOCK";
    if (/\bform\b|form_fail|h2h|head.?to.?head/.test(reason)) return "FORM_H2H_BLOCK";
    if (hardFlag) return "SAFETY_OR_DATA_BLOCK";
    if (/edge|threshold|below required|did not clear|absolute margin|edge[_ -]?(low|below)|minimum edge/.test(reason)) return "THRESHOLD_BLOCK";
    const usedThreshold = ihALNum(p && (p.effectiveThreshold != null ? p.effectiveThreshold : p.baseThreshold));
    if (hasLine && side && edge != null && usedThreshold != null && usedThreshold > 0 && Math.abs(edge) + 1e-9 < usedThreshold) return "THRESHOLD_BLOCK";
    return "OTHER_NO_PLAY";
  }
  function ihALCaptureVisibleInputs() {
    const out = [];
    try {
      const nodes = document.querySelectorAll ? Array.from(document.querySelectorAll("input,textarea,select")) : [];
      nodes.forEach((el) => {
        if (!el) return;
        const type = String(el.type || "").toLowerCase();
        if (["password", "hidden", "file", "submit", "button", "reset"].includes(type)) return;
        const ident = [el.id, el.name, el.getAttribute && el.getAttribute("aria-label"), el.placeholder, el.type].filter(Boolean).join(" ").slice(0, 180);
        if (/api.?key|access.?token|refresh.?token|password|secret|authorization|auth.?token|e-?mail|phone|session.?id|cookie|\bpin\b|pass.?code|\botp\b|one.?time|\bcode\b/i.test(ident)) return;
if ((type === "checkbox" || type === "radio") && !el.checked) return;
        let visible = true;
        try { if (typeof el.getClientRects === "function") visible = el.getClientRects().length > 0; } catch (_e) {}
         
        const relevant = /team|score|history|series|form|h2h|line|market|player|injur|pace|offen|defen|quarter|period|recency|league|fixture|handicap|total|project|predict/i.test(ident);
        if (!visible && !relevant) return;
        const value = el.value == null ? "" : String(el.value);
        if (!value.trim()) return;
        out.push({ id: String(el.id || "").slice(0, 120), name: String(el.name || "").slice(0, 120), label: ident, type: type || "text", value: value.length > 1800 ? value.slice(0, 1800) + "…[truncated]" : value, checked: typeof el.checked === "boolean" ? el.checked : null });
      });
    } catch (_e) {}
    return out.slice(0, 140);
  }
  /* The rest days of both teams, and whether a team scores more of its goals early or late: the studies in the Edge Lab read these. */
  function ihRestAndStart() {
    const of = (s) => { try { return AppState.context.data[s] || {}; } catch (_e) { return {}; } };
    const rest = (d) => ihStrictFinite(d.restDays) ? Number(d.restDays) : null;
    const start = (d) => {
      const rows = (d.overall && Array.isArray(d.overall.gameRows10) ? d.overall.gameRows10 : []).map((r) => r && r.periods && r.periods.mine).filter((m) => Array.isArray(m) && m.length >= 3 && m.slice(0, 3).every((x) => ihStrictFinite(x)));
      const sum = (i) => rows.reduce((s, m) => s + Number(m[i]), 0), all = sum(0) + sum(1) + sum(2);
      if (rows.length < 5 || !all) return "unknown";
      return sum(0) / all >= 0.4 ? "fast-start" : sum(2) / all >= 0.4 ? "strong-finish" : "balanced";
    };
    const a = of("A"), b = of("B");
    return { restDaysA: rest(a), restDaysB: rest(b), startFinishA: start(a), startFinishB: start(b) };
  }
