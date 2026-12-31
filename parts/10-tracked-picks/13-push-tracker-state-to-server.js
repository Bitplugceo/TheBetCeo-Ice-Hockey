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
 
