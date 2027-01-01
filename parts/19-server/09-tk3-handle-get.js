/* PART of new-worker.js. */
function makeTrackedSignature(pick) {
  /* Design: Auto picks have their own signature and never merge with a pick made by hand. */
  return (pick?.auto === true ? "auto|" : "") + [
    pick?.eventId || "",
    pick?.eventDate || "",
    pick?.league || "",
    normalizeTeamName(pick?.homeTeam || ""),
    normalizeTeamName(pick?.awayTeam || ""),
    pick?.marketKey || "",
    trackedLine(pick),
    String(pick?.side || "").toLowerCase()
  ].join("|");
}
function ensureTrackedPickKeys(pick = {}) {
  const next = { ...pick };
  next.homeTeam = next.homeTeam || "\u2014";
  next.awayTeam = next.awayTeam || "\u2014";
  next.homeTeamKey = next.homeTeamKey || normalizeTeamName(next.homeTeam);
  next.awayTeamKey = next.awayTeamKey || normalizeTeamName(next.awayTeam);
  next.matchupKey = next.matchupKey || makeTrackedMatchupKey(next);
  next.marketKey = next.marketKey || "other";
  next.marketName = next.marketName || "\u2014";
  next.side = String(next.side || "").toLowerCase();
  next.inputSource = next.inputSource || "unknown";
  next.isLock = !!next.isLock;
  next.confidence = next.confidence || "";
  next.confidenceGrade = String(next.confidenceGrade || next.confidence || next?.diagnostics?.confidenceGrade || "").toUpperCase();
  next.resultStatus = ["pending", "win", "loss", "push", "void"].includes(String(next.resultStatus || "pending").toLowerCase()) ? String(next.resultStatus || "pending").toLowerCase() : "pending";
  next.modelVersion = normalizeModelVersion(next.modelVersion);
  next.createdAt = next.createdAt || ( new Date()).toISOString();
  next.signature = next.signature || makeTrackedSignature(next);
  /* LOCKED #53: no price field is stored or served with a tracked pick; the page
     re-evaluates saved rows on the percentage edge and marks the correction date. */
  ["paid","price","odds","shadowPrice","evMargin","priceReceipt","closingLine","closingPrice","clv","paidAtPick"].forEach((k) => delete next[k]);
  return next;
}
function getTrackerPickStamp(pick) {
  return Date.parse(pick?.updatedAt || "") || Date.parse(pick?.settledAt || "") || Date.parse(pick?.createdAt || "") || Date.parse(pick?.eventDate || "") || 0;
}
function getTrackerStateUpdatedAtMs(state) {
  return Date.parse(state?.updatedAt || "") || 0;
}
function isBetterLineForSide(side, nextLine, savedLine) {
  const next = Number(nextLine);
  const saved = Number(savedLine);
  if (!Number.isFinite(next) || next <= 0)
    return false;
  if (!Number.isFinite(saved) || saved <= 0)
    return true;
  if (side === "over")
    return next < saved;
  if (side === "under")
    return next > saved;
  return false;
}
function makeTrackerActiveMergeKey(pick = {}) {
  const safe = ensureTrackedPickKeys(pick);
  return makeTrackedSignature(safe);
}
function choosePreferredActivePick(existingPick, incomingPick) {
  const current = ensureTrackedPickKeys(existingPick || {});
  const incoming = ensureTrackedPickKeys(incomingPick || {});
  const currentStatus = String(current.resultStatus || "pending").toLowerCase();
  const incomingStatus = String(incoming.resultStatus || "pending").toLowerCase();
  if (incomingStatus === "pending" && currentStatus !== "pending")
    return current;
  if (currentStatus === "pending" && incomingStatus !== "pending")
    return incoming;
  const sameSide = String(current.side || "") === String(incoming.side || "");
  if (sameSide && ["over", "under"].includes(String(current.side || "").toLowerCase())) {
    if (isBetterLineForSide(current.side, incoming.line, current.line))
      return incoming;
    if (isBetterLineForSide(current.side, current.line, incoming.line))
      return current;
  }
  const incomingStamp = getTrackerPickStamp(incoming);
  const currentStamp = getTrackerPickStamp(current);
  if (incomingStamp !== currentStamp)
    return incomingStamp > currentStamp ? incoming : current;
  const incomingEdge = Math.abs(Number(incoming.edgePct || 0));
  const currentEdge = Math.abs(Number(current.edgePct || 0));
  if (incomingEdge !== currentEdge)
    return incomingEdge > currentEdge ? incoming : current;
  return current;
}
function mergeTrackerActivePicks(currentActive = [], incomingActive = []) {
  const merged = new Map();
  [...currentActive || [], ...incomingActive || []].forEach((rawPick) => {
    const pick = ensureTrackedPickKeys(rawPick || {});
    const key = makeTrackerActiveMergeKey(pick) || makeTrackedSignature(pick);
    if (!key)
      return;
    if (!merged.has(key)) {
      merged.set(key, pick);
      return;
    }
    merged.set(key, choosePreferredActivePick(merged.get(key), pick));
  });
  return [...merged.values()].sort((a, b) => getTrackerPickStamp(b) - getTrackerPickStamp(a)).slice(0, TRACKED_PICKS_LIMIT);
}
