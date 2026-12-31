/* PART of index.html. */
function getTrackedPickLineMoveProxy(pick = {}) {
  const lineAtPick = [pick?.midLine, pick?.lineAtPick, pick?.line].flatMap((x, i) => (i === 1 ? [pick?.openLine, x] : [x])).map((x) => (x == null || typeof x === "boolean" ? NaN : Number(x))).find((x) => Number.isFinite(x) && x > 0); /* the first of them that is a line */
  const latestLine = getLatestSeenLineForTrackedPick(pick);
  const side = String(pick?.side || getPickSideFromText(pick?.predictionText || "")).trim().toLowerCase();
   
  if (
    !ihStrictFinite(lineAtPick) ||
    lineAtPick <= 0 ||
    !ihStrictFinite(latestLine) ||
    !["over", "under"].includes(side)
  ) {
     
    return {
      state: "unknown",
      delta: null,
      latestLine: ihStrictFinite(latestLine) ? latestLine : null,
      favorable: null,
    };
  }
  const delta = Number((latestLine - lineAtPick).toFixed(2));
   
  if (Math.abs(delta) < 0.24) {
     
    return {
      state: "flat",
      delta,
      latestLine,
      favorable: null,
    };
  }
  const favorable = side === "over" ? latestLine > lineAtPick : latestLine < lineAtPick;
   
  return {
    state: favorable ? "favorable" : "unfavorable",
    delta,
    latestLine,
    favorable,
  };
}
 
function buildSettledPickRecord(items = []) {
  return ihTrackerRecord(items);
}
