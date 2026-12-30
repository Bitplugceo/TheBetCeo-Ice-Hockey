/* PART of index.html. Inside renderTrackerAnalytics, piece 3 of 3. */
   
  if (currentView === "report") {
     
    panel.innerHTML = `
      <div class="tracker-analytics-shell">
        <div class="tracker-analytics-topbar">
          <div class="tracker-analytics-heading">
            <div class="tracker-analytics-kicker">Engine report</div>
            <div class="tracker-analytics-title">Tracked results and learning</div>
            <div class="tracker-analytics-subtitle">Pick record, feedback, and post-checkpoint suggestions live here.</div>
          </div>
        </div>
        ${reportBodyHtml}
      </div>
    `;
  }   else if (currentView === "debug") {
     
    const engineLines = AppState.debug.engineLog
      .map((line) => `<li class="${getDebugSeverityClass(line)}">${safeText(line)}</li>`)
      .join("");
     
    const trackerLines = AppState.debug.trackerLog
      .map((line) => `<li class="${getDebugSeverityClass(line)}">${safeText(line)}</li>`)
      .join("");
     
    panel.innerHTML = `
      <div class="tracker-analytics-shell">
        <div class="tracker-analytics-topbar">
          <div class="tracker-analytics-heading">
            <div class="tracker-analytics-kicker">System Logs</div>
            <div class="tracker-analytics-title">Diagnostic Stream</div>
            <div class="tracker-analytics-subtitle">Live engine execution data and network sync events.</div>
          </div>
        </div>
        <div class="tracker-analytics-card">
          <div class="tracker-analytics-card-head"><div class="tracker-analytics-card-title">⚙️ Engine Activity</div></div>
          <div class="tracker-analytics-card-body">
            <ul class="tracker-debug-log">${engineLines || '<li class="note">No engine logs currently in memory.</li>'}</ul>
          </div>
        </div>
        <div class="tracker-analytics-card">
          <div class="tracker-analytics-card-head"><div class="tracker-analytics-card-title">📡 Network & Tracker</div></div>
          <div class="tracker-analytics-card-body">
            <ul class="tracker-debug-log">${trackerLines || '<li class="note">No tracker logs currently in memory.</li>'}</ul>
          </div>
        </div>
      </div>
    `;
  } else {
panel.innerHTML = "";
}
g_lastRenderedTrackerVersion = ihReportViewKey(currentView);
g_lastRenderedTrackerView = currentView;
  updateTrackerInsightsButton();
}
