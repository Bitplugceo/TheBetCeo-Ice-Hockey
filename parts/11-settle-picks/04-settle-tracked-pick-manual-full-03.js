/* PART of index.html. */
async function applyManualSettlementToTrackedPick(signature, resultStatus, extras) {
  const normalizedStatus = String(resultStatus || "").toLowerCase();
  if (!signature || !["win", "loss", "push", "pending"].includes(normalizedStatus)) return false;
  const nowIso = new Date().toISOString();
  const extraScore = extras && extras.actualScore != null ? String(extras.actualScore).trim() : "";
   
  let touchedPick = typeof findTrackedPickBySignature === "function"
    ? findTrackedPickBySignature(signature)
    : null;
   
  const matchesSig = (p) => {
    if (!p) return false;
    if (touchedPick && p === touchedPick) return true;
    return collectTrackedPickKeys(p).includes(String(signature));
  };
   
  const active = (AppState.tracker.state.activePicks || []).filter((p) => {
     
    if (matchesSig(p)) {
      touchedPick = touchedPick || p;
      return false;
    }
    return true;
  });
   
  const archived = (AppState.tracker.state.archivedPicks || []).filter((p) => {
     
    if (matchesSig(p)) {
      touchedPick = touchedPick || p;
      return false;
    }
    return true;
  });
   
  if (!touchedPick) {
    alert("This pick is no longer in your list (deleted, perhaps on another phone). Nothing was saved.");
    trackerDebug("manual settle apply missed pick", { signature, result: normalizedStatus });
    return false;
  }
  /* looked at first: a refused settling changes nothing in the pick */
  if (normalizedStatus !== "pending") { const seen = ihValidateManualSettlementScore({ ...touchedPick, actualScore: extraScore || touchedPick.actualScore }, normalizedStatus, extraScore || touchedPick.actualScore); if (!seen.ok) { alert(seen.message); return false; } }
  if (extras && extras.closing && typeof extras.closing === "object") Object.assign(touchedPick, extras.closing);
  if (extraScore && /^(?:ft|team_a|team_b)$/i.test(String(touchedPick.marketKey || ""))) touchedPick.actualScoreBasis = "regulation";
  if (extraScore) {
    touchedPick.actualScore = extraScore;
    /* Design: a score typed by hand also goes into the saved game score, or the learner keeps counting the old one. */
    const _pair = /^(\d+)\s*[-–:]\s*(\d+)$/.exec(extraScore), _pmk = String(touchedPick.marketKey || "").toLowerCase();
    if (_pair && touchedPick.gameScore) {
      const _a = Number(_pair[1]), _b = Number(_pair[2]);
      if (/^(?:ft|team_[ab])$/.test(_pmk)) touchedPick.gameScore = { ...touchedPick.gameScore, regA: _a, regB: _b };
      else if (/^(?:winner|handicap)$/.test(_pmk)) touchedPick.gameScore = { ...touchedPick.gameScore, a: _a, b: _b };
    }
  }
   
  if (
    (normalizedStatus === "win" || normalizedStatus === "loss") &&
    !String(touchedPick.actualScore || "").trim()
  ) {
     
    trackerDebug("manual settle refused — score missing", {
      signature,
      result: normalizedStatus,
      market: touchedPick.marketKey,
    });
    return false;
  }
   
  const updatedPick = ensureTrackedPickKeys({
    ...touchedPick,
    resultStatus: normalizedStatus,

    engineResultStatus: touchedPick.engineResultStatus || "pending",
    settledAt: normalizedStatus === "pending" ? null : nowIso,
    updatedAt: nowIso,
    settlementSource: normalizedStatus === "pending" ? null : "manual",
    manualSettlement: normalizedStatus !== "pending",
    manualSettledAt: normalizedStatus === "pending" ? null : nowIso,
    manualReopenedAt: normalizedStatus === "pending" ? nowIso : null,
    settledVersion:
      normalizedStatus === "pending" ? null : ENGINE_MODEL_VERSION,
...normalizedStatus === "pending" ? { actualScore: "", gameScore: null } : {}
});
active.unshift(updatedPick);
  AppState.tracker.state.activePicks = ihKeepActive(active);
  AppState.tracker.state.archivedPicks = archived.slice(0, TRACKER_ARCHIVED_LIMIT);
  AppState.tracker.state.updatedAt = nowIso;
  archiveExpiredTrackedPicks();
   
  const reconciled = reconcileTrackerBucketConflicts(
    AppState.tracker.state.activePicks,
    AppState.tracker.state.archivedPicks,
  );
  AppState.tracker.state.activePicks = reconciled.activePicks;
  AppState.tracker.state.archivedPicks = reconciled.archivedPicks;
   
  rebuildTrackerStats();

  renderTrackedPicks();
   
