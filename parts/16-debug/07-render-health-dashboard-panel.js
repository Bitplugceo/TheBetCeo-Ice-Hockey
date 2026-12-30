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

 
 
function renderHealthDashboardPanel() {
  const panel = document.getElementById("trackerAnalyticsPanel");
  if (!panel) return;
  syncTrackerModalView();
  panel.classList.remove("tracker-hidden");
  panel.style.display = "block";
  const snap = getEngineHealthSnapshot();
  const formatPctLocal = (v) => (ihStrictFinite(v) ? `${(v * 100).toFixed(1)}%` : "NaN");
  const kb = (snap.storageBytes / 1024).toFixed(1);
  let overallStatus = "unknown";
  let overallGood = false;
   
  if (g_ihTrackerSyncError || snap.saveFailureCount > 0) {
    overallStatus = "sync problem";
  }   else if (snap.modelHealth && (snap.modelHealth.status === "degrading" || !(snap.errorCount > 0))) {
    overallStatus = snap.modelHealth.status;
    overallGood = overallStatus !== "degrading";
  }   else if (snap.errorCount > 0) {
    overallStatus = "errors detected";
    overallGood = false;
  }   else {
    overallStatus = "nominal";
    overallGood = true;
  }
   
  const html = `
    <div class="tracker-analytics-shell">
      <div class="tracker-analytics-topbar">
        <div class="tracker-analytics-heading">
          <div class="tracker-analytics-kicker">Engine Health</div>
          <div class="tracker-analytics-title">Check Engine Light</div>
          <div class="tracker-analytics-subtitle">Live diagnostics for the current league and overall tracker state. This is a system-status view, not a prediction-quality guarantee — pair it with the Engine Report.</div>
        </div>
      </div>
      <div class="tracker-summary-strip">
        <div class="tracker-summary-cell ${overallGood ? "primary" : ""}">
          <div class="tracker-summary-label">Overall Status</div>
          <div class="tracker-summary-value">${safeText(String(overallStatus).toUpperCase())}</div>
          <div class="tracker-summary-sub">${snap.league ? safeText(String(ihLeagueDisplayName(snap.league)).toUpperCase()) : "No league selected"}</div>
        </div>
        <div class="tracker-summary-cell">
          <div class="tracker-summary-label">Recent Errors</div>
          <div class="tracker-summary-value">${snap.errorCount}</div>
          <div class="tracker-summary-sub">${snap.warnCount} warnings (last 100 log lines)</div>
        </div>
        <div class="tracker-summary-cell">
          <div class="tracker-summary-label">Storage Used</div>
          <div class="tracker-summary-value">${kb} KB</div>
          <div class="tracker-summary-sub">localStorage footprint</div>
        </div>
        <div class="tracker-summary-cell">
          <div class="tracker-summary-label">Save Failures</div>
          <div class="tracker-summary-value">${snap.saveFailureCount}</div>
          <div class="tracker-summary-sub">Consecutive tracker save errors</div>
        </div>
      </div>
      <div class="tracker-analytics-section">
        <div class="tracker-analytics-section-head">
          <div class="tracker-analytics-section-title">Recent Win Rate Drift</div>
          <div class="tracker-analytics-section-meta">${snap.league ? safeText(String(ihLeagueDisplayName(snap.league)).toUpperCase()) : "NaN"}</div>
        </div>
        <div class="tracker-analytics-section-body">
          ${
            snap.modelHealth
              ? `
            <div class="tracker-mini-stat-grid">
              <div class="tracker-mini-stat">
                <div class="name">All-Time Win Rate</div>
                <div class="value">${formatPctLocal(snap.modelHealth.allWinRate)}</div>
                <div class="sub">${snap.modelHealth.n} settled games (${snap.modelHealth.pickCount} picks)</div>
              </div>
              <div class="tracker-mini-stat">
                <div class="name">Last ${snap.modelHealth.recentWindow} Games Win Rate</div>
                <div class="value">${formatPctLocal(snap.modelHealth.recentWinRate)}</div>
                <div class="sub">Drift: ${snap.modelHealth.drift >= 0 ? "+" : ""}${(snap.modelHealth.drift * 100).toFixed(1)} pts</div>
              </div>
            </div>
          `
              : `<div class="tracker-empty-note">Select a league with 23+ settled games to see drift status.</div>`
          }
        </div>
      </div>
      <div class="tracker-analytics-section">
        <div class="tracker-analytics-section-head">
          <div class="tracker-analytics-section-title">Calibration Status</div>
          <div class="tracker-analytics-section-meta">${snap.calibration ? safeText(new Date(snap.calibration.ts).toLocaleDateString()) : "Not yet available"}</div>
        </div>
        <div class="tracker-analytics-section-body">
          ${
            snap.calibration
              ? `
            <div class="tracker-mini-stat-grid">
              <div class="tracker-mini-stat">
                <div class="name">Brier Score</div>
                <div class="value">${Number(snap.calibration.brierScore).toFixed(4)}</div>
                <div class="sub">Lower is better (0 = perfect)</div>
              </div>
              <div class="tracker-mini-stat">
                <div class="name">Calibration Error (ECE)</div>
                <div class="value">${Number(snap.calibration.ece).toFixed(4)}</div>
                <div class="sub">Based on ${snap.calibration.n} recent picks</div>
              </div>
            </div>
          `
              : `<div class="tracker-empty-note">Needs 20+ settled picks with recorded win probabilities before calibration metrics appear.</div>`
          }
        </div>
      </div>
      <div class="tracker-analytics-section">
        <div class="tracker-analytics-section-head">
          <div class="tracker-analytics-section-title">Tracker Volume</div>
          <div class="tracker-analytics-section-meta">All leagues combined</div>
        </div>
        <div class="tracker-analytics-section-body">
          <div class="tracker-mini-stat-grid">
            <div class="tracker-mini-stat">
              <div class="name">Active Picks</div>
              <div class="value">${snap.activeCount}</div>
              <div class="sub">${snap.archivedCount} archived</div>
            </div>
            <div class="tracker-mini-stat">
              <div class="name">Settled</div>
              <div class="value">${snap.settled}</div>
              <div class="sub">${snap.wins}W / ${snap.losses}L</div>
            </div>
          </div>
        </div>
      </div>
      ${ihPersistSectionHtml()}
      <div class="tracker-analytics-section">
        <div class="tracker-analytics-section-head">
          <div class="tracker-analytics-section-title">Last Retraining Pass</div>
          <div class="tracker-analytics-section-meta">${snap.lastRetrain ? safeText(ihFmt12DateTime(snap.lastRetrain.ts)) : "Never run"}</div>
        </div>
        <div class="tracker-analytics-section-body">
          ${snap.lastRetrain ? `<div class="tracker-empty-note">Ran after ${snap.lastRetrain.settledCount} total settled picks. Fires automatically every 25 new settled picks.</div>` : `<div class="tracker-empty-note">Retraining pipeline has not run yet — needs 25+ settled picks.</div>`}
        </div>
      </div>
    </div>
  `;
  panel.innerHTML = html;
  updateTrackerInsightsButton();
}
 

let g_ihTrackerSyncError = null;
 
function ihSetTrackerSyncError(msg) {
  g_ihTrackerSyncError = msg ? { msg: String(msg), at: new Date().toISOString() } : null;
   
  if (!msg) {
    g_ihSyncRetryNeeded = false;
    g_ihSyncRetryAttempt = 0;
    if (g_ihSyncRetryTimer) { clearTimeout(g_ihSyncRetryTimer); g_ihSyncRetryTimer = null; }
  }
  try { ihRenderTrackerSummaryHeader(); } catch (_e) {}
}

 
 

var g_ihSyncRetryNeeded = false;
 
var g_ihSyncRetryAttempt = 0;
 
var g_ihSyncRetryTimer = null;

 
 
function ihScheduleSyncRetry() {
  g_ihSyncRetryNeeded = true;
  if (g_ihSyncRetryTimer) return;
  const steps = [5000, 15000, 30000, 60000, 120000, 300000];
  const wait = steps[Math.min(g_ihSyncRetryAttempt, steps.length - 1)];
  g_ihSyncRetryAttempt++;
   
  g_ihSyncRetryTimer = setTimeout(() => {
    g_ihSyncRetryTimer = null;
    if (!g_ihSyncRetryNeeded && !g_ihTrackerSyncError) return;
    if (typeof document !== "undefined" && document.hidden) {
g_ihSyncRetryAttempt = Math.max(0, g_ihSyncRetryAttempt - 1);
ihScheduleSyncRetry(); return; }
    Promise.resolve(flushTrackerSave()).catch(() => {});
  }, wait);
}
