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

 
 
