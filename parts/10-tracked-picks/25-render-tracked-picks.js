/* PART of index.html. */
function renderTrackedPicks() {
  try { ihOnePick.changed(); ihOnePick.fresh(); } catch (_op) {}

  try {
    if (typeof archiveExpiredTrackedPicks === "function") archiveExpiredTrackedPicks();
  } catch (_archErr) {
    engineDebug("renderTrackedPicks: archive sweep failed", { error: _archErr?.message || String(_archErr) });
  }
  const summaryEl = document.getElementById("trackerSummary");
  const marketSummaryEl = document.getElementById("trackerMarketSummary");
  const emptyEl = document.getElementById("trackerEmpty");
  const wrapEl = document.getElementById("trackedPicksWrap");
  const bodyEl = document.getElementById("trackedPicksBody");
  if (!summaryEl || !emptyEl || !wrapEl || !bodyEl) return;
  try { if (typeof ihRenderWaitingGames === "function") ihRenderWaitingGames(); } catch (_wgE) {}
   
  const active = (Array.isArray(AppState.tracker.state.activePicks)
    ? AppState.tracker.state.activePicks
    : []).filter((p) => isRetainedMarketKey(p?.marketKey));
   
  const archived = (Array.isArray(AppState.tracker.state.archivedPicks)
    ? AppState.tracker.state.archivedPicks
    : []).filter((p) => isRetainedMarketKey(p?.marketKey));
   
  




  const _recentArchivedSettled = archived.filter((p) => {
    if (!p) return false;
    const st = String(p.resultStatus || "").toLowerCase();
    return (st === "win" || st === "loss" || st === "push") && isTrackedPickVisibleOnPage(p);
  });
  const allPicks = [...active, ..._recentArchivedSettled];
  const uniquePicksMap = new Map();
   
  allPicks.forEach((p) => {
    const sig = (typeof makeTrackerActiveMergeKey === "function" && makeTrackerActiveMergeKey(ensureTrackedPickKeys(p))) || makeTrackedSignature(p);
     
    if (
      !uniquePicksMap.has(sig) ||
      getTrackedPickTimeMs(p) > getTrackedPickTimeMs(uniquePicksMap.get(sig))
    ) {
      uniquePicksMap.set(sig, p);
    }
  });

  const _phPending = (p) => !ihTrackerPickOutcome(p) && ["", "pending"].includes(String(p?.resultStatus || "").toLowerCase());
  const _phKey = (p) => (typeof makeTrackerActiveMergeKey === "function" && makeTrackerActiveMergeKey(p)) || makeTrackedSignature(p);
  const _phKept = ihTrackerLook(), _phPendKeys = _phKept.keys || (_phKept.keys = new Set(getCanonicalTrackedPicksPool().filter(_phPending).map(_phKey).filter(Boolean)));
  const _phLive = new Map();
   
  [...active, ...archived].forEach((p) => {
    if (!p) return;
    const k = _phKey(ensureTrackedPickKeys(p));
    if (!k || !_phPendKeys.has(k)) return;
    const cur = _phLive.get(k);
    if (!cur || (!_phPending(cur) && _phPending(p))) _phLive.set(k, p);
  });
  /* Design (owner's order of 23 Dec 2026): a pick that turned to NO PLAY leaves the table at once. It stays saved until its game starts, so it is back when its line is playable again. */
  const _phPendingRows = [..._phLive.values()].filter((p) => p.nowOff !== true && TableView.onPage(safeParseDate(p.eventDate) || safeParseDate(p.createdAt)));
   
  const visiblePicks = [
    ..._phPendingRows,
    ...Array.from(uniquePicksMap.values())
      .filter((p) => !_phPending(p))
      .filter(isTrackedPickVisibleOnPage)
      .filter((p) => p && (p.marketKey === "winner" || getAllowedMarketsForLeague(p.league).has(p.marketKey)))];
  window.__trackerRenderLimit = Math.max(window.__trackerRenderLimit || 50, _phPendingRows.length + 10);
   
  const _shownPicks = ihSortTrackedPicksByStatusAndStartTime(ihSameBetDedupe(visiblePicks).filter(ihTrkSrcOk));
  const displayPicks = _shownPicks.slice(0, window.__trackerRenderLimit);
  if (!_phKept.stats || _phKept.stats !== AppState.tracker.state.stats) { rebuildTrackerStats(); _phKept.stats = AppState.tracker.state.stats; }
  renderTrackerAnalytics();
  renderTrackerDebugPanel();

  /* the buttons stay when the list is drawn again: a button that has the keyboard keeps it */
  if (!document.getElementById("trackerSummaryCounts") || !document.getElementById("ihAutoFilterBar")) summaryEl.innerHTML = '<span id="trackerSummaryCounts"></span>' + ihSrcFilterHtml();
  else { const fresh = document.createElement("div"); fresh.innerHTML = ihSrcFilterHtml(); fresh.querySelectorAll("[data-ih-src]").forEach((n) => { const o = summaryEl.querySelector('[data-ih-src="' + n.getAttribute("data-ih-src") + '"]'); if (o) { o.style.cssText = n.style.cssText; o.setAttribute("aria-pressed", n.getAttribute("aria-pressed")); } }); }
  ihRenderTrackerSummaryHeader();
   
  
   
  if (marketSummaryEl) {
    marketSummaryEl.innerHTML = "";
    marketSummaryEl.style.display = "none";
  }
   
  const savedCount = Array.isArray(AppState.tracker.state.activePicks)
    ? AppState.tracker.state.activePicks.length
    : 0;
   
  if (!displayPicks.length) {
    emptyEl.style.display = isTrackerPicksView() ? "block" : "none";
     
