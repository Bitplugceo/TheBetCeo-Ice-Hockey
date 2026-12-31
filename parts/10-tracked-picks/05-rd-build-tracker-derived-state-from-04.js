/* PART of index.html. */
function buildTrackerVersionStates() {
  const byVersion = new Map();
   
  getAllTrackedPicksForReport().forEach((pick) => {
    const version = normalizeModelVersion(ihPickModelVersion(pick));
    if (!byVersion.has(version)) byVersion.set(version, []);
    byVersion.get(version).push(pick);
  });
  const out = Object.create(null);
byVersion.forEach((rows, version) => {
    out[version] = buildTrackerDerivedStateFromPicks(rows);
  });
  return out;
}

 
 
let g_lastDerivedUpdatedAt = null;

 
 
function rebuildTrackerDerivedState() {
const rows = (AppState.tracker.state?.activePicks || []).concat(AppState.tracker.state?.archivedPicks || []);
const currentUpdatedAt = (AppState.tracker.state?.updatedAt || "") + "|" + rows.length + "|" + ihTrackerHash53(rows.map(p => p ? (p.pickId || p.id || "") + ":" + (p.resultStatus || "") + ":" + (p.settledAt || "") + ":" + (p.updatedAt || "") : "").join());
if (g_lastDerivedUpdatedAt === currentUpdatedAt && AppState.tracker.derived) {
    return AppState.tracker.derived;
  }
  AppState.tracker.derived = buildTrackerDerivedState();
  g_lastDerivedUpdatedAt = currentUpdatedAt;
  return AppState.tracker.derived;
}
 
let g_trackerHydratePromise = null;
 
let g_trackerServerArchiveStripped = false;  
 
let g_trackerFollowupTimer = null;
 
let g_trackerSaveTimer = null;
