/* PART of index.html. */
 
function loadTrackedPicks() {
   
  return Array.isArray(AppState.tracker.state.activePicks)
    ? AppState.tracker.state.activePicks
    : [];
}
 
function saveTrackedPicks(picksArray) {
  AppState.tracker.state.activePicks = picksArray;
  AppState.tracker.state.updatedAt = new Date().toISOString();
  return saveTrackerStateToLocal();
}
 
async function addTrackedPicks(newPicks) {
   
  if (!Array.isArray(newPicks) || !newPicks.length) {
    renderTrackedPicks();
    return false;
  }
  const current = loadTrackedPicks();
  const archived = Array.isArray(g_trackerState.archivedPicks) ? g_trackerState.archivedPicks : [];
  let changed = false;
   
  newPicks.forEach((raw) => {
    const p = { ...ensureTrackedPickKeys(raw) };
     
    if (p.diagnostics) {
       
      p.godsEyeMemory = {
        netA: p.diagnostics.netA,
        netB: p.diagnostics.netB,
        edgePct: p.edgePct,
        edgePctUnit: p.edgePctUnit || "percent",
        grade: p.confidenceGrade,
        sampleTier: p.diagnostics.ftSampleTier || p.diagnostics.sampleTier || null,
        trap: p.diagnostics.trap || false,
        hasH2H: p.diagnostics.ftHasH2H || false,
         
        volatilityRatio: ihStrictFinite(p.volatilityRatio)
          ? Number(p.volatilityRatio)
          : ihStrictFinite(p.volatilityDiagnostic?.ratio)
            ? Number(p.volatilityDiagnostic.ratio)
            : null,
        marketVolatilityRatio: ihStrictFinite(p.volatilityRatio)
          ? Number(p.volatilityRatio)
          : ihStrictFinite(p.volatilityDiagnostic?.ratio)
            ? Number(p.volatilityDiagnostic.ratio)
            : null,
        possProjection: p.diagnostics.possProjection ?? null,
        anchorPull: p.diagnostics.anchorPull ?? null,
        league: p.league || null,
        marketKey: p.marketKey || null,
        winProbability: p.winProbability ?? null,
      };
      delete p.diagnostics;
      delete p.massacre;
      delete p.trackerFeedback;
      delete p.teamMemory;
    }
    if (!p.signature) p.signature = makeTrackedSignature(p);
     
    if (p.isShadow) {
       
      engineDebug("addTrackedPicks: shadow pick not saved (no-play or unmatched event)", {
        market: p.marketKey,
        eventId: p.eventId || null,
        pick: p.originalPredictionText || p.predictionText || p.pick || null,
      });
      return;
    }
    const prisonKey = makeTrackerActiveMergeKey(p);
    const exactIdx = current.findIndex((x) => makeTrackerActiveMergeKey(x) === prisonKey);
     
    if (exactIdx !== -1) {
      const existing = current[exactIdx];
       
      if (["win", "loss", "push"].includes(String(existing.resultStatus || "").toLowerCase())) {
         
        engineDebug("addTrackedPicks: settled pick holds slot, new pick not saved", {
          market: p.marketKey,
          eventId: p.eventId,
          existing: existing.resultStatus,
        });
        return;
      }
      const resolved = resolveTrackedPick(existing, p);
      current[exactIdx] = ensureTrackedPickKeys(resolved);
      changed = changed || current[exactIdx] !== existing;
      return;
    }
    const archivedIdx = archived.findIndex((x) => makeTrackerActiveMergeKey(x) === prisonKey);
     
    if (archivedIdx !== -1) {
       
