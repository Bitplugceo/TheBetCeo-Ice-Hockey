/* PART of index.html. */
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
 
