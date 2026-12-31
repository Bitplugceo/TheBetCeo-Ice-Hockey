/* PART of index.html. */
const reconciled = reconcileTrackerBucketConflicts(
      AppState.tracker.state.activePicks,
      AppState.tracker.state.archivedPicks,
    );
    AppState.tracker.state.activePicks = reconciled.activePicks;
    AppState.tracker.state.archivedPicks = reconciled.archivedPicks;
    await _breath();
    rebuildTrackerStats();
    await _breath();
    const primaryKey = getTrackerLocalStateStableKey();
     
    if (!primaryKey) {
      throw new Error("Local storage write completely failed (no valid storage key).");
    }
    /* Design: An unchanged tracker is not written again. */
    const _vId = AppState.tracker.state.vId || 1, _stamp = AppState.tracker.state.updatedAt || null;
    const _body = await ihTrackerText(AppState.tracker.state);
    g_ihFullSaveAt = Date.now();
    if (g_ihTrackerSavedBody === primaryKey + _body) return true;
    const payload = _body.slice(0, -1) + ',"vId":' + JSON.stringify(_vId) + ',"updatedAt":' + JSON.stringify(_stamp) + "}";
    g_ihTrackerSavedBody = "";
    const writeResult = await writeAsyncStorage(primaryKey, payload);
     
    if (writeResult === false) {
      throw new Error("Local storage write completely failed (Quota Exceeded or Blocked).");
    }
    if (writeResult !== payload) throw new Error("Only a reduced copy could be stored.");
    const stored = await readAsyncStorage(primaryKey);
    const storedPayload = typeof stored === "string" ? stored : JSON.stringify(stored);
     
    if (!storedPayload || storedPayload !== writeResult) {
      throw new Error("Tracker persistence verification failed: read-back differs from the representation committed by storage.");
    }
    g_ihTrackerSavedBody = primaryKey + _body;
    g_trackerDiskSeen = ihTrackerDiskMark(payload);
    try { ihPersistMark("local", true, "", { picks: (AppState.tracker.state.activePicks || []).length + (AppState.tracker.state.archivedPicks || []).length }); } catch (_pm) {}
     
     
    try { storageAlarmSolved(); } catch (_al) {}
    return true;
  } catch (err) {
    console.error("[IH Engine] saveTrackerStateToLocal async failed", err);
    try { ihPersistMark("local", false, err && err.message || err); } catch (_pm) {}
    engineDebug("CRITICAL: Local storage failed. Data loss imminent.", String(err));
     
    triggerGlobalEngineAlert(
      "STORAGE FAILURE: Tracker data was not verified as saved. Ensure Private Browsing is off and storage is not full.",
    );
    const runBtn = document.getElementById("runBtn");
     
    if (runBtn) {
      runBtn.title = "⚠ Storage verification failed — data was not confirmed saved";
      runBtn.style.outline = "2px solid #d91f26";
    }
    throw err;
  }
}
 
let g_trackerLocalSaveQueued = null;
 
async function saveTrackerStateToLocal() {
   
   
  if (g_trackerLocalSaveQueued) return g_trackerLocalSaveQueued;
   
  const task = g_trackerLocalSaveChain.then(() => {
    g_trackerLocalSaveQueued = null;
    return _saveTrackerStateToLocalUnsafe();
  });
  g_trackerLocalSaveQueued = task;
  g_trackerLocalSaveChain = task.catch(() => {});
  return task;
}
 
function getTrackerHeaders(includeJson = false) {
  const headers = {};
   
  if (includeJson) {
    headers["Content-Type"] = "text/plain";
  }
  return headers;
}
 
let g_trackerState = {
  vId: 1,
  sId: window.__BETCEO_SESSION_ID,
  activePicks: [],
  archivedPicks: [],
  deletedSignatures: [],
  stats: {
    total: 0,
    settled: 0,
    wins: 0,
    losses: 0,
    pushes: 0,
  },
  updatedAt: new Date().toISOString(),
  pickVarianceByMarket: {},
};
 
