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
       
