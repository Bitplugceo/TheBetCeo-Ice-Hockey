/* PART of index.html. */
async function _flushTrackerSaveUnsafe() {
  if (isTrackerStateMeaningfullyEmpty(AppState.tracker.state) && !ihTk3ReadDeleteQueue().length) return;
   
  try {
    await saveTrackerStateToLocal();
  } catch (localErr) {
     
    trackerDebug("flush save: local write failed — still pushing to server", {
      error: String(localErr?.message || localErr),
    });

  }
   
  try {
    const snapshot = JSON.parse(JSON.stringify(AppState.tracker.state));
    const pushed = await pushTrackerStateToServer(snapshot);
     
    if (pushed && pushed.ok && pushed.state) {
       
      const merged = mergeTrackerStates(AppState.tracker.state, pushed.state);
      AppState.tracker.state = normalizeTrackerState(merged); /* the cleaned list is the one that is kept */
      try { rebuildTrackerStats(); } catch (_rb) {}
      await saveTrackerStateToLocal().catch(() => {});
    }
  } catch (err) {
    const errMsg = String(err?.message || err).toLowerCase();
     
    if (!errMsg.includes("load failed") && !errMsg.includes("networkerror")) {
      trackerDebug("flush save push error (non-network)", { error: String(err?.message || err) });
    }
  }
}
