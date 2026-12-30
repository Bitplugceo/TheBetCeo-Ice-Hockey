/* PART of index.html. */

 
 
 
 
 
 
 
 
 
function ihComputeModelHealthFromPicks(eligiblePicks) {
  const allEvents = ihCollapsePicksToEventObservations(eligiblePicks).sort((a, b) => b.ts - a.ts || b.firstIndex - a.firstIndex);
   
  if (allEvents.length < 23) return null;
  const recentWindow = Math.min(20, Math.max(8, Math.min(Math.round(allEvents.length * 0.4), allEvents.length - 15)));
  const recentEvents = allEvents.slice(0, recentWindow);
  const baselineEvents = allEvents.slice(recentWindow);
   
  if (baselineEvents.length < 15 || recentEvents.length < 8) return null;
  const allWR = ihMeanEventWinFraction(allEvents);
  const recentWR = ihMeanEventWinFraction(recentEvents);
  const baselineWR = ihMeanEventWinFraction(baselineEvents);
  const drift = recentWR - baselineWR;
  const recentSE = ihEventMeanStandardError(recentEvents);
  const baselineSE = ihEventMeanStandardError(baselineEvents);
  const se = Number.isFinite(recentSE) && Number.isFinite(baselineSE) ? Math.sqrt(recentSE * recentSE + baselineSE * baselineSE) : NaN;
  const driftThreshold = Math.max(0.15, Number.isFinite(se) ? se * 2.0 : 0.15);
  const status = Math.abs(drift) > driftThreshold ? (drift < 0 ? "degrading" : "improving") : "stable";
   
  return {
    allWinRate: allWR,
    baselineWinRate: baselineWR,
    recentWinRate: recentWR,
    drift,
    status,
    n: allEvents.length,
    pickCount: eligiblePicks.length,
    recentWindow,
    recentPickCount: recentEvents.reduce((sum, event) => sum + event.pickCount, 0),
    baselineWindow: baselineEvents.length,
    baselinePickCount: baselineEvents.reduce((sum, event) => sum + event.pickCount, 0),
    driftThreshold: Number(driftThreshold.toFixed(3)),
  };
}

 
 
function checkModelHealth(league) {
   
   
  const eligiblePicks = getLearningTrackedPicks().filter(
     
    (pick) => (typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(pick.league) : String(pick.league || "").toLowerCase().trim()) === (typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(league) : String(league || "").toLowerCase().trim()) && ["win", "loss"].includes(ihTrackerPickOutcome(pick)) && Number.isFinite(Date.parse(pick.createdAt)),
  );
   
  return ihComputeModelHealthFromPicks(eligiblePicks);
}
