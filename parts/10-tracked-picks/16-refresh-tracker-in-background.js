/* PART of index.html. */
 

window.primeTrackerStateForRun = async function primeTrackerStateForRun() {
  let localState = await loadTrackerStateFromLocal();
  if (window.ihBreath) await window.ihBreath();
   
   
  try {
    const _liveNow = AppState.tracker.state;
     
    if (localState && _liveNow && !isTrackerStateMeaningfullyEmpty(_liveNow)) {
      /* Design: joining and taking over are two pieces of work. A pick that was saved, settled or deleted between them is joined again, so it can not get lost. */
      const _disk = localState, _look = ihTrackerLook().look;
      localState = mergeTrackerStates(_liveNow, _disk);
      if (window.ihBreath) await window.ihBreath();
      if (AppState.tracker.state !== _liveNow || ihTrackerLook().look !== _look) localState = mergeTrackerStates(AppState.tracker.state, _disk);
    }   else if (!localState && _liveNow && !isTrackerStateMeaningfullyEmpty(_liveNow)) {
      localState = _liveNow;
    }
  } catch (_pm) {
    engineDebug("primeTrackerStateForRun: live/disk merge failed", { error: _pm?.message || String(_pm) });
  }
   
  if (localState) {
    normalizeTrackerState(localState);
  }   else {
    g_trackerState = createEmptyTrackerState();
    rebuildTrackerDerivedState();
  }
  renderTrackedPicks();
  await hydrateTrackedPicks(true);
  g_trackerSaveFailureCount = 0;
}
 
function clearTrackerFollowupRefresh() {
   
  if (g_trackerFollowupTimer) {
    clearTimeout(g_trackerFollowupTimer);
    g_trackerFollowupTimer = null;
  }
}
 
function queueTrackerFollowupRefresh(delayMs = 1200) {
  clearTrackerFollowupRefresh();
   
  g_trackerFollowupTimer = setTimeout(() => {
    g_trackerFollowupTimer = null;
    throttledRefreshBackground(true);
  }, delayMs);
}

 
 
function throttledRefreshBackground(force = false) {
  const now = Date.now();
  if (!force && now - _lastBackgroundSync < BACKGROUND_SYNC_THROTTLE_MS) return;
  _lastBackgroundSync = now;
  refreshTrackerInBackground(force);
}

 
 
async function refreshTrackerInBackground(forceHydrate = false) {
   
  if (g_trackerDeleteInFlight || g_manualSettleInFlight) {
    queueTrackerFollowupRefresh(400);
    return;
  }
   

  if (g_refreshTrackedPicksInFlight && Date.now() - (window.__ihRefreshStartedAt || 0) > 300000) g_refreshTrackedPicksInFlight = false;
  if (g_refreshTrackedPicksInFlight || window.__engineRunInProgress) {
    if (forceHydrate) queueTrackerFollowupRefresh(2000);
    return;
  }
  g_refreshTrackedPicksInFlight = true;
  window.__ihRefreshStartedAt = Date.now();
  const _ihRunId = (window.__ihRefreshRunId = (window.__ihRefreshRunId || 0) + 1);
  const _late = []; /* work that took too long but still runs: the next refresh waits for it (5 minutes at most) */
  const _ihLimit = (p, ms) => { let done = false; const q = Promise.resolve(p).finally(() => { done = true; }); return Promise.race([q, new Promise((r) => setTimeout(r, ms))]).then((v) => { if (!done) _late.push(q.catch(() => {})); return v; }); };
   
  try {
     
    try { await _ihLimit(hydrateTrackedPicks(forceHydrate), 25000); } catch (_hy) { console.error("[IH Engine] hydrate failed; settling from local state", _hy); }
    const _settled = refreshTrackedPickResults();
    if (!g_ihHydrateGood) TableView.answered(false); else TableView.answeredAfter(true, _settled);
    await _ihLimit(_settled, 90000);
     
    const _activeEids = new Set(
      (g_trackerState.activePicks || [])
        .filter(
          (p) => String(p?.resultStatus || "pending").toLowerCase() === "pending" && p?.eventId,
        )
        .map((p) => p.eventId),
    );
     
    [...g_liveGameStatus.keys()].forEach((eid) => {
      if (!_activeEids.has(eid)) g_liveGameStatus.delete(eid);
    });
    try { await _ihLimit(forceTrackerSaveNow(), 30000); } catch (_sv) { console.error("[IH Engine] tracker save failed", _sv); }
    engineDebug("Watchdog: Settle/Sync cycle complete.", "engine");
    scheduleLiveClockPoll();
    renderTrackedPicks();
  } catch (err) {
    console.error("[IH Engine] refresh failed", err);
  } finally {
    const free = () => { if (_ihRunId === window.__ihRefreshRunId) g_refreshTrackedPicksInFlight = false; };
    if (_late.length) Promise.all(_late).then(free); else free();
  }
}

 
 
let _liveClockPollTimer = null;
