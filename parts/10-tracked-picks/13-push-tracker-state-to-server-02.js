/* PART of index.html. */
async function pushTrackerStateToServer(state, isExit = false) {
  /* an empty tracker is sent only for the deletions that wait, never the old way */
  const _empty = isTrackerStateMeaningfullyEmpty(state);
  if (_empty && !ihTk3ReadDeleteQueue().length) return { ok: true };
  g_trackerSaveInFlight = true;
  renderTrackerAnalytics();
   
  try {
     

    if (g_ihTk3Mode !== "legacy") {
      if (!g_ihTk3Mode && !isExit) await ihTk3DetectMode();
      if (!g_ihTk3Mode && !isExit) throw new Error("fetch of the server's list of picks failed");
      if (g_ihTk3Mode === "v3") {
        if (!g_ihTk3Cache && !isExit) await ihTk3FetchServerState(state);
        const _t3 = await ihTk3PushDelta(state, isExit);
         
        if (_t3) {
           
          if (_t3.ok) {
            g_trackerSaveFailureCount = 0;
            ihSetTrackerSyncError(null);
            if (_t3.retryNeeded) g_ihSyncRetryNeeded = true;
            g_trackerPersistedVersion = state.vId || g_trackerSaveVersion;
          }
          return _t3;
        }
      }
    }

    if (_empty) return { ok: false, skipped: true };
    if (isExit && g_ihTk3Mode !== "legacy") { g_ihSyncRetryNeeded = true; return { ok: false, skipped: true }; }
    let stateToPush = state;
     
    const rawSize = (() => {
       
      try {
        return JSON.stringify(state).length;
      } catch (e) {
        return 999999;
      }
    })();
     

    const _lean = (p) => {
      const { diagnostics, ...rest } = p || {};
      return rest;
    };
     
    if (isExit && rawSize > 60000) {
      stateToPush = { ...state, activePicks: (state.activePicks || []).map(_lean), archivedPicks: [] };

      try { if (JSON.stringify(stateToPush).length > 63000) { g_ihSyncRetryNeeded = true; return { ok: false, skipped: true }; } } catch (_phS) {}
      g_trackerServerArchiveStripped = (state.archivedPicks || []).length > 0;
    }   else {
       
      stateToPush = rawSize > 60000
        ? { ...state, activePicks: (state.activePicks || []).map(_lean), archivedPicks: (state.archivedPicks || []).map(_lean) }
        : state;
      g_trackerServerArchiveStripped = false;
    }
     
