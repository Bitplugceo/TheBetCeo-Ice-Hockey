/* PART of index.html. */

 
 
let g_ihHydrateGood = false; /* the server has handed out the picks since the app was opened */
let g_ihHydrateMiss = false; /* the server did not hand out the picks the last time */
async function hydrateTrackedPicks(force = false) {
  if (g_trackerHydratePromise && !force) return g_trackerHydratePromise;
   
  if (g_trackerHydratePromise && force) {

    await Promise.race([g_trackerHydratePromise.catch(() => {}), new Promise((r) => setTimeout(r, 25000))]);
  }
   
  g_ihHydrateMiss = false;
  g_trackerHydratePromise = (async () => {
    trackerDebug("hydrate start", { force, key: getTrackerUserKey() });
    let localState = (await loadTrackerStateFromLocal()) || createEmptyTrackerState();
     
     
     
    try {
      const _liveNow = AppState.tracker.state;
       
      if (_liveNow && !isTrackerStateMeaningfullyEmpty(_liveNow)) {
        localState = mergeTrackerStates(_liveNow, localState);
      }
    } catch (_mergeLiveErr) {
      engineDebug("hydrate: live/disk merge failed", { error: _mergeLiveErr?.message || String(_mergeLiveErr) });
    }
    localState = await ihTk3SeedFromCacheIfEmpty(localState);
     
    const hadLocalState =
      !!localState &&
      ((Array.isArray(localState.activePicks) && localState.activePicks.length > 0) ||
        (Array.isArray(localState.archivedPicks) && localState.archivedPicks.length > 0));
     
    if (localState) {
      normalizeTrackerState(localState);
       
      trackerDebug("hydrate local state found", {
        active: getTrackerActivePickCount(localState),
        archived: getTrackerArchivedPickCount(localState),
        pending: getPendingActivePickCount(localState),
        settled: Number(localState?.stats?.settled || 0),
      });
    }   else {
      trackerDebug("hydrate local state empty", { key: getTrackerUserKey() });
    }
     
    try {

      let _t3 = null;
       
      try {
        _t3 = await ihTk3FetchServerState(localState);
      } catch (_t3e) {
        trackerDebug("tk3 sync failed — using local state", { error: String((_t3e && _t3e.message) || _t3e) });
        _t3 = { res: { ok: false, status: 0 }, data: null };
      }
       
      const { res, data } = _t3 || (await fetchTrackerJson(TRACKER_API_URL, {
        method: "GET",
        mode: "cors",
        credentials: "omit",
        cache: "no-store",
        headers: getTrackerHeaders(false),
      }));
       
      if (!res.ok) {
        g_ihHydrateMiss = true; trackerDebug("Server unavailable — using local state", { status: res.status });
        return localState;
      }
       
      if (!data?.state) {
        trackerDebug("No server state — using local"); g_ihHydrateGood = true;
        return localState;
      }
      const serverState = data.state || {};
       
      engineDebug("hydrate state snapshot", {
        local: getTrackerStateDebugScore(localState || {}),
        server: getTrackerStateDebugScore(serverState || {}),
      });
       
      trackerDebug("hydrate server state loaded", {
        active: getTrackerActivePickCount(serverState),
        archived: getTrackerArchivedPickCount(serverState),
        pending: getPendingActivePickCount(serverState),
        settled: Number(serverState?.stats?.settled || 0),
      });
       
      const serverHasState =
        (Array.isArray(serverState.activePicks) && serverState.activePicks.length > 0) ||
        (Array.isArray(serverState.archivedPicks) && serverState.archivedPicks.length > 0);
       
      if (hadLocalState && !serverHasState) {
        g_ihHydrateGood = true; await forceTrackerSaveNow();
        return g_trackerState;
      }
       
       
       
      const mergedState = mergeTrackerStates(
        AppState.tracker.state && !isTrackerStateMeaningfullyEmpty(AppState.tracker.state)
          ? AppState.tracker.state
          : localState || {},
        serverState,
      );
      normalizeTrackerState(mergedState);
      await saveTrackerStateToLocal();
       
      trackerDebug("hydrate merged state", {
        active: getTrackerActivePickCount(mergedState),
        archived: getTrackerArchivedPickCount(mergedState),
        pending: getPendingActivePickCount(mergedState),
        settled: Number(mergedState?.stats?.settled || 0),
      });
      const localPendingActive = getPendingActivePickCount(localState);
      const serverPendingActive = getPendingActivePickCount(serverState);
      const mergedPendingActive = getPendingActivePickCount(mergedState);
      const serverActiveCount = getTrackerActivePickCount(serverState);
      const mergedActiveCount = getTrackerActivePickCount(mergedState);
      const localArchivedCount = getTrackerArchivedPickCount(localState);
      const serverArchivedCount = getTrackerArchivedPickCount(serverState);
      const mergedArchivedCount = getTrackerArchivedPickCount(mergedState);
      const localSettledCount = Number(localState?.stats?.settled || 0);
      const serverSettledCount = Number(serverState?.stats?.settled || 0);
      const mergedSettledCount = Number(mergedState?.stats?.settled || 0);
      const localWins = Number(localState?.stats?.wins || 0);
      const serverWins = Number(serverState?.stats?.wins || 0);
      const mergedWins = Number(mergedState?.stats?.wins || 0);
      const localLosses = Number(localState?.stats?.losses || 0);
      const serverLosses = Number(serverState?.stats?.losses || 0);
      const mergedLosses = Number(mergedState?.stats?.losses || 0);
      const localPushes = Number(localState?.stats?.pushes || 0);
      const serverPushes = Number(serverState?.stats?.pushes || 0);
      const mergedPushes = Number(mergedState?.stats?.pushes || 0);
       
      const settledSign = (s) => [...(s && s.activePicks || []), ...(s && s.archivedPicks || [])].filter(isTrackedPickSettled).map((p) => (p.pickId || makeTrackedSignature(p)) + ":" + String(p.resultStatus || "").toLowerCase() + ":" + (p.settledAt || "") + ":" + (p.actualScore == null ? "" : p.actualScore)).sort().join("|");
      const pickChanged = !g_trackerServerArchiveStripped && serverHasState && settledSign(mergedState) !== settledSign(serverState);
      const shouldPushMerged = pickChanged ||
        mergedPendingActive < serverPendingActive ||
        localPendingActive < serverPendingActive ||
        mergedActiveCount > serverActiveCount ||
        (!g_trackerServerArchiveStripped && localArchivedCount > serverArchivedCount) ||
        (!g_trackerServerArchiveStripped && mergedArchivedCount > serverArchivedCount) ||
        localSettledCount > serverSettledCount ||
        mergedSettledCount > serverSettledCount ||
        localWins > serverWins ||
        mergedWins > serverWins ||
        localLosses > serverLosses ||
        mergedLosses > serverLosses ||
        localPushes > serverPushes ||
        mergedPushes > serverPushes ||
        (hadLocalState && !serverHasState);
       
      if (shouldPushMerged) {
         
        try {
          g_trackerState.updatedAt = new Date().toISOString();
          const hydrateSnapshot = JSON.parse(JSON.stringify(g_trackerState));
          const pushed = await pushTrackerStateToServer(hydrateSnapshot);
           
          if (pushed?.ok && pushed?.state) {
            const hydrateMerged = mergeTrackerStates(AppState.tracker.state, pushed.state);
            normalizeTrackerState(hydrateMerged);
            await saveTrackerStateToLocal();
          }
        } catch (pushErr) {
          console.error("[IH Engine] hydrateTrackedPicks merge push failed", pushErr);
        }
      }
      g_ihHydrateGood = true;
      return g_trackerState;
    } catch (err) {
      g_ihHydrateMiss = true;
      console.error("[IH Engine] hydrateTrackedPicks failed", err);
       
      if (hadLocalState) {
        return g_trackerState;
      }
      const emptyState = createEmptyTrackerState();
      g_trackerState = emptyState;
      return emptyState;
    } finally {
      /* a fault while the list is drawn must not keep the old, failed try */
      try { archiveExpiredTrackedPicks(); renderTrackedPicks(); } catch (_dr) { engineDebug("hydrateTrackedPicks: the list could not be drawn", String(_dr && _dr.message || _dr)); }
      g_trackerHydratePromise = null;
    }
  })();
  return g_trackerHydratePromise;
}
 
function createEmptyTrackerState() {
   
  return {
    vId: 1,
    sId: window.__BETCEO_SESSION_ID,
    activePicks: [],
    archivedPicks: [],
    deletedSignatures: [],
    stats: { total: 0, settled: 0, wins: 0, losses: 0, pushes: 0 },
    updatedAt: new Date().toISOString(),
    pickVarianceByMarket: {},
  };
}

 
 
function getPendingActivePickCount(state) {
  const active = Array.isArray(state?.activePicks) ? state.activePicks : [];
  const now = Date.now();
   
  return active.filter((p) => {
    const status = String(p?.resultStatus || "pending").toLowerCase();
    const gameTs = safeParseDate(p?.eventDate || p?.createdAt);
    const isTooOld = gameTs > 0 && now - gameTs > 48 * 60 * 60 * 1000;
    return status === "pending" && !isTooOld;
  }).length;
}

 
 
function getTrackerActivePickCount(state) {
  return Array.isArray(state?.activePicks) ? state.activePicks.length : 0;
}
 
function getTrackerArchivedPickCount(state) {
  return Array.isArray(state?.archivedPicks) ? state.archivedPicks.length : 0;
}
 
function getTrackerPickStamp(pick) {
  return safeParseDate(pick?.settledAt) || safeParseDate(pick?.createdAt) || safeParseDate(pick?.eventDate) || 0;
}
 
/* a pick keeps its name when it moves with the bookmaker's line: the first line names it */
function trackedLineSegment(pick) {
  const l = pick == null ? null : ihStrictFinite(pick.openLine) ? pick.openLine : pick.line; /* an empty line is no line, not line 0 */
  if (ihStrictFinite(l)) return String(Number(l));
  return "noline";
}
 
/* Design: a pick that ensureTrackedPickKeys just handed out is not prepared again only to read its name. */
function makeTrackerActiveMergeKey(pick = {}) {
  const safe = ensureTrackedPickKeys.done && ensureTrackedPickKeys.done.has(pick) ? pick : ensureTrackedPickKeys(pick);
   
  return (safe.auto === true ? "auto|" : "") + [
     
    (typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(safe.league || "") : String(safe.league || "").toLowerCase().trim()),
    String(safe.eventId || "").replace(/^sr:match:(?=\d+$)/, ""),
    String(safe.marketKey || ""),
    String(safe.side || "").toLowerCase(),
    trackedLineSegment(safe)].join("|");
}
