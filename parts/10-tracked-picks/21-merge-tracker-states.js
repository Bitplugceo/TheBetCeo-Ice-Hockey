/* PART of index.html. */
 
/* ready: both picks come straight from ensureTrackedPickKeys and are not prepared a second time */
const ihResolveReady = (a, b) => resolveTrackedPick(a, b, true);
function resolveTrackedPick(localPick, serverPick, ready) {
  const r = ihResolveTrackedPickCore(localPick, serverPick, ready);
  return typeof window !== "undefined" && window.ihOnePick ? window.ihOnePick.newer(r, localPick, serverPick) : r;
}
function ihResolveTrackedPickCore(localPick, serverPick, ready) {
  const local = ready === true ? localPick : ensureTrackedPickKeys(localPick || {});
  const server = ready === true ? serverPick : ensureTrackedPickKeys(serverPick || {});

  const lReopen = safeParseDate(local.manualReopenedAt) || 0;
  const sReopen = safeParseDate(server.manualReopenedAt) || 0;
  const lManual = Math.max(safeParseDate(local.manualSettledAt) || 0, lReopen);
  const sManual = Math.max(safeParseDate(server.manualSettledAt) || 0, sReopen);
   
  if (lManual || sManual) {
    if (lManual > sManual) return local;
    if (sManual > lManual) return server;
     
    if (lManual > 0 && lManual === sManual) {
      if (lReopen === lManual && local.resultStatus === "pending" && sReopen !== sManual) return local;
      if (sReopen === sManual && server.resultStatus === "pending" && lReopen !== lManual) return server;
    }
  }
   
  const getWeight = (p) =>
    ["win", "loss", "push"].includes(String(p.resultStatus || "").toLowerCase()) ? 1 : 0;
  const lW = getWeight(local);
  const sW = getWeight(server);
  if (lW > sW) return local;
  if (sW > lW) return server;
   

  if (lW && sW) {
    const lB = String(local.settlementSource || "").toLowerCase() === "auto-backfill";
    const sB = String(server.settlementSource || "").toLowerCase() === "auto-backfill";
    if (lB && !sB) return server;
    if (sB && !lB) return local;
  }
  if (local.actualScore && !server.actualScore) return local;
  if (server.actualScore && !local.actualScore) return server;
   
  if (lW && sW && String(local.resultStatus).toLowerCase() === String(server.resultStatus).toLowerCase()) {
    const _sl = (v) => /^\d+(?:\.\d+)?\s*[-–:]\s*\d+(?:\.\d+)?$/.test(String(v == null ? "" : v).trim());
    if (_sl(local.actualScore) && !_sl(server.actualScore)) return local;
    if (_sl(server.actualScore) && !_sl(local.actualScore)) return server;
  }
  const lSettled = safeParseDate(local.settledAt);
  const sSettled = safeParseDate(server.settledAt);
   
  if (lSettled || sSettled) {
    if (sSettled > lSettled) return server;
    if (lSettled > sSettled) return local;
  }
  const lApi = String(local.settlementSource || "").toLowerCase() === "api";
  const sApi = String(server.settlementSource || "").toLowerCase() === "api";
  if (sApi && !lApi) return server;
  if (lApi && !sApi) return local;
  return local;
}
 
function collectTrackedPickKeys(pick, extra) {
  const keys = [];
   
  const add = (s) => {
    if (s) keys.push(String(s));
  };
  add(extra);
   
  if (pick) {
    add(typeof makeTrackedSignature === "function" ? makeTrackedSignature(pick) : "");
    add(typeof makeTrackerActiveMergeKey === "function" ? makeTrackerActiveMergeKey(pick) : "");
    add(pick.signature);
    add(pick.pickId);
  }
  return [...new Set(keys)];
}
 
function findTrackedPickBySignature(signature) {
  const want = String(signature || "");
  if (!want) return null;
   
  const pools = [
    AppState?.tracker?.state?.activePicks,
    AppState?.tracker?.state?.archivedPicks,
    typeof g_trackerState !== "undefined" ? g_trackerState.activePicks : null,
    typeof g_trackerState !== "undefined" ? g_trackerState.archivedPicks : null];
   
  for (const arr of pools) {
    if (!Array.isArray(arr)) continue;
    const hit = arr.find((p) => collectTrackedPickKeys(p).includes(want));
    if (hit) return hit;
  }
  return null;
}

 
 
