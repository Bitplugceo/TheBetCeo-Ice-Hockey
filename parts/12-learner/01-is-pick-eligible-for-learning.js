/* PART of index.html. */

 
 

 
 

 

 
 
 

 
 

 
 
 

 
 
 
function isPickEligibleForLearning(pick) {
  if (!TRACKER_LEARNING_ENABLED) return false;
  if (!pick) return false;
  const res = String(pick.resultStatus || pick.engineResultStatus || "").toLowerCase();
  if (res !== "win" && res !== "loss" && res !== "push") return false;
  const txt = String(pick.predictionText || pick.pick || "").trim().toUpperCase();
  if (!txt || txt === "NO PLAY" || txt === "NAN" || txt === "—" || txt === "–" || txt === "-") return false;
   
  const parsed =
    typeof parseFinalScore === "function"
      ? parseFinalScore(pick.actualScore)
      : { total: parseFloat(pick.actualScore) };
  const mkt = String(pick.marketKey || "").toLowerCase();
   
  if (mkt === "winner" || mkt === "htft") {
    if (pick.actualScore == null || pick.actualScore === "") return false;
  }   else if (typeof actualForMarket === "function") {
    if (!Number.isFinite(actualForMarket(pick))) return false;
  }   else if (!(parsed && ihStrictFinite(parsed.total))) {
    return false;
  }
   
  const currentVersion = typeof getCurrentModelVersion === "function"
    ? String(getCurrentModelVersion() || "")
    : (typeof ENGINE_MODEL_VERSION !== "undefined" ? String(ENGINE_MODEL_VERSION) : "");
  const pickVersion = String(ihPickModelVersion(pick) || "");
  if (!currentVersion || pickVersion !== currentVersion) return false;
  return true;
}
 
function getLearningTrackedPicks() {
   
  const active = Array.isArray(AppState.tracker.state.activePicks)
    ? AppState.tracker.state.activePicks
    : [];
   
  const archived = Array.isArray(AppState.tracker.state.archivedPicks)
    ? AppState.tracker.state.archivedPicks
    : [];
  const unique = new Map();
   
  [...active, ...archived]
    .map((p) => ensureTrackedPickKeys(p))
    .filter((p) => isPickEligibleForLearning(p))
    .forEach((p) => {
       
      const key =
        (typeof makeTrackerActiveMergeKey === "function" && makeTrackerActiveMergeKey(p)) ||
        makeTrackedSignature(p);
      if (!key) return;
      const existing = unique.get(key);
       
      if (!existing) {
        unique.set(key, p);
        return;
      }
      unique.set(key, resolveTrackedPick(existing, p));
    });
  return [...unique.values()];
}
