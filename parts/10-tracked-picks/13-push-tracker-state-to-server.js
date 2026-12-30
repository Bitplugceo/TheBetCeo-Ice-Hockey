/* PART of index.html. */
 
function normalizeTrackerState(raw) {
   
  const normalizedActive = Array.isArray(raw?.activePicks)
    ? raw.activePicks.map((p) => ensureTrackedPickKeys(p))
    : [];
   
  const normalizedArchived = Array.isArray(raw?.archivedPicks)
    ? raw.archivedPicks.map((p) => ensureTrackedPickKeys(p)).slice(0, TRACKER_ARCHIVED_LIMIT)
    : [];
  const reconciled = reconcileTrackerBucketConflicts(normalizedActive, normalizedArchived, true);
  try { ihRestoreWronglyRepairedPicks(reconciled.activePicks, reconciled.archivedPicks); } catch (_rs) { if (typeof trackerDebug === "function") trackerDebug("swallowed: restoreWronglyRepaired", { error: String(_rs && _rs.message || _rs).slice(0, 200) }); }
try {
ihRepairImplausibleSettledPicks(reconciled.activePicks, reconciled.archivedPicks);
} catch (_rp) { if (typeof trackerDebug === "function") trackerDebug("swallowed: repairImplausible", { error: String(_rp && _rp.message || _rp).slice(0, 200) }); }
  try { reconciled.activePicks = ihMidLineOnly(reconciled.activePicks, reconciled.archivedPicks); } catch (_ml) { engineDebug("middle line correction failed", { error: String(_ml && _ml.message || _ml) }); }
   
  AppState.tracker.state = {
     
    vId: raw?.vId || Date.now(),
     
    sId: raw?.sId || window.__BETCEO_SESSION_ID,
     
    activePicks: reconciled.activePicks,
     
    archivedPicks: reconciled.archivedPicks,
     
    deletedSignatures: [
      ...new Set(
        [
          ...(Array.isArray(raw?.deletedSignatures) ? raw.deletedSignatures : []),
          ...(g_deletedSigLock ? [...g_deletedSigLock] : [])].filter(Boolean),
      )],
     
    stats: {
      total: Number(raw?.stats?.total) || 0,
      settled: Number(raw?.stats?.settled) || 0,
      wins: Number(raw?.stats?.wins) || 0,
      losses: Number(raw?.stats?.losses) || 0,
      pushes: Number(raw?.stats?.pushes) || 0,
    },
     
    updatedAt: raw?.updatedAt || null,
     
    pickVarianceByMarket: (function () {
      const source = raw?.pickVarianceByMarket && typeof raw.pickVarianceByMarket === "object" ? raw.pickVarianceByMarket : {};
      const cleaned = {};
       
      Object.entries(source).forEach(([market, rows]) => {
        if (!Array.isArray(rows)) return;
         
        cleaned[String(market)] = rows.filter((row) => row && ihStrictFinite(row.error) && ihStrictFinite(row.ts))
          .slice(-200).map((row) => ({ error: Number(row.error), absoluteError: ihStrictFinite(row.absoluteError) ? Number(row.absoluteError) : null, ts: Number(row.ts), pickId: row.pickId ? String(row.pickId) : null }));
      });
      return cleaned;
    })(),
  };
  const _del = AppState.tracker.state.deletedSignatures || [];
   
  const _isGone = (p) => {
    if (typeof isPickDeleted === "function") return isPickDeleted(p, _del);
    const keys = [p?.signature, p?.pickId].filter(Boolean);
    return keys.some((k) => _del.includes(k) || (g_deletedSigLock && g_deletedSigLock.has(k)));
  };
   
  AppState.tracker.state.activePicks = (AppState.tracker.state.activePicks || []).filter(
    (p) => !_isGone(p),
  );
   
  AppState.tracker.state.archivedPicks = (AppState.tracker.state.archivedPicks || []).filter(
    (p) => !_isGone(p),
  );
  rebuildTrackerStats();
  return AppState.tracker.state;
}

 
 
function ensureFreshBuild() {
  /* the version is only noted: a page that opens never loads itself a second time for it */
  try {
    if (localStorage.getItem(STANDALONE_BUILD_MARKER) !== APP_BUILD_VERSION) localStorage.setItem(STANDALONE_BUILD_MARKER, APP_BUILD_VERSION);
  } catch (err) {
    console.error("[IH Engine] ensureFreshBuild failed", err);
  }
  return false;
}

 
 
function isTrackerStateMeaningfullyEmpty(state) {
  if (!state) return true;
  const active = Array.isArray(state.activePicks) ? state.activePicks.length : 0;
  const archived = Array.isArray(state.archivedPicks) ? state.archivedPicks.length : 0;
  return active === 0 && archived === 0;
}
 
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
     

    stateToPush = {
      ...stateToPush,
      activePicks: (stateToPush.activePicks || []).filter((p) => !ihIsPermaDeletedPick(p)),
      archivedPicks: (stateToPush.archivedPicks || []).filter((p) => !ihIsPermaDeletedPick(p)),
      deletedSignatures: (Array.isArray(stateToPush.deletedSignatures) ? stateToPush.deletedSignatures : []).filter(
        (k) => !IH_PERMA_DELETED_PICK_IDS.has(String(k)),
      ),
    };
    let payload;
     
    try {
      payload = JSON.stringify(stateToPush);
    } catch (serializeErr) {
       
      trackerDebug("pushTrackerStateToServer: serialization failed — skipping push", {
        error: serializeErr.message,
      });
      return { ok: false };
    }
     
    const { res, data } = await fetchTrackerJson(TRACKER_API_URL, {
      method: "POST",
      body: payload,
      headers: getTrackerHeaders(true),
      keepalive: !!isExit,
    });
     
    ihPersistMark("push", !!res.ok, "HTTP " + res.status);
    if (!res.ok) {
      if (res.status === 409) g_ihTk3Mode = null;
      if (!isExit) ihScheduleSyncRetry(); else g_ihSyncRetryNeeded = true;
      trackerDebug("Cloudflare push rejected: " + res.status + " — local copy preserved");
      g_trackerSaveFailureCount = (g_trackerSaveFailureCount || 0) + 1;
      ihSetTrackerSyncError("server rejected the upload (HTTP " + res.status + ")");
      return { ok: false };
    }
    g_trackerSaveFailureCount = 0;
    const _stripped = isExit && ((stateToPush.archivedPicks || []).length < (state.archivedPicks || []).filter((p) => !ihIsPermaDeletedPick(p)).length || (stateToPush.activePicks || []).length < (state.activePicks || []).filter((p) => !ihIsPermaDeletedPick(p)).length || (stateToPush.deletedSignatures || []).length < (state.deletedSignatures || []).filter((k) => !IH_PERMA_DELETED_PICK_IDS.has(String(k))).length);
    ihSetTrackerSyncError(null);
    if (_stripped) ihScheduleSyncRetry();
    g_trackerPersistedVersion = state.vId || g_trackerSaveVersion;
    return { ok: true, state: data?.state };
  } catch (err) {
    const errMsg = String(err?.message || err).toLowerCase();
     
    const isNetworkError =
      errMsg.includes("load failed") ||
      errMsg.includes("fetch") ||
      errMsg.includes("networkerror") ||
      errMsg.includes("aborted") ||
      errMsg.includes("timeout");
    g_trackerSaveFailureCount = (g_trackerSaveFailureCount || 0) + 1;
    try { ihPersistMark("push", false, err && err.message || err); } catch (_pm) {}
     
    if (!isExit && g_trackerSaveFailureCount <= 2 && !isNetworkError) {
      const delay = Math.min(1500 * Math.pow(2, g_trackerSaveFailureCount), 20000);
       
      setTimeout(() => {
        flushTrackerSave().catch(() => {});
      }, delay);
    }
     
    if (!isNetworkError) {
       
      trackerDebug("flush save failed — local copy preserved", {
        error: err?.message || String(err),
      });
    }

    if (isExit) { g_ihSyncRetryNeeded = true; return { ok: false }; }
    ihSetTrackerSyncError(isNetworkError ? "offline / network error — will retry" : "upload failed: " + String(err?.message || err).slice(0, 80));
    if (isNetworkError) ihScheduleSyncRetry();
    return { ok: false };
  } finally {
    g_trackerSaveInFlight = false;
    renderTrackerAnalytics();
  }
}
 
async function _flushTrackerSaveUnsafe() {
  if (isTrackerStateMeaningfullyEmpty(AppState.tracker.state) && !ihTk3ReadDeleteQueue().length) return;
   
  try {
    await saveTrackerStateToLocal();
  } catch (localErr) {
     
    trackerDebug("flush save: local write failed — still pushing to server", {
      error: String(localErr?.message || localErr),
    });

  }
   
  try {
    const snapshot = JSON.parse(JSON.stringify(AppState.tracker.state));
    const pushed = await pushTrackerStateToServer(snapshot);
     
    if (pushed && pushed.ok && pushed.state) {
       
      const merged = mergeTrackerStates(AppState.tracker.state, pushed.state);
      AppState.tracker.state = normalizeTrackerState(merged); /* the cleaned list is the one that is kept */
      try { rebuildTrackerStats(); } catch (_rb) {}
      await saveTrackerStateToLocal().catch(() => {});
    }
  } catch (err) {
    const errMsg = String(err?.message || err).toLowerCase();
     
    if (!errMsg.includes("load failed") && !errMsg.includes("networkerror")) {
      trackerDebug("flush save push error (non-network)", { error: String(err?.message || err) });
    }
  }
}
