/* PART of index.html. */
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
