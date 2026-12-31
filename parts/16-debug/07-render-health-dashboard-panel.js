/* PART of index.html. */
 
let g_lastRenderedTrackerView = null;

 
 
function getEngineHealthSnapshot() {
  const league = document.getElementById("leagueSelect")?.value || "";
  const modelHealth = league ? checkModelHealth(league) : null;
  let calibration = null;
   
  try {
    calibration = JSON.parse(localStorage.getItem("IH_CALIBRATION_METRICS") || "null");
  } catch (e) {
     
    engineDebug(
      "getEngineHealthSnapshot failed to read calibration metrics: " + (e?.message || String(e)),
      { error: e
});
}
const dated = o => !!o && typeof o === "object" && Number.isFinite(new Date(o.ts).getTime()) && o.ts != null;
if (!(dated(calibration) && ihStrictFinite(calibration.brierScore) && ihStrictFinite(calibration.ece) && Number.isInteger(calibration.n) && calibration.n >= 0)) calibration = null;
const recentDebugLines = (g_engineDebugLog || []).slice(0, 100);
  const errorCount = recentDebugLines.filter((line) => getDebugSeverity(line) === "error").length;
  const warnCount = recentDebugLines.filter((line) => getDebugSeverity(line) === "warn").length;
  let storageBytes = 0;
   
  try {
     
    Object.keys(localStorage).forEach((k) => {
      storageBytes += k.length + (localStorage.getItem(k) || "").length;
    });
  } catch (e) {
     
    engineDebug("getEngineHealthSnapshot failed to measure storage: " + (e?.message || String(e)), {
      error: e,
    });
  }
  const active = Array.isArray(g_trackerState?.activePicks) ? g_trackerState.activePicks.length : 0;
   
  const archived = Array.isArray(g_trackerState?.archivedPicks)
    ? g_trackerState.archivedPicks.length
    : 0;
  const settled = Number(g_trackerState?.stats?.settled || 0);
  const wins = Number(g_trackerState?.stats?.wins || 0);
  const losses = Number(g_trackerState?.stats?.losses || 0);
  let lastRetrain = null;
   
  try {
    lastRetrain = JSON.parse(localStorage.getItem("IH_RETRAIN_CHECKPOINT") || "null");
  } catch (e) {
     
    engineDebug(
      "getEngineHealthSnapshot failed to read retrain checkpoint: " + (e?.message || String(e)),
      { error: e },
    );
  }
  if (!(dated(lastRetrain) && Number.isInteger(lastRetrain.settledCount) && lastRetrain.settledCount >= 0)) lastRetrain = null;
   
  return {
    league,
    modelHealth,
    calibration,
    errorCount,
    warnCount,
    saveFailureCount: AppState.ui.saveFailureCount || 0,
    storageBytes: storageBytes * 2, /* two bytes for each sign; the limit is about 10 MB */
    activeCount: active,
    archivedCount: archived,
    settled,
    wins,
    losses,
    lastRetrain,
  };
}

 
 
