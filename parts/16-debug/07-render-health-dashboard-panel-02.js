/* PART of index.html. */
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
          <div class="tracker-summary-sub">${snap.warnCount} warnings (last 50 log lines)</div>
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
