/* PART of index.html. */
 
async function flushTrackerSave() {
  if (g_ihRdSaveHold) { g_ihRdSaveHold.count++; return; }
  const task = g_trackerFlushChain.then(() => _flushTrackerSaveUnsafe());
  g_trackerFlushChain = task.catch(() => {});
  return task;
}

 
 
function scheduleTrackerSave(delayMs = TRACKER_SAVE_DEBOUNCE_MS) {
  if (g_trackerSaveTimer) clearTimeout(g_trackerSaveTimer);
   
  g_trackerSaveTimer = setTimeout(() => {
    g_trackerSaveTimer = null;
    flushTrackerSave();
  }, delayMs);
}

 
 
function getPersistedTrackerCoverageKeys(state = g_trackerState) {
  const keys = new Set();
   
  [...(state?.activePicks || []), ...(state?.archivedPicks || [])].forEach((p) => {
    const k = makeTrackerActiveMergeKey(p) || makeTrackedSignature(p);
    if (k) keys.add(k);
  });
  return keys;
}
 
function repairMissingTrackerCoverage(expectedPicks = []) {
   
  const expected = Array.isArray(expectedPicks)
    ? expectedPicks.filter((p) => p && p.eventId)
    : [];
  if (!expected.length) return { repaired: 0, missing: [], blocked: [] };
  let keys = getPersistedTrackerCoverageKeys(g_trackerState);
   
  const missing = expected.filter((p) => {
    const k = makeTrackerActiveMergeKey(p) || makeTrackedSignature(p);
    return k && !keys.has(k);
  });
  if (!missing.length) return { repaired: 0, missing: [], blocked: [] };
   
  const deleted = Array.isArray(g_trackerState?.deletedSignatures)
    ? g_trackerState.deletedSignatures
    : [];
  const blocked = [];
  const repairable = [];
   
  missing.forEach((raw) => {
    const p = ensureTrackedPickKeys(raw);
     
    if (isPickDeleted(p, deleted)) {
      blocked.push(p);
      return;
    }
    repairable.push(p);
  });
   
  if (repairable.length) {
    const active = Array.isArray(g_trackerState.activePicks) ? g_trackerState.activePicks.slice() : [];
    const archived = Array.isArray(g_trackerState.archivedPicks) ? g_trackerState.archivedPicks.slice() : [];
     
    const activeByKey = new Map(
      active.map((p) => [makeTrackerActiveMergeKey(p) || makeTrackedSignature(p), p]),
    );
     
    const archivedByKey = new Map(
      archived.map((p) => [makeTrackerActiveMergeKey(p) || makeTrackedSignature(p), p]),
    );
     
    repairable.forEach((p) => {
      const key = makeTrackerActiveMergeKey(p) || makeTrackedSignature(p);
      if (!key || activeByKey.has(key) || archivedByKey.has(key)) return;
      active.unshift(p);
      activeByKey.set(key, p);
    });
     
    const protectedKeys = new Set(
      repairable
        .map((p) => makeTrackerActiveMergeKey(p) || makeTrackedSignature(p))
        .filter(Boolean),
    );
     
    active.sort((a, b) => {
      const ak = makeTrackerActiveMergeKey(a) || makeTrackedSignature(a);
      const bk = makeTrackerActiveMergeKey(b) || makeTrackedSignature(b);
      const ap = protectedKeys.has(ak) ? 1 : 0;
      const bp = protectedKeys.has(bk) ? 1 : 0;
      if (ap !== bp) return bp - ap;
      return getTrackerPickStamp(b) - getTrackerPickStamp(a);
    });
    g_trackerState.activePicks = ihKeepActive(active);
    g_trackerState.archivedPicks = archived.slice(0, TRACKER_ARCHIVED_LIMIT);
    g_trackerState.updatedAt = new Date().toISOString();
    rebuildTrackerStats();
    keys = getPersistedTrackerCoverageKeys(g_trackerState);
  }
   
  const stillMissing = expected.filter((p) => {
    const k = makeTrackerActiveMergeKey(p) || makeTrackedSignature(p);
    return k && !keys.has(k);
  });
   
  engineDebug("tracker persistence coverage repair", {
    expected: expected.length,
    repaired: missing.length - stillMissing.length,
    persisted: expected.length - stillMissing.length,
    missing: stillMissing.map((p) => makeTrackerActiveMergeKey(p) || makeTrackedSignature(p)),
    blockedByDeletion: blocked.map((p) => makeTrackerActiveMergeKey(p) || makeTrackedSignature(p)),
  });
   
  return {
    repaired: missing.length - stillMissing.length,
    missing: stillMissing,
    blocked,
  };
}

 
 
var g_ihRdSaveHold = null;

 
 
async function forceTrackerSaveNow(coveragePicks = []) {
   
  if (g_ihRdSaveHold) {
    g_ihRdSaveHold.count++;
    if (Array.isArray(coveragePicks) && coveragePicks.length) g_ihRdSaveHold.picks.push(...coveragePicks);
    return;
  }
  clearTrackerFollowupRefresh();
   
  if (g_trackerSaveTimer) {
    clearTimeout(g_trackerSaveTimer);
    g_trackerSaveTimer = null;
  }
  AppState.tracker.state.updatedAt = new Date().toISOString();
  /* Design: when the phone cannot save, the server still gets the picks (flushTrackerSave below); the caller is told at the end. */
  let localErr = null;
  try { await saveTrackerStateToLocal(); } catch (err) { localErr = err; }
  g_trackerSaveVersion = Math.max(g_trackerSaveVersion + 1, g_trackerPersistedVersion + 1);
   
  try {
    await flushTrackerSave();
  } catch (err) {
    console.error("[IH Engine] forceTrackerSaveNow failed", err);
  }
  if (localErr) throw localErr;
   
  if (Array.isArray(coveragePicks) && coveragePicks.length) {
    const coverage = repairMissingTrackerCoverage(coveragePicks);
     
    if (coverage.repaired > 0) {
       
      try {
        await saveTrackerStateToLocal();
        await flushTrackerSave();
      } catch (err) {
         
        engineDebug("tracker coverage repair save failed", {
          error: err?.message || String(err),
          repaired: coverage.repaired,
        });
      }
    }
  }
}
 
function withTrackerCacheBust(url) {
   
  try {
    const u = new URL(url, window.location.href);
    u.searchParams.set("_build", APP_BUILD_VERSION);
    u.searchParams.set("_ts", String(Date.now()));
    return u.toString();
  } catch (err) {
    const joiner = String(url).includes("?") ? "&" : "?";
     
    return (
      String(url) +
      joiner +
      "_build=" +
      encodeURIComponent(APP_BUILD_VERSION) +
      "&_ts=" +
      Date.now()
    );
  }
}

 
 
async function fetchTrackerJson(url, options = {}, timeoutMs = TRACKER_NETWORK_TIMEOUT_MS) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  const method = String(options?.method || "GET").toUpperCase();
  const joiner = url.includes("?") ? "&" : "?";
  let finalUrl = url + `${joiner}user=${encodeURIComponent(getTrackerUserKey())}`;
   
  if (method === "GET") {
    finalUrl = withTrackerCacheBust(finalUrl);
  }
   
  try {
    let res;
     
    try {
       
      res = await fetch(finalUrl, {
        ...options,
        cache: "no-store",
        signal: ctrl.signal,
      });
    } catch (fetchErr) {
       
      if (fetchErr.name === "DataCloneError" || String(fetchErr).includes("clone")) {
         
        res = await fetch(finalUrl, {
          ...options,
          cache: "no-store",
        });
      }   else {
        throw fetchErr;
      }
    }
    const text = await res.text();
    let data = null;
     
    try {
      data = text ? JSON.parse(text) : null;
    } catch (err) {
      if (res.ok) throw new Error("Tracker returned invalid JSON");
    }
    return { res, data };
  } finally {
    clearTimeout(timer);
  }
}
