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
     
