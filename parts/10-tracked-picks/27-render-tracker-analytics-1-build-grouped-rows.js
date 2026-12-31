/* PART of index.html. Inside renderTrackerAnalytics, piece 1 of 3. */
 
function renderTrackerAnalytics() {
  try { ihRenderTrackerSummaryHeader(); } catch (_eHdr2) {}
   
  const panel = document.getElementById("trackerAnalyticsPanel");
  if (!panel) return;
  const currentView = g_trackerModalView;
   
  if (currentView === "picks") {
    syncTrackerModalView();
    panel.classList.add("tracker-hidden");
    panel.style.display = "none";
    panel.innerHTML = "";
    g_lastRenderedTrackerView = currentView;
    return;
  }
   
  if (currentView === "configs") {
    renderConfigsPanel();
    syncTrackerModalView();
    panel.classList.remove("tracker-hidden");
    panel.style.display = "block";
    g_lastRenderedTrackerView = currentView;
    return;
  }
   
  if (currentView === "health") {
    renderHealthDashboardPanel();
    syncTrackerModalView();
    panel.classList.remove("tracker-hidden");
    panel.style.display = "block";
    g_lastRenderedTrackerView = currentView;
    return;
  }
   
if (g_lastRenderedTrackerVersion === ihReportViewKey(currentView) && g_lastRenderedTrackerView === currentView) {
    syncTrackerModalView();
    panel.classList.remove("tracker-hidden");
    panel.style.display = "block";
    return;
  }
g_lastRenderedTrackerVersion = null;
const allReportPicks = getAllTrackedPicksForReport().map((p) => ensureTrackedPickKeys(p));
   
  const currentVersionSettledPicks = getLearningTrackedPicks()
    .map((p) => ensureTrackedPickKeys(p))
    .filter((p) => ["win", "loss", "push"].includes(String(p.resultStatus || "").toLowerCase()));
   
  const fallbackSettledPicks = allReportPicks.filter((p) =>
    ["win", "loss", "push"].includes(String(p.resultStatus || "").toLowerCase()),
  );
  const useFallbackReport = !currentVersionSettledPicks.length && fallbackSettledPicks.length > 0;
   
  const derived = useFallbackReport
    ? buildTrackerDerivedStateFromPicks(allReportPicks)
    : rebuildTrackerDerivedState();
  const learningPicks = useFallbackReport ? fallbackSettledPicks : currentVersionSettledPicks;
  const versionStates = buildTrackerVersionStates();
  const currentVersion = getCurrentModelVersion();
  const priorVersions = Object.keys(versionStates).filter((v) => v !== currentVersion);
  const settled = learningPicks.filter((p) => ["win", "loss"].includes(String(p.resultStatus || "").toLowerCase())).length;
   
  const trackerMin = 20;
   
  const activeCount = Array.isArray(g_trackerState?.activePicks)
    ? g_trackerState.activePicks.length
    : 0;
   
  function marketLabel(key) {
     
    const map = {
      ft: "FT Total",
      p1: "Period 1 Total",
      handicap: "FT Handicap",
      team_a: "Team A Total",
      team_b: "Team B Total",
    };
    return map[String(key || "")] || String(key || "Other");
  }
   
  function formatPct(value) {
    return ihStrictFinite(value) ? `${Number(value).toFixed(1)}%` : "NaN";
  }
   
  function buildRecord(items = []) {
    const { netWins, ...rec } = ihTrackerRecord(items);
    void netWins;
    return rec;
  }
   
  function buildGroupedRows(
    items = [],
    keyFn = () => "other",
    labelFn = (key) => key,
    minSettled = 1,
  ) {
    const map = new Map();
     
