/* PART of index.html. */
 
 
function getBestPickShadowSortScore(pick = {}) {
  const lockScore = pick?.isLock ? 1000 : 0;
  const confidenceScore = getConfidenceRank(pick?.confidenceGrade || pick?.confidence) * 100;
   
  const edgeScore = ihStrictFinite(getTrackedPickEdgeAbsPoints(pick))
    ? getTrackedPickEdgeAbsPoints(pick)
    : 0;
  return lockScore + confidenceScore + edgeScore;
}
 
function buildBestPickOnlyShadowExperiment(items = []) {
   
  const settledItems = (Array.isArray(items) ? items : []).filter((pick) => {
    const status = String(pick?.resultStatus || "").toLowerCase();
    return ["win", "loss", "push"].includes(status) && !TableView.isVoid(pick);
  });
  const grouped = new Map();
   
  settledItems.forEach((pick) => {
     
const eventKey = String(pick?.eventId || (pick?.matchupKey ? pick.matchupKey + "|" + String(pick?.eventDate || pick?.createdAt || "").slice(0, 10) : "") || `${pick?.homeTeam || "—"}_${pick?.awayTeam || "—"}_${pick?.eventDate || ""}`,
    );
    const groupKey = [String(pick?.league || "unknown"), eventKey].join("|");
    if (!grouped.has(groupKey)) grouped.set(groupKey, []);
    grouped.get(groupKey).push(pick);
  });
  const bestOnly = [];
   
  grouped.forEach((rows) => {
     
    const winner = rows.slice().sort((a, b) => {
      const aScore = getBestPickShadowSortScore(a) || 0;
      const bScore = getBestPickShadowSortScore(b) || 0;
      const scoreDiff = bScore - aScore;
      if (scoreDiff !== 0) return scoreDiff;
       
      return (
        Number(getTrackedPickEdgeAbsPoints(b) || 0) - Number(getTrackedPickEdgeAbsPoints(a) || 0)
      );
    })[0];
    if (winner) bestOnly.push(winner);
  });
  const allRecord = buildSettledPickRecord(settledItems);
  const bestRecord = buildSettledPickRecord(bestOnly);
   
  return {
    gameCount: grouped.size,
    rows: [
      { mode: "All tracked picks", gameCount: grouped.size, ...allRecord },
      { mode: "Best pick only", gameCount: grouped.size, ...bestRecord }],
  };
}
